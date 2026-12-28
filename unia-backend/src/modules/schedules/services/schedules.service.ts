import { HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, LessThanOrEqual } from 'typeorm';
import type { AuthenticatedUser } from '@/modules/auth/services/neon-jwt.verifier';
import { AccessService } from '@/modules/organizations/services/access.service';
import { actorOf } from '@/modules/organizations/services/organizations.service';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { TestSuite } from '@/modules/projects/entities/test-suite.entity';
import { ACTIVE_RUN_STATES } from '@/modules/runs/constants/run-state';
import { Run } from '@/modules/runs/entities/run.entity';
import { RunsService } from '@/modules/runs/services/runs.service';
import type { ScheduleDto, UpdateScheduleDto } from '@/modules/schedules/dto/schedule.dto';
import { Schedule } from '@/modules/schedules/entities/schedule.entity';

type Timing = Pick<Schedule, 'frequency' | 'weekday' | 'timeOfDay' | 'timezone'>;

@Injectable()
export class SchedulesService {
  private readonly logger = new Logger(SchedulesService.name);

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    private readonly access: AccessService,
    private readonly runs: RunsService,
  ) {}

  async list(user: AuthenticatedUser, organizationId: string) {
    await this.access.organization(user.userId, organizationId);
    return this.db.query(
      `SELECT s.id, s.name, s.project_id AS "projectId", s.environment_id AS "environmentId", s.suite_id AS "suiteId", s.frequency,
              s.weekday, to_char(s.time_of_day, 'HH24:MI') AS "timeOfDay", s.timezone, s.enabled, s.next_run_at AS "nextRunAt",
              s.last_error AS "lastError", p.name AS "projectName", e.name AS "environmentName", t.name AS "suiteName",
              CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('id', r.id, 'state', r.state, 'createdAt', r.created_at) END AS "lastRun"
       FROM schedules s JOIN projects p ON p.id = s.project_id JOIN environments e ON e.id = s.environment_id
       LEFT JOIN test_suites t ON t.id = s.suite_id LEFT JOIN runs r ON r.id = s.last_run_id
       WHERE p.organization_id = $1 AND p.archived_at IS NULL ORDER BY s.enabled DESC, s.next_run_at`,
      [organizationId],
    );
  }

  async create(user: AuthenticatedUser, input: ScheduleDto): Promise<Schedule> {
    const environment = await this.access.owned(Environment, user.userId, input.environmentId, 'editor');
    await this.checkSuite(environment.projectId, input.suiteId);
    const draft = this.db.getRepository(Schedule).create({
      weekday: 1, enabled: true, ...input, projectId: environment.projectId, createdBy: actorOf(user),
    });
    draft.nextRunAt = await this.nextRun(draft);
    const saved = await this.db.getRepository(Schedule).save(draft);
    await this.audit(user, saved, 'schedule.created');
    return saved;
  }

  async update(user: AuthenticatedUser, id: string, input: UpdateScheduleDto): Promise<Schedule> {
    const schedule = await this.access.owned(Schedule, user.userId, id, 'editor');
    if (input.environmentId && input.environmentId !== schedule.environmentId) {
      const environment = await this.access.owned(Environment, user.userId, input.environmentId, 'editor');
      if (environment.projectId !== schedule.projectId) throw new NotFoundException('Environment not found');
    }
    await this.checkSuite(schedule.projectId, input.suiteId);
    Object.assign(schedule, Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)));
    schedule.nextRunAt = schedule.enabled ? await this.nextRun(schedule) : null;
    schedule.lastError = null;
    const saved = await this.db.getRepository(Schedule).save(schedule);
    await this.audit(user, saved, 'schedule.updated');
    return saved;
  }

  async remove(user: AuthenticatedUser, id: string): Promise<void> {
    const schedule = await this.access.owned(Schedule, user.userId, id, 'editor');
    await this.db.getRepository(Schedule).delete(id);
    await this.audit(user, schedule, 'schedule.deleted');
  }

  private async audit(user: AuthenticatedUser, schedule: Schedule, action: string): Promise<void> {
    const project = await this.access.project(user.userId, schedule.projectId);
    await this.access.audit(project.organizationId, actorOf(user), action, 'schedule', schedule.id, schedule.name);
  }

  private async checkSuite(projectId: string, suiteId?: string | null): Promise<void> {
    if (suiteId && !(await this.db.getRepository(TestSuite).existsBy({ id: suiteId, projectId }))) {
      throw new NotFoundException('Test suite not found');
    }
  }

  // Postgres does the calendar work, so clock changes are handled: the local time stays the same.
  async nextRun(timing: Timing, after = new Date()): Promise<Date> {
    const [row] = await this.db.query(
      `SELECT min(at) AS at FROM (
         SELECT (day + $2::time) AT TIME ZONE $1 AS at, extract(dow FROM day)::int AS dow
         FROM generate_series(date_trunc('day', $5::timestamptz AT TIME ZONE $1), date_trunc('day', $5::timestamptz AT TIME ZONE $1) + interval '8 days', interval '1 day') day
       ) options WHERE at > $5::timestamptz AND ($3 = 'daily' OR dow = $4)`,
      [timing.timezone, timing.timeOfDay, timing.frequency, timing.weekday, after],
    );
    return row.at;
  }

  // Called by every worker. Moving next_run_at is the claim, so one due time starts one run.
  // If the server was down past several due times, only one run starts.
  async startDue(): Promise<void> {
    const due = await this.db.getRepository(Schedule).createQueryBuilder('s')
      .where('s.enabled AND s.next_run_at <= now()').limit(20).getMany();
    for (const schedule of due) {
      const claimed = await this.db.getRepository(Schedule)
        .update({ id: schedule.id, enabled: true, nextRunAt: LessThanOrEqual(new Date()) }, { nextRunAt: await this.nextRun(schedule) });
      if (!claimed.affected) continue;
      try {
        const busy = schedule.lastRunId && (await this.db.getRepository(Run).findOneBy({ id: schedule.lastRunId }));
        if (busy && ACTIVE_RUN_STATES.includes(busy.state)) {
          await this.db.getRepository(Schedule).update(schedule.id, { lastError: 'Skipped: the previous run was still going' });
          continue;
        }
        const environment = await this.db.getRepository(Environment).findOneByOrFail({ id: schedule.environmentId });
        const run = await this.runs.enqueue(environment, {
          environmentId: environment.id, suiteId: schedule.suiteId ?? undefined, trigger: 'schedule', createdBy: schedule.name,
        });
        await this.db.getRepository(Schedule).update(schedule.id, { lastRunId: run.id, lastError: null });
      } catch (error) {
        const message = error instanceof HttpException ? error.message : 'Could not start the run';
        this.logger.warn(`Schedule ${schedule.id}: ${String(error)}`);
        await this.db.getRepository(Schedule).update(schedule.id, { lastError: message });
      }
    }
  }
}
