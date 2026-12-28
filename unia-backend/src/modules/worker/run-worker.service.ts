import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { hostname } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { getAppConfig } from '@/config/configuration';
import { SecretBox } from '@/infra/crypto/secret-box.service';
import { OPERATOR_WAIT_MS } from '@/modules/crawler/constants/rules';
import { CrawlerService } from '@/modules/crawler/services/crawler.service';
import { firstLine, type CrawlHooks, type Credentials, type FoundPage } from '@/modules/crawler/services/session';
import { INTERACTIVE_KINDS } from '@/modules/runs/constants/check-kind';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { TestCase } from '@/modules/projects/entities/test-case.entity';
import { loginContext } from '@/modules/projects/services/projects.service';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { HELD_STATES, RUN_STATE, WORKING_STATES, type RunState } from '@/modules/runs/constants/run-state';
import type { CheckResultRecord } from '@/modules/runs/dto/check-result.dto';
import { CheckResult } from '@/modules/runs/entities/check-result.entity';
import { Run } from '@/modules/runs/entities/run.entity';
import { inputContext } from '@/modules/runs/services/runs.service';
import { SchedulesService } from '@/modules/schedules/services/schedules.service';

const POLL_MS = 1_000;
const HEARTBEAT_MS = 2_000;
const HOUSEKEEPING_MS = 10_000;
const STALE_AFTER = '60 seconds';

// Thrown when the run was cancelled, or is no longer this worker's to write to.
class RunStoppedError extends Error {}

interface Job {
  run: Run;
  abort: AbortController;
  results: CheckResultRecord[];
  usedSavedLogin: boolean;
  closed: AbortController;
}

