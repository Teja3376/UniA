import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { DataSource } from 'typeorm';
import { cleanup, freshDatabase, setupEnvironment } from '@/tests/harness';

let db: DataSource;
before(async () => {
  await setupEnvironment();
  db = await freshDatabase(false);
});
after(async () => {
  await db?.destroy();
  await cleanup();
});

test('old sites and runs survive the workspace migration, both ways', async () => {
  const { InitialSchema1762000000000 } = await import('@/database/migrations/1762000000000-InitialSchema');
  const { Workspace1767000000000 } = await import('@/database/migrations/1767000000000-Workspace');
  const runner = db.createQueryRunner();
  await new InitialSchema1762000000000().up(runner);
  await db.query(`
    INSERT INTO applications (origin) VALUES ('https://a.example'), ('https://b.example');
    INSERT INTO runs (application_id, start_url, max_pages, max_depth, state, passed)
      SELECT id, origin || '/', 25, 3, s, 1 FROM applications, unnest(ARRAY['finished','running']) s;
    INSERT INTO check_results (run_id, module, url, kind, name, viewport, status, expected, actual)
      SELECT id, '/', '/', 'page', 'load', 'n/a', 'pass', 'x', 'x' FROM runs`);
  const before = await db.query(`SELECT id, start_url FROM runs ORDER BY id`);

  const migration = new Workspace1767000000000();
  await migration.up(runner);
  const after = await db.query(
    `SELECT r.id, r.start_url, e.base_url, o.name AS org, r.state, r.created_at = r.started_at AS dated FROM runs r
     JOIN environments e ON e.id = r.environment_id JOIN projects p ON p.id = r.project_id AND e.project_id = p.id
     JOIN organizations o ON o.id = p.organization_id ORDER BY r.id`,
  );
  assert.deepEqual(after.map((r: any) => ({ id: r.id, start_url: r.start_url })), before);
  assert.ok(after.every((r: any) => r.start_url === `${r.base_url}/` && r.org === 'Imported' && r.dated));
  assert.deepEqual(after.map((r: any) => r.state).sort(), ['failed', 'failed', 'finished', 'finished']);
  assert.equal((await db.query(`SELECT count(*)::int AS n FROM check_results`))[0].n, 4);
  assert.equal((await db.query(`SELECT count(*)::int AS n FROM organization_members`))[0].n, 0, 'nobody sees them until claimed');

  await migration.down(runner);
  assert.deepEqual((await db.query(`SELECT origin FROM applications ORDER BY 1`)).map((r: any) => r.origin), ['https://a.example', 'https://b.example']);
  assert.deepEqual(await db.query(`SELECT id, start_url FROM runs ORDER BY id`), before);
  await migration.up(runner);
  await runner.release();
});

test('the entities match the migrated tables', async () => {
  // Compare columns only: index and constraint names are chosen by the migration.
  for (const meta of db.entityMetadatas) {
    const rows = await db.query(
      `SELECT column_name AS name, is_nullable = 'YES' AS nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`,
      [meta.tableName],
    );
    const columns = new Map(rows.map((r: any) => [r.name, r.nullable]));
    for (const column of meta.columns) {
      assert.equal(columns.get(column.databaseName), column.isNullable, `${meta.tableName}.${column.databaseName}`);
    }
  }
});
