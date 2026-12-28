import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1762000000000 implements MigrationInterface {
  name = 'InitialSchema1762000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "applications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "origin" text NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_applications_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_applications_origin" UNIQUE ("origin")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "runs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "application_id" uuid NOT NULL,
        "start_url" text NOT NULL,
        "max_pages" integer NOT NULL,
        "max_depth" integer NOT NULL,
        "state" text NOT NULL DEFAULT 'running',
        "selected_modules" text[],
        "pages_checked" integer NOT NULL DEFAULT 0,
        "passed" integer NOT NULL DEFAULT 0,
        "failed" integer NOT NULL DEFAULT 0,
        "skipped" integer NOT NULL DEFAULT 0,
        "error" text,
        "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "finished_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_runs_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_runs_state" CHECK ("state" IN ('running', 'waiting_for_credentials', 'waiting_for_otp', 'waiting_for_modules', 'finished', 'failed')),
        CONSTRAINT "CHK_runs_caps" CHECK ("max_pages" > 0 AND "max_depth" >= 0),
        CONSTRAINT "FK_runs_application" FOREIGN KEY ("application_id")
          REFERENCES "applications"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_runs_application_started" ON "runs" ("application_id", "started_at")`,
    );
    await queryRunner.query(`
      CREATE TABLE "check_results" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "run_id" uuid NOT NULL,
        "module" text NOT NULL,
        "url" text NOT NULL,
        "kind" text NOT NULL,
        "name" text NOT NULL,
        "viewport" text NOT NULL,
        "status" text NOT NULL,
        "expected" text NOT NULL,
        "actual" text NOT NULL,
        "screenshot" text,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_check_results_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_check_results_kind" CHECK ("kind" IN ('page', 'api', 'button', 'field', 'layout', 'auth')),
        CONSTRAINT "CHK_check_results_status" CHECK ("status" IN ('pass', 'fail', 'skip')),
        CONSTRAINT "CHK_check_results_viewport" CHECK ("viewport" IN ('390', '768', '1440', 'n/a')),
        CONSTRAINT "FK_check_results_run" FOREIGN KEY ("run_id")
          REFERENCES "runs"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_check_results_run_status" ON "check_results" ("run_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_check_results_run_module" ON "check_results" ("run_id", "module")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "check_results"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "runs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "applications"`);
  }
}