// Claims queued runs and executes them. Every write is conditional on still holding the run, so a worker
// that was presumed dead cannot change a run that has already been closed.
@Injectable()
export class RunWorker implements OnApplicationBootstrap, OnModuleDestroy {
  readonly id = `${hostname()}:${process.pid}:${randomUUID().slice(0, 8)}`;
  private readonly logger = new Logger(RunWorker.name);
  private readonly jobs = new Map<string, Promise<void>>();
  private readonly stopping = new AbortController();
  private readonly loops: Promise<void>[] = [];

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly crawler: CrawlerService,
    private readonly reports: ReportsService,
    private readonly schedules: SchedulesService,
    private readonly secrets: SecretBox,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    const { workerConcurrency } = getAppConfig(this.config);
    this.loops.push(
      this.every(POLL_MS, async () => {
        while (this.jobs.size < workerConcurrency && !this.stopping.signal.aborted) {
          const run = await this.claim();
          if (!run) return;
          this.jobs.set(run.id, this.execute(run).finally(() => this.jobs.delete(run.id)));
        }
      }),
      this.every(HOUSEKEEPING_MS, async () => {
        await this.closeAbandoned();
        await this.schedules.startDue();
      }),
    );
    this.logger.log(`Worker ${this.id} is ready for ${workerConcurrency} runs at a time`);
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await Promise.allSettled([...this.loops, ...this.jobs.values()]);
  }

  private async every(ms: number, task: () => Promise<void>): Promise<void> {
    while (!this.stopping.signal.aborted) {
      await task().catch((error: unknown) => this.logger.error('Worker loop', error instanceof Error ? error.stack : String(error)));
      await sleep(ms, undefined, { signal: this.stopping.signal }).catch(() => undefined);
    }
  }

  async claim(): Promise<Run | null> {
    const [rows] = await this.db.query(
      `UPDATE runs SET state = 'running', worker_id = $1, heartbeat_at = now(), started_at = now()
       WHERE id = (SELECT id FROM runs WHERE state = 'queued' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
       RETURNING id`,
      [this.id],
    );
    return rows.length > 0 ? this.db.getRepository(Run).findOneByOrFail({ id: rows[0].id }) : null;
  }

  // Not retried: the run may already have changed something on the tested site.
  async closeAbandoned(): Promise<void> {
    const [rows] = await this.db.query(
      `UPDATE runs SET state = CASE WHEN state = 'cancelling' THEN 'cancelled' ELSE 'failed' END,
              error = CASE WHEN state = 'cancelling' THEN NULL ELSE 'The worker stopped during this run. Start it again.' END,
              finished_at = now(), current = NULL, pause_id = NULL
       WHERE state = ANY($1) AND (heartbeat_at IS NULL OR heartbeat_at < now() - $2::interval) RETURNING id`,
      [HELD_STATES, STALE_AFTER],
    );
    if (rows.length > 0) {
      await this.db.query(`DELETE FROM run_inputs WHERE run_id = ANY($1)`, [rows.map((row: { id: string }) => row.id)]);
      this.logger.warn(`Closed ${rows.length} abandoned run(s)`);
    }
  }

  // --- one run --------------------------------------------------------------

  private async execute(run: Run): Promise<void> {
    const job: Job = { run, abort: new AbortController(), results: [], usedSavedLogin: false, closed: new AbortController() };
    const outDir = join(getAppConfig(this.config).reportDir, 'runs', run.id);
    const heartbeat = this.heartbeat(job);
    let error: string | null = null;
    try {
      const cases = run.suiteId
        ? await this.db.getRepository(TestCase).find({ where: { suiteId: run.suiteId, enabled: true }, order: { createdAt: 'ASC' } })
        : [];
      if (run.config.kinds.length === 0 && cases.length === 0) throw new Error('This suite has no checks and no enabled test cases');
      const interactive = await this.mayInteract(run);
      await this.crawler.crawl(
        {
          startUrl: run.startUrl,
          maxPages: run.maxPages,
          maxDepth: run.maxDepth,
          shotsDir: join(outDir, 'shots'),
          kinds: interactive ? run.config.kinds : run.config.kinds.filter((kind) => !INTERACTIVE_KINDS.includes(kind)),
          interactive,
          excludedPaths: run.config.excludedPaths,
          cases,
          signal: job.abort.signal,
        },
        this.hooksFor(job),
      );
    } catch (cause) {
      error = this.stopping.signal.aborted ? 'The worker was shut down during this run. Start it again.' : firstLine(cause);
    }
    try {
      await this.finish(job, outDir, error);
    } catch (cause) {
      this.logger.error(`Could not close run ${run.id}`, cause instanceof Error ? cause.stack : String(cause));
    } finally {
      job.closed.abort();
      await heartbeat;
      await this.db.query(`DELETE FROM run_inputs WHERE run_id = $1`, [run.id]).catch(() => undefined);
    }
  }

  // Checked again here: the environment may have been made safer while the run was queued.
  private async mayInteract(run: Run): Promise<boolean> {
    const environment = await this.db.getRepository(Environment).findOneByOrFail({ id: run.environmentId });
    return run.config.safety === 'interactive' && environment.safety === 'interactive' && environment.type !== 'production';
  }

  private async finish(job: Job, outDir: string, error: string | null): Promise<void> {
    const { run } = job;
    // If this does not match, the run is either being cancelled or was closed by someone else.
    const finalizing = await this.tryPatch(run.id, WORKING_STATES, { state: RUN_STATE.FINALIZING, current: null, authPage: null, pauseId: null });
    const target = finalizing ? (error ? RUN_STATE.FAILED : RUN_STATE.FINISHED) : RUN_STATE.CANCELLED;
    if (!finalizing && !(await this.holds(run.id, RUN_STATE.CANCELLING))) {
      await rm(outDir, { recursive: true, force: true });
      return;
    }
    // Keep the heartbeat going while files upload: a big run can take longer than the stale limit.
    let warning: string | null = null;
    try {
      await this.reports.publish(run.id, job.results, outDir);
    } catch (cause) {
      this.logger.error(`Report for run ${run.id} failed`, cause instanceof Error ? cause.stack : String(cause));
      warning = 'The report files and screenshots could not be uploaded. The results below are complete.';
    }
    await this.tryPatch(run.id, [RUN_STATE.FINALIZING, RUN_STATE.CANCELLING], {
      state: target,
      error: target === RUN_STATE.FAILED ? error : null,
      warning,
      current: null,
      finishedAt: new Date(),
    });
  }

  private async heartbeat(job: Job): Promise<void> {
    const done = job.abort.signal;
    const stop = () => job.abort.abort(new RunStoppedError('The worker was shut down'));
    this.stopping.signal.addEventListener('abort', stop, { once: true });
    let lastSeen = Date.now();
    while (!job.closed.signal.aborted) {
      try {
        const [rows] = await this.db.query(
          `UPDATE runs SET heartbeat_at = now() WHERE id = $1 AND worker_id = $2 AND state = ANY($3) RETURNING state`,
          [job.run.id, this.id, HELD_STATES],
        );
        lastSeen = Date.now();
        if (rows.length === 0) {
          job.abort.abort(new RunStoppedError('The run was closed'));
          break;
        }
        if (rows[0].state === RUN_STATE.CANCELLING && !done.aborted) job.abort.abort(new RunStoppedError('Cancelled'));
      } catch (error) {
        this.logger.warn(`Heartbeat for ${job.run.id}: ${firstLine(error)}`);
        if (Date.now() - lastSeen > 50_000) job.abort.abort(new RunStoppedError('Lost the database'));
      }
      await sleep(HEARTBEAT_MS, undefined, { signal: job.closed.signal }).catch(() => undefined);
    }
    this.stopping.signal.removeEventListener('abort', stop);
  }

  private holds(id: string, state: RunState): Promise<boolean> {
    return this.db.getRepository(Run).existsBy({ id, workerId: this.id, state });
  }

  private async tryPatch(id: string, states: readonly RunState[], changes: Partial<Run>): Promise<boolean> {
    const result = await this.db.getRepository(Run).update({ id, workerId: this.id, state: In([...states]) }, changes as never);
    return result.affected === 1;
  }

  private async patch(job: Job, changes: Partial<Run>): Promise<void> {
    job.abort.signal.throwIfAborted();
    if (!(await this.tryPatch(job.run.id, WORKING_STATES, changes))) throw new RunStoppedError('Cancelled');
  }

  private hooksFor(job: Job): CrawlHooks {
    const { run } = job;
    return {
      setCurrent: (current) => this.patch(job, { current: current.slice(0, 300) }),
      record: async (check) => {
        await this.db.transaction(async (tx) => {
          const column = { pass: 'passed', fail: 'failed', skip: 'skipped' }[check.status];
          const [, affected] = await tx.query(
            `UPDATE runs SET ${column} = ${column} + 1 WHERE id = $1 AND worker_id = $2 AND state = ANY($3)`,
            [run.id, this.id, WORKING_STATES],
          );
          if (!affected) throw new RunStoppedError('Cancelled');
          await tx.insert(CheckResult, { ...check, runId: run.id } as never);
        });
        job.results.push(check);
      },
      waitForCredentials: async (pagePath) => {
        const saved = await this.savedLogin(run.environmentId);
        if (saved && !job.usedSavedLogin) {
          job.usedSavedLogin = true;
          return saved;
        }
        if (run.trigger !== 'manual') throw new Error('The site asks for sign-in. Save sign-in details for this environment first.');
        return this.pause<Credentials>(job, RUN_STATE.WAITING_FOR_CREDENTIALS, 'sign-in', { authPage: pagePath });
      },
      waitForOtp: async (pagePath) => {
        if (run.trigger !== 'manual') throw new Error('The site asks for a one-time code, which needs a person. Start this run by hand.');
        return this.pause<string>(job, RUN_STATE.WAITING_FOR_OTP, 'a code', { authPage: pagePath });
      },
      pagesFound: (pages) => this.savePages(run.environmentId, pages),
      chooseModules: async (modules) => {
        const all = modules.map((m) => m.name);
        const preset = run.config.modules;
        if (preset === null) await this.patch(job, { modules });
        const chosen =
          preset === null
            ? await this.pause<string[]>(job, RUN_STATE.WAITING_FOR_MODULES, 'a module choice', {})
            : preset.length > 0 ? preset.filter((name) => all.includes(name)) : all;
        await this.patch(job, { modules, selectedModules: chosen });
        return chosen;
      },
      pageChecked: (pagesChecked, pagesTotal) => this.patch(job, { pagesChecked, pagesTotal }),
    };
  }

  private async savedLogin(environmentId: string): Promise<Credentials | null> {
    const environment = await this.db.getRepository(Environment).findOne({ where: { id: environmentId }, select: { id: true, loginEncrypted: true } });
    return environment?.loginEncrypted ? this.secrets.open<Credentials>(environment.loginEncrypted, loginContext(environmentId)) : null;
  }

  // The API answers a pause by storing an encrypted input under this pause id; reading it deletes it.
  private async pause<T>(job: Job, state: RunState, what: string, extra: Partial<Run>): Promise<T> {
    const pauseId = randomUUID();
    await this.patch(job, { state, pauseId, current: null, ...extra });
    const deadline = Date.now() + OPERATOR_WAIT_MS;
    while (Date.now() < deadline) {
      const [rows] = await this.db.query(`DELETE FROM run_inputs WHERE pause_id = $1 RETURNING ciphertext`, [pauseId]);
      if (rows.length > 0) return this.secrets.open<T>(rows[0].ciphertext, inputContext(job.run.id));
      await sleep(POLL_MS, undefined, { signal: job.abort.signal });
    }
    throw new Error(`Timed out waiting for ${what}`);
  }

  private async savePages(environmentId: string, pages: FoundPage[]): Promise<FoundPage[]> {
    const saved: (FoundPage & { excluded: boolean })[] = await this.db.query(
      `INSERT INTO pages (environment_id, path, title, module)
       SELECT $1, path, title, module FROM jsonb_to_recordset($2::jsonb) AS found(path text, title text, module text)
       ON CONFLICT (environment_id, path) DO UPDATE SET title = EXCLUDED.title, last_seen_at = now(),
         module = CASE WHEN pages.module_locked THEN pages.module ELSE EXCLUDED.module END
       RETURNING pages.path, pages.title, pages.module, pages.excluded`,
      [environmentId, JSON.stringify(pages)],
    );
    return saved.filter((page) => !page.excluded).map(({ path, title, module }) => ({ path, title, module }));
  }
}
