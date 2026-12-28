import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, describe, test } from 'node:test';
import type { INestApplication, INestApplicationContext } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { fixtureSite } from '@/tests/fixture-site';
import { cleanup, freshDatabase, serve, setupEnvironment, startApi, startWorker, storage, stored, until, type Call } from '@/tests/harness';

let db: DataSource;
let app: INestApplication;
let worker: INestApplicationContext | null = null;
let user: Call;
let org: string;
let project: string;
const ENDED = ['finished', 'failed', 'cancelled'];

before(async () => {
  await setupEnvironment();
  db = await freshDatabase();
  const api = await startApi();
  app = api.app;
  user = await api.as('owner');
  org = (await user('GET', '/organizations')).body[0].id;
});
after(async () => {
  await worker?.close();
  await app?.close();
  await db?.destroy();
  await cleanup();
});

async function environment(baseUrl: string, extra: object = {}): Promise<string> {
  const { body, status } = await user('POST', `/organizations/${org}/projects`, {
    name: 'Fixture', environment: { name: 'Test', type: 'staging', baseUrl, authorized: true, ...extra },
  });
  assert.equal(status, 201, JSON.stringify(body));
  project = body.id;
  return body.environments[0].id;
}
const start = async (body: object): Promise<string> => {
  await resetRateLimit();
  const response = await user('POST', '/runs', body);
  assert.equal(response.status, 201, JSON.stringify(response.body));
  return response.body.id;
};
async function resetRateLimit(): Promise<void> {
  const { ThrottlerStorage } = await import('@nestjs/throttler');
  const limiter = app.get<{ storage: Map<string, unknown>; hitExpirations: Map<string, unknown> }>(ThrottlerStorage, { strict: false });
  limiter.storage.clear();
  limiter.hitExpirations.clear();
}
const read = async (id: string) => (await user('GET', `/runs/${id}`)).body;
const reach = (id: string, ...states: string[]) => until(() => read(id), (run) => states.includes(run.state) || ENDED.includes(run.state));
const results = async (id: string) => (await user('GET', `/runs/${id}/results?limit=500`)).body.items as any[];

// First, without a worker: what the queue itself guarantees.
test('a queued run can be cancelled, and two workers never take the same run', async () => {
  const environmentId = await environment('http://127.0.0.1:1');
  const cancelled = await start({ environmentId });
  assert.equal((await user('POST', `/runs/${cancelled}/cancel`)).status, 204);
  assert.equal((await read(cancelled)).state, 'cancelled');

  const ids = await Promise.all(Array.from({ length: 6 }, () => start({ environmentId })));
  const { RunWorker } = await import('@/modules/worker/services/run-worker.service');
  const claimers = ['a', 'b', 'c'].map((id) => Object.assign(Object.create(RunWorker.prototype), { id, db }));
  const claimed = (await Promise.all([...claimers, ...claimers, ...claimers].map((w) => w.claim()))).filter(Boolean).map((r: any) => r.id);
  assert.deepEqual(claimed.sort(), ids.sort());

  // Nobody sends heartbeats for them, so they are closed with a reason, and late writes are refused.
  await db.query(`UPDATE runs SET heartbeat_at = now() - interval '2 minutes' WHERE id = ANY($1)`, [ids]);
  await claimers[0].closeAbandoned.call(Object.assign(claimers[0], { logger: { warn: () => undefined } }));
  const run = await read(ids[0]);
  assert.equal(run.state, 'failed');
  assert.match(run.error, /worker stopped/);
  assert.equal(await claimers[0].tryPatch(ids[0], ['running'], { state: 'finished' }), false);
});

test('a workspace has a limit on runs in progress', async () => {
  const environmentId = await environment('http://127.0.0.1:1');
  await resetRateLimit();
  const answers = await Promise.all(Array.from({ length: 13 }, () => user('POST', '/runs', { environmentId })));
  assert.equal(answers.filter((a) => a.status === 201).length, 10);
  await db.query(`UPDATE runs SET state = 'cancelled' WHERE state = 'queued'`);
});

test('a worker that is killed mid-run leaves a clear failure', async () => {
  const environmentId = await environment(`${await serve(fixtureSite().handler)}/slow`);
  const id = await start({ environmentId, modules: [] });
  const child = spawn(process.execPath, ['--import', './dist/runtime/register-alias.js', 'dist/worker.js'], { stdio: 'ignore' });
  await reach(id, 'running');
  child.kill('SIGKILL');
  await new Promise((resolve) => child.on('exit', resolve));
  await db.query(`UPDATE runs SET heartbeat_at = now() - interval '2 minutes' WHERE id = $1`, [id]);
  worker = await startWorker();
  const run = await reach(id, 'failed');
  assert.match(run.error, /worker stopped/);
});

