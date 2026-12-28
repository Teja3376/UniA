import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type FindOptionsWhere } from 'typeorm';
import { getAppConfig } from '@/config/configuration';
import { ApplicationsService } from '@/modules/applications/services/applications.service';
import { OPERATOR_WAIT_MS } from '@/modules/crawler/constants/rules';
import { CrawlerService } from '@/modules/crawler/services/crawler.service';
import type { CrawlHooks, Credentials, ModuleInfo } from '@/modules/crawler/services/session';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { ACTIVE_RUN_STATES, RUN_STATE, type RunState } from '@/modules/runs/constants/run-state';
import type { CheckResultRecord } from '@/modules/runs/dto/check-result.dto';
import type { ListResultsQueryDto } from '@/modules/runs/dto/list-results-query.dto';
import type { RunStatus } from '@/modules/runs/dto/run-status.dto';
import type { ResultPage, RunSummary } from '@/modules/runs/dto/run-summary.dto';
import type { SelectModulesInput } from '@/modules/runs/dto/select-modules.dto';
import type { StartRunInput } from '@/modules/runs/dto/start-run.dto';
import type { SubmitAuthInput } from '@/modules/runs/dto/submit-auth.dto';
import { CheckResult } from '@/modules/runs/entities/check-result.entity';
import { Run } from '@/modules/runs/entities/run.entity';

type WaiterKind = 'credentials' | 'otp' | 'modules';

interface Waiter {
  kind: WaiterKind;
  resolve: (value: unknown) => void;
}

interface ActiveRun {
  id: string;
  applicationId: string;
  origin: string;
  outDir: string;
  state: RunState;
  current: string | null;
  passed: number;
  failed: number;
  skipped: number;
  pagesChecked: number;
  pagesTotal: number;
  modules: ModuleInfo[] | null;
  authPage: string | null;
  error: string | null;
  results: CheckResultRecord[];
  waiter: Waiter | null;
}

const RECENT_FAILURES = 100;
const RESULTS_FILE = 'results.json';

// Owns the single active run: its live state, the operator pauses and the database rows.
// Credentials pass through submitAuth() straight into the crawler's promise; never stored.
@Injectable()
export class RunsService implements OnModuleInit {
  private readonly logger = new Logger(RunsService.name);
  private active: ActiveRun | null = null;
  private starting = false;

  constructor(
    @InjectRepository(Run) private readonly runs: Repository<Run>,
    @InjectRepository(CheckResult) private readonly checks: Repository<CheckResult>,
    private readonly applications: ApplicationsService,
    private readonly crawler: CrawlerService,
    private readonly reports: ReportsService,
    private readonly config: ConfigService,
  ) {}

  // A restart kills the browser, so any run left "running" can never finish.
  async onModuleInit(): Promise<void> {
    await this.runs.update(
      { state: In([...ACTIVE_RUN_STATES]) },
      { state: RUN_STATE.FAILED, error: 'Server stopped during the run', finishedAt: new Date() },
    );
  }

  async start(input: StartRunInput): Promise<RunStatus> {
    if (this.starting || (this.active && ACTIVE_RUN_STATES.includes(this.active.state))) {
      throw new ConflictException('A run is already in progress');
    }
    this.starting = true;
    try {
      const startUrl = new URL(input.url);
      const application = await this.applications.upsertByOrigin(startUrl.origin);
      const run = await this.runs.save(
        this.runs.create({
          applicationId: application.id,
          startUrl: startUrl.href,
          maxPages: input.maxPages,
          maxDepth: input.maxDepth,
          state: RUN_STATE.RUNNING,
        }),
      );
      const outDir = join(getAppConfig(this.config).reportDir, 'runs', run.id);
      await mkdir(outDir, { recursive: true });
      await writeFile(join(outDir, RESULTS_FILE), '[]\n');

      const active: ActiveRun = {
        id: run.id,
        applicationId: application.id,
        origin: startUrl.origin,
        outDir,
        state: RUN_STATE.RUNNING,
        current: 'starting',
        passed: 0,
        failed: 0,
        skipped: 0,
        pagesChecked: 0,
        pagesTotal: 0,
        modules: null,
        authPage: null,
        error: null,
        results: [],
        waiter: null,
      };
      this.active = active;
      void this.execute(active, { url: startUrl.href, maxPages: input.maxPages, maxDepth: input.maxDepth });
      return this.status();
    } finally {
      this.starting = false;
    }
  }

