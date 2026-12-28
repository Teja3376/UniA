import { DataSource, type DataSourceOptions } from 'typeorm';
import { validateEnv } from '@/config/validation';
import { ApiKey } from '@/modules/organizations/entities/api-key.entity';
import { AuditEvent } from '@/modules/organizations/entities/audit-event.entity';
import { Invitation } from '@/modules/organizations/entities/invitation.entity';
import { Member } from '@/modules/organizations/entities/member.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Environment } from '@/modules/projects/entities/environment.entity';
import { PageEntry } from '@/modules/projects/entities/page.entity';
import { Project } from '@/modules/projects/entities/project.entity';
import { TestCase } from '@/modules/projects/entities/test-case.entity';
import { TestSuite } from '@/modules/projects/entities/test-suite.entity';
import { Schedule } from '@/modules/schedules/entities/schedule.entity';
import { Run } from '@/modules/runs/entities/run.entity';
import { CheckResult } from '@/modules/runs/entities/check-result.entity';
import { InitialSchema1762000000000 } from '@/database/migrations/1762000000000-InitialSchema';
import { Workspace1767000000000 } from '@/database/migrations/1767000000000-Workspace';

type SslOption = { rejectUnauthorized: boolean } | false;

// Register by hand: the CLI does not scan folders.
export const ENTITIES = [
  Organization, Member, Invitation, ApiKey, AuditEvent,
  Project, Environment, PageEntry, TestSuite, TestCase,
  Run, CheckResult, Schedule,
];

export const MIGRATIONS = [InitialSchema1762000000000, Workspace1767000000000];

export const MIGRATIONS_TABLE = 'unia_migrations';

export function buildSslOptions(enabled: boolean, rejectUnauthorized: boolean): SslOption {
  if (!enabled) {
    return false;
  }
  return { rejectUnauthorized };
}

export function buildDataSourceOptions(env: ReturnType<typeof validateEnv>): DataSourceOptions {
  return {
    type: 'postgres',
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    ssl: buildSslOptions(env.DB_SSL, env.DB_SSL_REJECT_UNAUTHORIZED),
    entities: ENTITIES,
    migrations: MIGRATIONS,
    // Hard rules for this project - never flip these.
    synchronize: false,
    migrationsRun: false,
    migrationsTableName: MIGRATIONS_TABLE,
    logging: false,
  };
}

export function createDataSource(): DataSource {
  return new DataSource(buildDataSourceOptions(validateEnv()));
}

export default createDataSource;
