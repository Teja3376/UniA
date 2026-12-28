import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, type FindOptionsWhere } from 'typeorm';
import { SecretBox } from '@/infra/crypto/secret-box.service';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import { AccessService } from '@/modules/organizations/services/access.service';
import { actorOf } from '@/modules/organizations/services/organizations.service';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { Project } from '@/modules/projects/entities/project.entity';
import { TestSuite } from '@/modules/projects/entities/test-suite.entity';
import { ReportsService } from '@/modules/reports/services/reports.service';
import { CHECK_KIND, INTERACTIVE_KINDS, type CheckKind } from '@/modules/runs/constants/check-kind';
import { ACTIVE_RUN_STATES, RUN_STATE, WORKING_STATES, type RunState } from '@/modules/runs/constants/run-state';
import type { ListResultsQueryDto } from '@/modules/runs/dto/list-results-query.dto';
import type { ListRunsQueryDto, StartRunDto } from '@/modules/runs/dto/start-run.dto';
import type { SubmitAuthDto } from '@/modules/runs/dto/submit-auth.dto';
import { CheckResult } from '@/modules/runs/entities/check-result.entity';
import { Run, type RunTrigger } from '@/modules/runs/entities/run.entity';

const MAX_ACTIVE_RUNS = 10;
const DEFAULT_KINDS: CheckKind[] = ['page', 'api', 'layout', 'a11y'];
export const inputContext = (runId: string): string => `run-input:${runId}`;

export interface NewRun extends StartRunDto {
  trigger: RunTrigger;
  createdBy: string | null;
  commitSha?: string;
}