// The rest share one worker and can wait on each other's browsers.
describe('with a worker', { concurrency: 4 }, () => {
  test('safe inspection: finds the site, asks for modules, changes nothing', async () => {
    const site = fixtureSite();
    const environmentId = await environment(await serve(site.handler), { excludedPaths: ['/admin'] });
    const id = await start({ environmentId });
    const paused = await reach(id, 'waiting_for_modules');
    assert.equal(paused.state, 'waiting_for_modules', paused.error);
    assert.deepEqual(paused.modules.map((m: any) => m.name), ['/', '100%', 'broken', 'orders']);
    assert.equal((await user('POST', `/runs/${id}/modules`, { modules: ['nope'] })).status, 400);
    const answers = await Promise.all([1, 2].map(() => user('POST', `/runs/${id}/modules`, { modules: ['orders', 'broken', '100%'] })));
    assert.deepEqual(answers.map((a) => a.status).sort(), [204, 409], 'only one answer wins');

    const run = await reach(id);
    assert.equal(run.state, 'finished', run.error);
    assert.equal(run.warning, null);
    const checks = await results(id);
    assert.deepEqual([...new Set(checks.map((c) => c.kind))].sort(), ['a11y', 'api', 'layout', 'page']);
    assert.deepEqual(site.log, [], 'no request changed data');
    assert.equal(run.passed + run.failed + run.skipped, checks.length);

    const api = checks.find((c) => c.name === 'GET /api/fail');
    assert.equal(api.status, 'fail');
    assert.ok(api.evidence.requests.some((r: string) => r.includes('/api/fail 500')));
    assert.ok(!JSON.stringify(checks).includes('private-token'), 'query strings stay out of evidence');
    assert.ok(checks.some((c) => c.kind === 'a11y' && c.name === 'image-alt' && c.status === 'fail'));

    // The export matches the dashboard, and the local copy is gone.
    const file = JSON.parse(stored.get(`/test/unia/runs/${id}/results.json`)!.toString());
    assert.equal(file.length, checks.length);
    assert.equal((await user('GET', `/runs/${id}/files?path=summary.html`)).status, 200);
    const shot = checks.find((c) => c.screenshot).screenshot;
    const link = await user('GET', `/runs/${id}/files?path=${shot}`);
    assert.equal((await fetch(link.body.url)).status, 200, 'the stored path opens the screenshot');
    const pages = (await user('GET', `/environments/${environmentId}/pages`)).body;
    assert.deepEqual(pages.map((p: any) => p.path).sort(), ['/', '/100%', '/broken', '/orders', '/orders/new']);
  });

  test('interactive checks click and type, but never the dangerous button or the form', async () => {
    const site = fixtureSite();
    const environmentId = await environment(await serve(site.handler), { safety: 'interactive', excludedPaths: ['/broken', '/100%', '/admin'] });
    const id = await start({ environmentId, kinds: ['button', 'field'], modules: ['orders'] });
    const run = await reach(id);
    assert.equal(run.state, 'finished', run.error);
    const checks = await results(id);
    const status = (name: string) => checks.find((c) => c.kind === 'button' && c.name === name)?.status;
    assert.deepEqual([status('Open filter'), status('Delete order'), status('Export'), status('Save order')], ['pass', 'skip', 'fail', 'skip']);
    assert.ok(site.log.includes('POST /api/draft'), 'typing can reach the server, which is why this mode is opt-in');
    assert.ok(!site.log.some((entry) => entry.startsWith('DELETE') || entry === 'POST /orders'));
  });

  test('sign-in and code pauses, with nothing left behind', async () => {
    const environmentId = await environment(`${await serve(fixtureSite().handler)}/private`);
    const id = await start({ environmentId, kinds: ['page'], modules: [] });
    assert.equal((await reach(id, 'waiting_for_credentials')).authPage, '/login');
    assert.equal((await user('POST', `/runs/${id}/auth`, { otp: '123456' })).status, 409);
    await user('POST', `/runs/${id}/auth`, { email: 'me@site.test', password: 'hunter2-secret' });
    assert.equal((await reach(id, 'waiting_for_otp')).state, 'waiting_for_otp');
    await user('POST', `/runs/${id}/auth`, { otp: '987654' });
    const run = await reach(id);
    assert.equal(run.state, 'finished', run.error);
    const kept = JSON.stringify([run, await results(id), await db.query('SELECT * FROM audit_events'), [...stored.values()].map(String)]);
    assert.ok(!kept.includes('hunter2-secret') && !kept.includes('987654'));
    assert.equal((await db.query('SELECT count(*)::int AS n FROM run_inputs WHERE run_id = $1', [id]))[0].n, 0);
  });

  test('a run can be cancelled while waiting and while a page is loading', async () => {
    const base = await serve(fixtureSite().handler);
    const waiting = await start({ environmentId: await environment(base) });
    await reach(waiting, 'waiting_for_modules');
    assert.equal((await user('POST', `/runs/${waiting}/cancel`)).status, 204);
    assert.equal((await reach(waiting)).state, 'cancelled');
    assert.equal((await user('POST', `/runs/${waiting}/cancel`)).status, 409);

    const loading = await start({ environmentId: await environment(`${base}/slow`) });
    await until(() => read(loading), (run) => run.current?.includes('/slow'));
    const asked = Date.now();
    await user('POST', `/runs/${loading}/cancel`);
    assert.equal((await reach(loading)).state, 'cancelled');
    assert.ok(Date.now() - asked < 10_000, 'does not wait for the page');
  });

  test('saved test cases, then a comparison of two runs', async () => {
    const environmentId = await environment(await serve(fixtureSite().handler), { safety: 'interactive' });
    const suite = (await user('POST', `/projects/${project}/suites`, { name: 'Journeys' })).body.id;
    const add = async (name: string, steps: object[]) => (await user('POST', `/suites/${suite}/cases`, { name, steps })).body.id;
    await add('Browse', [{ action: 'click', target: 'Orders' }, { action: 'expect_url', value: '/orders' }, { action: 'click', target: 'Open filter' }]);
    const wrong = await add('Wrong text', [{ action: 'goto', value: '/orders' }, { action: 'expect_url', value: '/nowhere' }]);
    await add('Dangerous', [{ action: 'goto', value: '/orders' }, { action: 'click', target: 'Delete order' }]);
    await add('Leaves', [{ action: 'goto', value: 'https://example.com/' }]);

    const first = await start({ environmentId, suiteId: suite });
    const run = await reach(first);
    assert.equal(run.state, 'finished', run.error);
    const outcome = Object.fromEntries((await results(first)).map((c) => [c.name, c.status]));
    assert.deepEqual(outcome, { Browse: 'pass', 'Wrong text': 'fail', Dangerous: 'skip', Leaves: 'skip' });

    await user('PATCH', `/cases/${wrong}`, { steps: [{ action: 'goto', value: '/orders' }, { action: 'expect_url', value: '/orders' }] });
    const second = await start({ environmentId, suiteId: suite });
    await reach(second);
    const { base, items } = (await user('GET', `/runs/${second}/compare`)).body;
    assert.equal(base.id, first);
    assert.deepEqual(items.map((i: any) => [i.name, i.change]), [['Wrong text', 'fixed']]);
  });

  test('a failure stays open until something checks it again', async () => {
    const mine = (await user('POST', '/organizations', { name: 'Open failures' })).body.id;
    const made = (await user('POST', `/organizations/${mine}/projects`, {
      name: 'Shop', environment: { name: 'Test', type: 'staging', baseUrl: await serve(fixtureSite().handler), authorized: true, safety: 'interactive' },
    })).body;
    const environmentId = made.environments[0].id;
    const suiteId = (await user('POST', `/projects/${made.id}/suites`, { name: 'Journey' })).body.id;
    const testCase = (await user('POST', `/suites/${suiteId}/cases`, { name: 'Refund', steps: [{ action: 'goto', value: '/orders' }, { action: 'expect_url', value: '/nowhere' }] })).body.id;
    const finish = async (input: object) => {
      const id = await start({ environmentId, ...input });
      const run = await reach(id);
      assert.equal(run.state, 'finished', run.error);
      return id;
    };
    const open = async () => (await user('GET', `/organizations/${mine}/overview`)).body.openFailures.map((f: any) => f.name).sort();

    await finish({ kinds: ['button'], modules: ['orders'] });
    assert.deepEqual(await open(), ['Export']);
    await finish({ suiteId });
    const narrow = await finish({ kinds: ['page'], modules: ['orders'] });
    assert.deepEqual(await open(), ['Export', 'Refund'], 'a run without buttons or test cases clears neither');

    await user('PATCH', `/cases/${testCase}`, { steps: [{ action: 'goto', value: '/orders' }] });
    await finish({ suiteId });
    assert.deepEqual(await open(), ['Export']);
    // As if that run had checked buttons and the broken one was gone.
    await db.query(`UPDATE runs SET config = jsonb_set(config, '{kinds}', '["page","button"]') WHERE id = $1`, [narrow]);
    assert.deepEqual(await open(), []);
  });

  test('a schedule starts one run, and says why when the site needs a person', async () => {
    const environmentId = await environment(`${await serve(fixtureSite().handler)}/private`);
    const schedule = (await user('POST', '/schedules', { name: 'Nightly', environmentId, frequency: 'daily', timeOfDay: '02:00', timezone: 'UTC' })).body;
    await db.query(`UPDATE schedules SET next_run_at = now() - interval '3 days' WHERE id = $1`, [schedule.id]);
    const { SchedulesService } = await import('@/modules/schedules/services/schedules.service');
    const service = app.get(SchedulesService, { strict: false });
    await Promise.all([service.startDue(), service.startDue()]);
    const started = await db.query(`SELECT id FROM runs WHERE environment_id = $1`, [environmentId]);
    assert.equal(started.length, 1);
    const run = await reach(started[0].id);
    assert.equal(run.state, 'failed');
    assert.match(run.error, /Save sign-in details/);
  });
});

test('a failed upload is shown as a warning, not hidden', async () => {
  const environmentId = await environment(`${await serve(fixtureSite().handler)}/private/reports`);
  storage.down = true;
  const run = await reach(await start({ environmentId, kinds: ['page'], modules: [] }));
  storage.down = false;
  assert.equal(run.state, 'finished');
  assert.match(run.warning, /could not be uploaded/);
});