  status(): RunStatus {
    const run = this.active;
    if (!run) {
      return {
        runId: null,
        applicationId: null,
        origin: null,
        state: RUN_STATE.IDLE,
        current: null,
        passed: 0,
        failed: 0,
        skipped: 0,
        pagesChecked: 0,
        pagesTotal: 0,
        modules: null,
        authPage: null,
        error: null,
        failures: [],
      };
    }
    return {
      runId: run.id,
      applicationId: run.applicationId,
      origin: run.origin,
      state: run.state,
      current: run.current,
      passed: run.passed,
      failed: run.failed,
      skipped: run.skipped,
      pagesChecked: run.pagesChecked,
      pagesTotal: run.pagesTotal,
      modules: run.modules,
      authPage: run.authPage,
      error: run.error,
      failures: run.results.filter((r) => r.status === 'fail').slice(-RECENT_FAILURES),
    };
  }

  submitAuth(input: SubmitAuthInput): RunStatus {
    const waiter = this.active?.waiter;
    if (input.otp !== undefined) {
      if (waiter?.kind !== 'otp') throw new ConflictException('No run is waiting for a code');
      waiter.resolve(input.otp);
    } else if (input.email !== undefined && input.password !== undefined) {
      if (waiter?.kind !== 'credentials') throw new ConflictException('No run is waiting for sign-in');
      waiter.resolve({ email: input.email, password: input.password } satisfies Credentials);
    } else {
      throw new BadRequestException('Send email and password, or otp');
    }
    return this.status();
  }

  async selectModules(input: SelectModulesInput): Promise<RunStatus> {
    const run = this.active;
    if (!run || run.waiter?.kind !== 'modules') throw new ConflictException('No run is waiting for a module choice');
    const known = new Set(run.modules?.map((m) => m.name));
    const unknown = input.modules.filter((name) => !known.has(name));
    if (unknown.length > 0) throw new BadRequestException(`Unknown modules: ${unknown.join(', ')}`);

    const chosen = [...new Set(input.modules)];
    await this.runs.update(run.id, { selectedModules: chosen });
    run.waiter.resolve(chosen);
    return this.status();
  }

  async summary(id: string): Promise<RunSummary> {
    const run = await this.runs.findOne({ where: { id }, relations: { application: true } });
    if (!run) throw new NotFoundException('Run not found');

    const rows: Array<{ module: string; passed: number; failed: number; skipped: number }> = await this.checks
      .createQueryBuilder('c')
      .select('c.module', 'module')
      .addSelect(`count(*) FILTER (WHERE c.status = 'pass')::int`, 'passed')
      .addSelect(`count(*) FILTER (WHERE c.status = 'fail')::int`, 'failed')
      .addSelect(`count(*) FILTER (WHERE c.status = 'skip')::int`, 'skipped')
      .where('c.run_id = :id', { id })
      .groupBy('c.module')
      .orderBy(`c.module = '/'`, 'DESC')
      .addOrderBy('c.module')
      .getRawMany();

    // Totals come from the rows themselves, so they are right even mid-run.
    const total = (key: 'passed' | 'failed' | 'skipped') => rows.reduce((sum, row) => sum + row[key], 0);
    const live = this.active?.id === id ? this.active : null;
    return {
      id: run.id,
      applicationId: run.applicationId,
      origin: run.application?.origin ?? new URL(run.startUrl).origin,
      startUrl: run.startUrl,
      state: live?.state ?? run.state,
      maxPages: run.maxPages,
      maxDepth: run.maxDepth,
      selectedModules: run.selectedModules,
      pagesChecked: live?.pagesChecked ?? run.pagesChecked,
      passed: total('passed'),
      failed: total('failed'),
      skipped: total('skipped'),
      error: run.error,
      startedAt: run.startedAt.toISOString(),
      finishedAt: run.finishedAt?.toISOString() ?? null,
      modules: rows,
    };
  }

