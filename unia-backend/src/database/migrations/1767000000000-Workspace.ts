import type { MigrationInterface, QueryRunner } from 'typeorm';

const STATES = `'queued','running','waiting_for_credentials','waiting_for_otp','waiting_for_modules','finalizing','cancelling','cancelled','finished','failed'`;
const OLD_STATES = `'running','waiting_for_credentials','waiting_for_otp','waiting_for_modules','finished','failed'`;

// applications -> projects + environments, everything owned by an organization.
// Existing sites move into an "Imported" organization with no members: `npm run claim -- <user-id>` gives it an owner.
export class Workspace1767000000000 implements MigrationInterface {
  name = 'Workspace1767000000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE organizations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        imported boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE organization_members (
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        user_id text NOT NULL,
        email text,
        role text NOT NULL CHECK (role IN ('owner','admin','editor','viewer')),
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (organization_id, user_id)
      );
      CREATE INDEX idx_members_user ON organization_members (user_id);
      CREATE TABLE organization_invitations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        role text NOT NULL CHECK (role IN ('admin','editor','viewer')),
        token_hash text NOT NULL UNIQUE,
        created_by text NOT NULL,
        expires_at timestamptz NOT NULL,
        accepted_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE api_keys (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        name text NOT NULL,
        prefix text NOT NULL,
        key_hash text NOT NULL UNIQUE,
        created_by text NOT NULL,
        last_used_at timestamptz,
        revoked_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE audit_events (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        actor text NOT NULL,
        action text NOT NULL,
        resource_type text NOT NULL,
        resource_id text,
        detail text,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX idx_audit_org_created ON audit_events (organization_id, created_at DESC);

      ALTER TABLE applications RENAME TO projects;
      ALTER TABLE projects RENAME CONSTRAINT "PK_applications_id" TO "PK_projects_id";
      ALTER TABLE projects DROP CONSTRAINT "UQ_applications_origin";
      ALTER TABLE projects
        ADD organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
        ADD name text,
        ADD description text NOT NULL DEFAULT '',
        ADD archived_at timestamptz;

      INSERT INTO organizations (name, imported) SELECT 'Imported', true WHERE EXISTS (SELECT 1 FROM projects);
      UPDATE projects SET organization_id = (SELECT id FROM organizations WHERE imported), name = origin;
      ALTER TABLE projects ALTER organization_id SET NOT NULL, ALTER name SET NOT NULL;
      CREATE INDEX idx_projects_org ON projects (organization_id);

      CREATE TABLE environments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        name text NOT NULL,
        type text NOT NULL CHECK (type IN ('development','staging','production')),
        base_url text NOT NULL,
        safety text NOT NULL DEFAULT 'inspect' CHECK (safety IN ('inspect','interactive')),
        excluded_paths text[] NOT NULL DEFAULT '{}',
        max_pages integer NOT NULL DEFAULT 25 CHECK (max_pages > 0),
        max_depth integer NOT NULL DEFAULT 3 CHECK (max_depth >= 0),
        login_encrypted text,
        authorized_by text,
        authorized_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (project_id, name),
        CONSTRAINT chk_production_is_safe CHECK (NOT (type = 'production' AND safety = 'interactive'))
      );
      INSERT INTO environments (project_id, name, type, base_url) SELECT id, 'Default', 'production', origin FROM projects;
      ALTER TABLE projects DROP COLUMN origin;

      CREATE TABLE pages (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        environment_id uuid NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
        path text NOT NULL,
        title text NOT NULL DEFAULT '',
        module text NOT NULL,
        module_locked boolean NOT NULL DEFAULT false,
        excluded boolean NOT NULL DEFAULT false,
        first_seen_at timestamptz NOT NULL DEFAULT now(),
        last_seen_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (environment_id, path)
      );
      CREATE TABLE test_suites (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        name text NOT NULL,
        description text NOT NULL DEFAULT '',
        kinds text[] NOT NULL DEFAULT '{}',
        modules text[] NOT NULL DEFAULT '{}',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX idx_suites_project ON test_suites (project_id);
      CREATE TABLE test_cases (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        suite_id uuid NOT NULL REFERENCES test_suites(id) ON DELETE CASCADE,
        name text NOT NULL,
        description text NOT NULL DEFAULT '',
        priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','critical')),
        enabled boolean NOT NULL DEFAULT true,
        steps jsonb NOT NULL,
        version integer NOT NULL DEFAULT 1,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX idx_cases_suite ON test_cases (suite_id);
    `);

    await q.query(`
      ALTER TABLE runs RENAME COLUMN application_id TO project_id;
      ALTER TABLE runs RENAME CONSTRAINT "FK_runs_application" TO "FK_runs_project";
      ALTER INDEX idx_runs_application_started RENAME TO idx_runs_project_started;
      ALTER TABLE runs DROP CONSTRAINT "CHK_runs_state";
      ALTER TABLE runs
        ALTER state SET DEFAULT 'queued',
        ALTER started_at DROP NOT NULL,
        ALTER started_at DROP DEFAULT,
        ADD CONSTRAINT "CHK_runs_state" CHECK (state IN (${STATES})),
        ADD created_at timestamptz,
        ADD environment_id uuid REFERENCES environments(id) ON DELETE CASCADE,
        ADD suite_id uuid REFERENCES test_suites(id) ON DELETE SET NULL,
        ADD trigger text NOT NULL DEFAULT 'manual' CHECK (trigger IN ('manual','schedule','ci')),
        ADD created_by text,
        ADD commit_sha text,
        ADD config jsonb NOT NULL DEFAULT '{}',
        ADD worker_id text,
        ADD heartbeat_at timestamptz,
        ADD current text,
        ADD pages_total integer NOT NULL DEFAULT 0,
        ADD modules jsonb,
        ADD auth_page text,
        ADD pause_id uuid,
        ADD warning text;
      UPDATE runs SET created_at = started_at,
        environment_id = (SELECT e.id FROM environments e WHERE e.project_id = runs.project_id),
        config = '{"kinds":["page","field","button","api","layout"],"safety":"interactive"}';
      ALTER TABLE runs ALTER created_at SET NOT NULL, ALTER created_at SET DEFAULT now(), ALTER environment_id SET NOT NULL;
      UPDATE runs SET state = 'failed', error = 'Interrupted by an upgrade', finished_at = now()
        WHERE state NOT IN ('finished','failed');
      CREATE INDEX idx_runs_queue ON runs (created_at) WHERE state = 'queued';

      CREATE TABLE run_inputs (
        pause_id uuid PRIMARY KEY,
        run_id uuid NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        ciphertext text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );

      ALTER TABLE check_results DROP CONSTRAINT "CHK_check_results_kind";
      ALTER TABLE check_results
        ADD CONSTRAINT "CHK_check_results_kind" CHECK (kind IN ('page','api','button','field','layout','auth','a11y','test')),
        ADD classification text,
        ADD evidence jsonb;

      CREATE TABLE schedules (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        environment_id uuid NOT NULL REFERENCES environments(id) ON DELETE CASCADE,
        suite_id uuid REFERENCES test_suites(id) ON DELETE CASCADE,
        name text NOT NULL,
        frequency text NOT NULL CHECK (frequency IN ('daily','weekly')),
        weekday integer NOT NULL DEFAULT 1 CHECK (weekday BETWEEN 0 AND 6),
        time_of_day time NOT NULL,
        timezone text NOT NULL,
        enabled boolean NOT NULL DEFAULT true,
        next_run_at timestamptz,
        last_run_id uuid REFERENCES runs(id) ON DELETE SET NULL,
        last_error text,
        created_by text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX idx_schedules_due ON schedules (next_run_at) WHERE enabled;
    `);
  }

  // Refuses (unique violation, rolled back) if two projects now share an address.
  public async down(q: QueryRunner): Promise<void> {
    await q.query(`
      DROP TABLE schedules, run_inputs;
      DELETE FROM check_results WHERE kind IN ('a11y','test');
      ALTER TABLE check_results DROP CONSTRAINT "CHK_check_results_kind", DROP classification, DROP evidence;
      ALTER TABLE check_results ADD CONSTRAINT "CHK_check_results_kind" CHECK (kind IN ('page','api','button','field','layout','auth'));
      DROP INDEX idx_runs_queue;
      ALTER TABLE runs DROP CONSTRAINT "CHK_runs_state";
      UPDATE runs SET state = 'failed', error = coalesce(error, 'Did not finish') WHERE state NOT IN (${OLD_STATES});
      UPDATE runs SET started_at = created_at WHERE started_at IS NULL;
      ALTER TABLE runs DROP created_at, DROP environment_id, DROP suite_id, DROP trigger, DROP created_by, DROP commit_sha,
        DROP config, DROP worker_id, DROP heartbeat_at, DROP current, DROP pages_total, DROP modules, DROP auth_page,
        DROP pause_id, DROP warning,
        ALTER state SET DEFAULT 'running', ALTER started_at SET DEFAULT now(), ALTER started_at SET NOT NULL,
        ADD CONSTRAINT "CHK_runs_state" CHECK (state IN (${OLD_STATES}));
      ALTER INDEX idx_runs_project_started RENAME TO idx_runs_application_started;
      ALTER TABLE runs RENAME CONSTRAINT "FK_runs_project" TO "FK_runs_application";
      ALTER TABLE runs RENAME COLUMN project_id TO application_id;
      DROP TABLE test_cases, test_suites, pages;
      ALTER TABLE projects ADD origin text;
      UPDATE projects p SET origin = (SELECT e.base_url FROM environments e WHERE e.project_id = p.id ORDER BY e.created_at LIMIT 1);
      ALTER TABLE projects ALTER origin SET NOT NULL;
      DROP TABLE environments;
      ALTER TABLE projects DROP organization_id, DROP name, DROP description, DROP archived_at;
      ALTER TABLE projects RENAME CONSTRAINT "PK_projects_id" TO "PK_applications_id";
      ALTER TABLE projects RENAME TO applications;
      ALTER TABLE applications ADD CONSTRAINT "UQ_applications_origin" UNIQUE (origin);
      DROP TABLE audit_events, api_keys, organization_invitations, organization_members, organizations;
    `);
  }
}
