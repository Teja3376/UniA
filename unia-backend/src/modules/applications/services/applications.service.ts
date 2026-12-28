import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import type {
  ApplicationDetail,
  ApplicationRow,
  ApplicationRun,
} from '@/modules/applications/dto/application-response.dto';
import type { ApplicationsOverview } from '@/modules/applications/dto/applications-overview.dto';

interface RunRow {
  id: string;
  started_at: Date;
  state: string;
  passed: number;
  failed: number;
  skipped: number;
  selected_modules: string[] | null;
  pages_checked: number;
  finished_at: Date | null;
  error: string | null;
}

// shortcut: the overview reads the runs/check_results tables with raw SQL instead of going
// through RunsService, because RunsModule already imports this module (a cycle otherwise).
// Move it to a read-model service if these queries grow.
@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applications: Repository<Application>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async upsertByOrigin(origin: string): Promise<Application> {
    await this.applications.createQueryBuilder().insert().values({ origin }).orIgnore().execute();
    return this.applications.findOneOrFail({ where: { origin } });
  }

  async overview(): Promise<ApplicationsOverview> {
    const rows: Array<{ id: string; origin: string; runs: number } & Partial<RunRow> & { last_id: string | null }> =
      await this.dataSource.query(`
        SELECT a.id, a.origin,
               (SELECT count(*)::int FROM runs r WHERE r.application_id = a.id) AS runs,
               lr.id AS last_id, lr.started_at, lr.state, lr.passed, lr.failed, lr.skipped
        FROM applications a
        LEFT JOIN LATERAL (
          SELECT * FROM runs r WHERE r.application_id = a.id ORDER BY r.started_at DESC LIMIT 1
        ) lr ON true
        ORDER BY lr.started_at DESC NULLS LAST, a.origin
      `);
    const [checks]: Array<{ runs: number; checks: number }> = await this.dataSource.query(
      `SELECT count(*)::int AS runs, coalesce(sum(passed + failed + skipped), 0)::int AS checks FROM runs`,
    );

    const items: ApplicationRow[] = rows.map((row) => {
      const lastRun = row.last_id
        ? {
            id: row.last_id,
            startedAt: new Date(row.started_at!).toISOString(),
            state: row.state!,
            passed: row.passed!,
            failed: row.failed!,
            skipped: row.skipped!,
          }
        : null;
      return { id: row.id, origin: row.origin, runs: row.runs, lastRun, passRate: passRate(lastRun) };
    });

    return {
      totals: {
        applications: items.length,
        runs: checks.runs,
        checks: checks.checks,
        openFailures: items.reduce((sum, item) => sum + (item.lastRun?.failed ?? 0), 0),
      },
      items,
    };
  }

  async detail(id: string): Promise<ApplicationDetail> {
    const application = await this.applications.findOne({ where: { id } });
    if (!application) throw new NotFoundException('Application not found');

    const runs: RunRow[] = await this.dataSource.query(
      `SELECT id, started_at, state, passed, failed, skipped, selected_modules, pages_checked, finished_at, error
       FROM runs WHERE application_id = $1 ORDER BY started_at DESC LIMIT 100`,
      [id],
    );
    const last = runs[0];
    const [modules]: Array<{ count: number }> = last
      ? await this.dataSource.query(`SELECT count(DISTINCT module)::int AS count FROM check_results WHERE run_id = $1`, [last.id])
      : [{ count: 0 }];

    return {
      id: application.id,
      origin: application.origin,
      runs: runs.length,
      modules: modules.count,
      pagesChecked: last?.pages_checked ?? 0,
      failuresNow: last?.failed ?? 0,
      runHistory: runs.map(toApplicationRun),
    };
  }
}

function passRate(run: { passed: number; failed: number } | null): number | null {
  if (!run || run.passed + run.failed === 0) return null;
  return Math.round((run.passed / (run.passed + run.failed)) * 100);
}

function toApplicationRun(row: RunRow): ApplicationRun {
  return {
    id: row.id,
    startedAt: new Date(row.started_at).toISOString(),
    state: row.state,
    passed: row.passed,
    failed: row.failed,
    skipped: row.skipped,
    selectedModules: row.selected_modules,
    pagesChecked: row.pages_checked,
    finishedAt: row.finished_at ? new Date(row.finished_at).toISOString() : null,
    error: row.error,
  };
}