  async results(id: string, query: ListResultsQueryDto): Promise<ResultPage> {
    if (!(await this.runs.exists({ where: { id } }))) throw new NotFoundException('Run not found');
    const where: FindOptionsWhere<CheckResult> = { runId: id };
    if (query.status) where.status = query.status;
    if (query.module) where.module = query.module;
    const [rows, total] = await this.checks.findAndCount({
      where,
      order: { createdAt: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items: rows.map(toCheckResultRecord), page: query.page, limit: query.limit, total };
  }

  // --- the run itself -------------------------------------------------------

  private async execute(run: ActiveRun, input: Pick<StartRunInput, 'url' | 'maxPages' | 'maxDepth'>): Promise<void> {
    try {
      await this.crawler.crawl(
        { startUrl: input.url, maxPages: input.maxPages, maxDepth: input.maxDepth, shotsDir: join(run.outDir, 'shots') },
        this.hooksFor(run),
      );
      await this.finish(run, RUN_STATE.FINISHED, null);
    } catch (error) {
      const message = error instanceof Error ? error.message.split('\n')[0].slice(0, 300) : 'Run failed';
      this.logger.warn(`Run ${run.id} failed: ${message}`);
      await this.finish(run, RUN_STATE.FAILED, message);
    }
  }

  private async finish(run: ActiveRun, state: RunState, error: string | null): Promise<void> {
    run.state = state;
    run.current = null;
    run.error = error;
    run.waiter = null;
    try {
      await this.reports.publish(run.id, run.results, run.outDir);
    } catch (reportError) {
      this.logger.error(`Report for run ${run.id} failed`, reportError instanceof Error ? reportError.stack : undefined);
    }
    await this.runs
      .update(run.id, {
        state,
        error,
        finishedAt: new Date(),
        pagesChecked: run.pagesChecked,
        passed: run.passed,
        failed: run.failed,
        skipped: run.skipped,
      })
      .catch((dbError: unknown) => this.logger.error(`Could not save run ${run.id}`, String(dbError)));
  }

  private hooksFor(run: ActiveRun): CrawlHooks {
    return {
      setCurrent: (text) => {
        run.current = text;
      },
      record: async (check) => {
        run.results.push(check);
        if (check.status === 'pass') run.passed++;
        else if (check.status === 'fail') run.failed++;
        else run.skipped++;
        await this.checks.insert({
          id: check.id,
          runId: run.id,
          module: check.module,
          url: check.url,
          kind: check.kind,
          name: check.name,
          viewport: check.viewport,
          status: check.status,
          expected: check.expected,
          actual: check.actual,
          screenshot: check.screenshot ?? null,
        });
        await writeFile(join(run.outDir, RESULTS_FILE), `${JSON.stringify(run.results, null, 2)}\n`);
      },
      waitForCredentials: (pagePath) => {
        run.authPage = pagePath;
        return this.waitFor<Credentials>(run, 'credentials', RUN_STATE.WAITING_FOR_CREDENTIALS);
      },
      waitForOtp: (pagePath) => {
        run.authPage = pagePath;
        return this.waitFor<string>(run, 'otp', RUN_STATE.WAITING_FOR_OTP);
      },
      waitForModules: (modules) => {
        run.modules = modules;
        return this.waitFor<string[]>(run, 'modules', RUN_STATE.WAITING_FOR_MODULES);
      },
      pageChecked: async (done, total) => {
        run.pagesChecked = done;
        run.pagesTotal = total;
        await this.runs.update(run.id, { pagesChecked: done, passed: run.passed, failed: run.failed, skipped: run.skipped });
      },
    };
  }

  private waitFor<T>(run: ActiveRun, kind: WaiterKind, state: RunState): Promise<T> {
    run.state = state;
    run.current = null;
    void this.runs.update(run.id, { state }).catch(() => undefined);
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        run.waiter = null;
        reject(new Error(`Timed out waiting for ${kind === 'modules' ? 'a module choice' : kind}`));
      }, OPERATOR_WAIT_MS);
      run.waiter = {
        kind,
        resolve: (value) => {
          clearTimeout(timer);
          run.waiter = null;
          run.authPage = kind === 'modules' ? run.authPage : null;
          run.state = RUN_STATE.RUNNING;
          void this.runs.update(run.id, { state: RUN_STATE.RUNNING }).catch(() => undefined);
          resolve(value as T);
        },
      };
    });
  }
}

function toCheckResultRecord(row: CheckResult): CheckResultRecord {
  return {
    id: row.id,
    module: row.module,
    url: row.url,
    kind: row.kind,
    name: row.name,
    viewport: row.viewport,
    status: row.status,
    expected: row.expected,
    actual: row.actual,
    screenshot: row.screenshot ?? undefined,
  };
}