// What the API does with runs: queue them, answer their pauses, cancel them and read them back.
// The crawl itself happens in RunWorker, in another process.
@Injectable()
export class RunsService {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly access: AccessService,
    private readonly secrets: SecretBox,
    private readonly reports: ReportsService,
  ) {}

  async start(user: AuthenticatedUser, input: StartRunDto): Promise<Run> {
    const environment = await this.access.owned(Environment, user.userId, input.environmentId, 'editor');
    const run = await this.enqueue(environment, { ...input, trigger: 'manual', createdBy: actorOf(user) });
    const project = await this.access.project(user.userId, run.projectId);
    await this.access.audit(project.organizationId, actorOf(user), 'run.started', 'run', run.id, `${project.name}, ${environment.name}`);
    return run;
  }

  // Shared by the dashboard, schedules and CI. The caller has already checked access to the environment.
  async enqueue(environment: Environment, input: NewRun): Promise<Run> {
    return this.db.transaction(async (tx) => {
      // Locking the workspace row makes the limit below exact.
      const [project] = await tx.query(
        `SELECT p.archived_at, p.organization_id FROM projects p JOIN organizations o ON o.id = p.organization_id
         WHERE p.id = $1 FOR UPDATE OF o`,
        [environment.projectId],
      );
      if (project.archived_at) throw new ConflictException('This project is archived');
      const [{ count }] = await tx.query(
        `SELECT count(*)::int AS count FROM runs r JOIN projects p ON p.id = r.project_id
         WHERE p.organization_id = $1 AND r.state = ANY($2)`,
        [project.organization_id, ACTIVE_RUN_STATES],
      );
      if (count >= MAX_ACTIVE_RUNS) throw new ConflictException(`This workspace already has ${MAX_ACTIVE_RUNS} runs in progress`);

      const suite = input.suiteId
        ? await tx.findOneBy(TestSuite, { id: input.suiteId, projectId: environment.projectId })
        : null;
      if (input.suiteId && !suite) throw new NotFoundException('Test suite not found');

      const wanted = suite ? suite.kinds : (input.kinds ?? DEFAULT_KINDS);
      const blocked = wanted.filter((kind) => INTERACTIVE_KINDS.includes(kind));
      if (blocked.length > 0 && !mayInteract(environment)) {
        throw new BadRequestException(
          `${environment.name} uses safe inspection, so ${blocked.join(' and ')} checks are off. Remove them, or allow interaction for this environment.`,
        );
      }
      return tx.save(
        tx.create(Run, {
          projectId: environment.projectId,
          environmentId: environment.id,
          suiteId: suite?.id ?? null,
          trigger: input.trigger,
          createdBy: input.createdBy,
          commitSha: input.commitSha ?? null,
          startUrl: environment.baseUrl,
          maxPages: input.maxPages ?? environment.maxPages,
          maxDepth: input.maxDepth ?? environment.maxDepth,
          state: RUN_STATE.QUEUED,
          config: {
            // A page has to load before anything else on it means something.
            kinds: wanted.length > 0 ? [...new Set<CheckKind>([CHECK_KIND.PAGE, ...wanted])] : [],
            safety: mayInteract(environment) ? 'interactive' : 'inspect',
            modules: suite ? suite.modules : (input.modules ?? (input.trigger === 'manual' ? null : [])),
            excludedPaths: environment.excludedPaths,
          },
        }),
      );
    });
  }

  async list(user: AuthenticatedUser, organizationId: string, query: ListRunsQueryDto) {
    await this.access.organization(user.userId, organizationId);
    const params: unknown[] = [organizationId];
    const where = ['p.organization_id = $1'];
    for (const [column, value] of [['r.project_id', query.projectId], ['r.suite_id', query.suiteId], ['r.state', query.state]]) {
      if (value) where.push(`${column} = $${params.push(value)}`);
    }
    const from = `FROM runs r JOIN projects p ON p.id = r.project_id JOIN environments e ON e.id = r.environment_id
                  LEFT JOIN test_suites s ON s.id = r.suite_id WHERE ${where.join(' AND ')}`;
    const [{ total }] = await this.db.query(`SELECT count(*)::int AS total ${from}`, params);
    const items = await this.db.query(
      `SELECT r.id, r.state, r.trigger, r.passed, r.failed, r.skipped, r.pages_checked AS "pagesChecked",
              r.created_at AS "createdAt", r.started_at AS "startedAt", r.finished_at AS "finishedAt",
              r.created_by AS "createdBy", p.id AS "projectId", p.name AS "projectName",
              e.name AS "environmentName", s.name AS "suiteName"
       ${from} ORDER BY r.created_at DESC LIMIT $${params.push(query.limit)} OFFSET $${params.push((query.page - 1) * query.limit)}`,
      params,
    );
    return { items, total, page: query.page, limit: query.limit };
  }

  async detail(user: AuthenticatedUser, id: string) {
    const run = await this.access.owned(Run, user.userId, id);
    const { workerId: _workerId, heartbeatAt: _heartbeatAt, pauseId: _pauseId, ...visible } = run;
    const [names] = await this.db.query(
      `SELECT p.name AS "projectName", e.name AS "environmentName", e.type AS "environmentType", s.name AS "suiteName",
              m.role, (SELECT count(*)::int FROM runs q WHERE q.state = 'queued' AND q.created_at < r.created_at) AS "queuedAhead"
       FROM runs r JOIN projects p ON p.id = r.project_id JOIN environments e ON e.id = r.environment_id
       JOIN organization_members m ON m.organization_id = p.organization_id AND m.user_id = $2
       LEFT JOIN test_suites s ON s.id = r.suite_id WHERE r.id = $1`,
      [id, user.userId],
    );
    const moduleResults = await this.db.query(
      `SELECT module, count(*) FILTER (WHERE status = 'pass')::int AS passed,
              count(*) FILTER (WHERE status = 'fail')::int AS failed, count(*) FILTER (WHERE status = 'skip')::int AS skipped
       FROM check_results WHERE run_id = $1 GROUP BY module ORDER BY module = '/' DESC, module`,
      [id],
    );
    return { ...visible, ...names, moduleResults };
  }

  async results(user: AuthenticatedUser, id: string, query: ListResultsQueryDto) {
    await this.access.owned(Run, user.userId, id);
    const where: FindOptionsWhere<CheckResult> = { runId: id };
    if (query.status) where.status = query.status;
    if (query.kind) where.kind = query.kind;
    if (query.module) where.module = query.module;
    const [items, total] = await this.db.getRepository(CheckResult).findAndCount({
      where,
      order: { createdAt: 'ASC', id: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items, total, page: query.page, limit: query.limit };
  }

  // The state change is the lock: only one answer per pause can win it.
  async submitAuth(user: AuthenticatedUser, id: string, input: SubmitAuthDto): Promise<void> {
    await this.access.owned(Run, user.userId, id, 'editor');
    if (input.otp !== undefined) {
      await this.answer(id, RUN_STATE.WAITING_FOR_OTP, input.otp);
    } else if (input.email !== undefined && input.password !== undefined) {
      await this.answer(id, RUN_STATE.WAITING_FOR_CREDENTIALS, { email: input.email, password: input.password });
    } else {
      throw new BadRequestException('Send email and password, or otp');
    }
  }

  async selectModules(user: AuthenticatedUser, id: string, modules: string[]): Promise<void> {
    const run = await this.access.owned(Run, user.userId, id, 'editor');
    const known = new Set(run.modules?.map((m) => m.name));
    const unknown = modules.filter((name) => !known.has(name));
    if (known.size > 0 && unknown.length > 0) throw new BadRequestException(`Unknown modules: ${unknown.join(', ')}`);
    await this.answer(id, RUN_STATE.WAITING_FOR_MODULES, [...new Set(modules)]);
  }

  private async answer(id: string, expected: RunState, value: unknown): Promise<void> {
    await this.db.transaction(async (tx) => {
      const run = await tx.findOne(Run, { where: { id, state: expected }, lock: { mode: 'pessimistic_write' } });
      if (!run?.pauseId) throw new ConflictException('The run is not waiting for this');
      await tx.query(`INSERT INTO run_inputs (pause_id, run_id, ciphertext) VALUES ($1, $2, $3)`, [
        run.pauseId, id, this.secrets.seal(value, inputContext(id)),
      ]);
      await tx.update(Run, id, { state: RUN_STATE.RUNNING, authPage: null, pauseId: null });
    });
  }

  async cancel(user: AuthenticatedUser, id: string): Promise<void> {
    const run = await this.access.owned(Run, user.userId, id, 'editor');
    const runs = this.db.getRepository(Run);
    const queued = await runs.update({ id, state: RUN_STATE.QUEUED }, { state: RUN_STATE.CANCELLED, finishedAt: new Date() });
    if (!queued.affected) {
      const working = await runs.update({ id, state: In([...WORKING_STATES]) }, { state: RUN_STATE.CANCELLING, pauseId: null });
      if (!working.affected) throw new ConflictException('This run can no longer be cancelled');
    }
    const project = await this.access.project(user.userId, run.projectId);
    await this.access.audit(project.organizationId, actorOf(user), 'run.cancelled', 'run', id, project.name);
  }

  async fileLink(user: AuthenticatedUser, id: string, path: string): Promise<{ url: string }> {
    await this.access.owned(Run, user.userId, id);
    return { url: await this.reports.link(id, path) };
  }

  // What changed between two runs, matching checks by what they tested.
  async compare(user: AuthenticatedUser, id: string, withId?: string) {
    const run = await this.access.owned(Run, user.userId, id);
    const [base] = withId
      ? [await this.access.owned(Run, user.userId, withId)]
      : await this.db.getRepository(Run)
          .createQueryBuilder('r')
          .where('r.environment_id = :env AND r.suite_id IS NOT DISTINCT FROM :suite', { env: run.environmentId, suite: run.suiteId })
          .andWhere(`r.state = 'finished' AND r.created_at < :before`, { before: run.createdAt })
          .orderBy('r.created_at', 'DESC')
          .limit(1)
          .getMany();
    if (!base) return { base: null, items: [] };
    if (base.projectId !== run.projectId) throw new BadRequestException('Compare two runs of the same project');
    const items = await this.db.query(
      `WITH side AS (
         SELECT run_id, kind, url, name, viewport, module, bool_or(status = 'fail') AS failed, max(actual) FILTER (WHERE status = 'fail') AS actual
         FROM check_results WHERE run_id IN ($1, $2) AND status <> 'skip' GROUP BY run_id, kind, url, name, viewport, module
       ), old AS (SELECT * FROM side WHERE run_id = $1), new AS (SELECT * FROM side WHERE run_id = $2)
       SELECT kind, url, name, viewport, coalesce(new.module, old.module) AS module, coalesce(new.actual, old.actual) AS actual,
              CASE WHEN new.failed AND old.failed THEN 'still_failing' WHEN new.failed AND old.failed IS NULL THEN 'new_check_failing'
                   WHEN new.failed THEN 'broken' ELSE 'fixed' END AS change
       FROM new FULL JOIN old USING (kind, url, name, viewport)
       WHERE new.failed OR (old.failed AND new.failed = false)
       ORDER BY change, kind, url LIMIT 500`,
      [base.id, id],
    );
    return { base: { id: base.id, createdAt: base.createdAt }, items };
  }

  // Numbers for the overview page. Pass rate = passed / (passed + failed); skipped checks do not count.
  async overview(user: AuthenticatedUser, organizationId: string, days: number) {
    await this.access.organization(user.userId, organizationId);
    const scope = `FROM runs r JOIN projects p ON p.id = r.project_id
      WHERE p.organization_id = $1 AND p.archived_at IS NULL AND r.created_at > now() - make_interval(days => $2)`;
    const [totals] = await this.db.query(
      `SELECT (SELECT count(*)::int FROM projects WHERE organization_id = $1 AND archived_at IS NULL) AS projects,
              count(*)::int AS runs, coalesce(sum(r.passed), 0)::int AS passed, coalesce(sum(r.failed), 0)::int AS failed,
              avg(extract(epoch FROM r.finished_at - r.started_at)) FILTER (WHERE r.state = 'finished')::int AS "averageSeconds" ${scope}`,
      [organizationId, days],
    );
    const trend = await this.db.query(
      `SELECT to_char(date_trunc('day', r.created_at), 'YYYY-MM-DD') AS day, sum(r.passed)::int AS passed, sum(r.failed)::int AS failed
       ${scope} AND r.state = 'finished' GROUP BY 1 ORDER BY 1`,
      [organizationId, days],
    );
    // What is broken now. A failure stays until a newer run looks again: the same check ran, or that kind of
    // check ran on that page and the page loaded. So a narrower run never hides a problem it did not test.
    // shortcut: looks back 90 days; keep a table of open failures when workspaces outgrow this query.
    const openFailures = await this.db.query(
      `WITH recent AS (
         SELECT r.id, r.environment_id, r.suite_id, r.config, r.created_at, p.name AS project, e.name AS environment
         FROM runs r JOIN environments e ON e.id = r.environment_id JOIN projects p ON p.id = r.project_id
         WHERE p.organization_id = $1 AND p.archived_at IS NULL AND r.state = 'finished' AND r.created_at > now() - interval '90 days')
       SELECT c.id, c.run_id AS "runId", c.kind, c.name, c.url, c.viewport, c.module, r.project AS "projectName",
              r.environment AS "environmentName", count(*) OVER ()::int AS total
       FROM recent r JOIN check_results c ON c.run_id = r.id AND c.status = 'fail'
       WHERE NOT EXISTS (
           SELECT 1 FROM recent n JOIN check_results x ON x.run_id = n.id
           WHERE n.environment_id = r.environment_id AND n.created_at > r.created_at AND (
             (c.kind = 'test' AND x.kind = 'test' AND x.name = c.name AND x.status <> 'skip' AND n.suite_id = r.suite_id)
             OR (c.kind <> 'test' AND x.kind = c.kind AND x.url = c.url AND x.name = c.name AND x.viewport = c.viewport AND x.status <> 'skip')
             OR (c.kind <> 'test' AND x.kind = 'page' AND x.url = c.url AND x.status = 'pass' AND n.config->'kinds' ? c.kind)))
         AND (c.kind <> 'test' OR EXISTS (SELECT 1 FROM test_cases t WHERE t.suite_id = r.suite_id AND t.name = c.name AND t.enabled))
         AND NOT EXISTS (SELECT 1 FROM pages g WHERE g.environment_id = r.environment_id AND g.path = c.url AND g.excluded AND c.kind <> 'test')
       ORDER BY c.created_at DESC LIMIT 8`,
      [organizationId],
    );
    const modules = await this.db.query(
      `SELECT p.name AS "projectName", c.module, count(*)::int AS failed FROM check_results c
       JOIN runs r ON r.id = c.run_id JOIN projects p ON p.id = r.project_id
       WHERE p.organization_id = $1 AND p.archived_at IS NULL AND r.created_at > now() - make_interval(days => $2) AND c.status = 'fail'
       GROUP BY 1, 2 ORDER BY failed DESC LIMIT 6`,
      [organizationId, days],
    );
    return { days, totals: { ...totals, openFailures: openFailures[0]?.total ?? 0 }, trend, openFailures, modules };
  }

  async forOrganization(id: string, organizationId: string): Promise<Run> {
    const run = await this.db.getRepository(Run).findOneBy({ id });
    const owned = run && (await this.db.getRepository(Project).existsBy({ id: run.projectId, organizationId }));
    if (!owned) throw new NotFoundException('Run not found');
    return run;
  }
}

function mayInteract(environment: Environment): boolean {
  return environment.safety === 'interactive' && environment.type !== 'production';
}
