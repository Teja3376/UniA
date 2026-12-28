import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { cleanup, freshDatabase, setupEnvironment, startApi, token, type Call } from '@/tests/harness';

let db: DataSource;
let app: INestApplication;
let raw: (bearer: string) => Call;
let owner: Call;
let outsider: Call;
let viewer: Call;
const ids: Record<string, string> = {};
const target = { name: 'Staging', type: 'staging', baseUrl: 'http://127.0.0.1:1', authorized: true };

before(async () => {
  await setupEnvironment();
  db = await freshDatabase();
  const api = await startApi();
  ({ app, raw } = api);
  [owner, outsider, viewer] = await Promise.all(['owner', 'outsider', 'viewer'].map(api.as));

  ids.org = (await owner('GET', '/organizations')).body[0].id;
  await outsider('GET', '/organizations');
  const project = await owner('POST', `/organizations/${ids.org}/projects`, { name: 'Shop', environment: target });
  assert.equal(project.status, 201, JSON.stringify(project.body));
  ids.project = project.body.id;
  ids.env = project.body.environments[0].id;
  ids.suite = (await owner('POST', `/projects/${ids.project}/suites`, { name: 'Smoke', kinds: ['page'] })).body.id;
  ids.case = (await owner('POST', `/suites/${ids.suite}/cases`, { name: 'Home', steps: [{ action: 'expect_text', value: 'Hi' }] })).body.id;
  ids.schedule = (await owner('POST', '/schedules', { name: 'Nightly', environmentId: ids.env, frequency: 'daily', timeOfDay: '02:00', timezone: 'UTC' })).body.id;
  ids.run = (await owner('POST', '/runs', { environmentId: ids.env })).body.id;
  ids.page = (await db.query(`INSERT INTO pages (environment_id, path, module) VALUES ($1, '/', '/') RETURNING id`, [ids.env]))[0].id;
  const invitation = await owner('POST', `/organizations/${ids.org}/invitations`, { role: 'viewer' });
  ids.invite = invitation.body.token;
  assert.equal((await viewer('POST', '/invitations/accept', { token: ids.invite })).status, 201);
  assert.ok(Object.values(ids).every(Boolean), JSON.stringify(ids));
});

after(async () => {
  await app?.close();
  await db?.destroy();
  await cleanup();
});

const step = { name: 'x', steps: [{ action: 'expect_text', value: 'x' }] };
// Every route that names a resource: [method, path, body, is a write].
const routes = (): [string, string, unknown?, boolean?][] => [
  ['PATCH', `/organizations/${ids.org}`, { name: 'x' }, true],
  ['GET', `/organizations/${ids.org}/members`],
  ['PATCH', `/organizations/${ids.org}/members/owner`, { role: 'viewer' }, true],
  ['DELETE', `/organizations/${ids.org}/members/owner`, undefined, true],
  ['POST', `/organizations/${ids.org}/invitations`, { role: 'viewer' }, true],
  ['GET', `/organizations/${ids.org}/api-keys`, undefined, true],
  ['POST', `/organizations/${ids.org}/api-keys`, { name: 'x' }, true],
  ['DELETE', `/organizations/${ids.org}/api-keys/${ids.run}`, undefined, true],
  ['GET', `/organizations/${ids.org}/audit`, undefined, true],
  ['GET', `/organizations/${ids.org}/projects`],
  ['POST', `/organizations/${ids.org}/projects`, { name: 'x', environment: target }, true],
  ['GET', `/organizations/${ids.org}/runs`],
  ['GET', `/organizations/${ids.org}/overview`],
  ['GET', `/organizations/${ids.org}/schedules`],
  ['GET', `/projects/${ids.project}`],
  ['PATCH', `/projects/${ids.project}`, { name: 'x' }, true],
  ['POST', `/projects/${ids.project}/environments`, { ...target, name: 'x' }, true],
  ['PATCH', `/environments/${ids.env}`, { name: 'x' }, true],
  ['DELETE', `/environments/${ids.env}`, undefined, true],
  ['PUT', `/environments/${ids.env}/login`, { email: 'a', password: 'b' }, true],
  ['DELETE', `/environments/${ids.env}/login`, undefined, true],
  ['GET', `/environments/${ids.env}/pages`],
  ['PATCH', `/pages/${ids.page}`, { excluded: true }, true],
  ['GET', `/projects/${ids.project}/suites`],
  ['POST', `/projects/${ids.project}/suites`, { name: 'x' }, true],
  ['GET', `/suites/${ids.suite}`],
  ['PATCH', `/suites/${ids.suite}`, { name: 'x' }, true],
  ['DELETE', `/suites/${ids.suite}`, undefined, true],
  ['POST', `/suites/${ids.suite}/cases`, step, true],
  ['PATCH', `/cases/${ids.case}`, step, true],
  ['DELETE', `/cases/${ids.case}`, undefined, true],
  ['POST', '/schedules', { name: 'x', environmentId: ids.env, frequency: 'daily', timeOfDay: '02:00', timezone: 'UTC' }, true],
  ['PATCH', `/schedules/${ids.schedule}`, { name: 'x' }, true],
  ['DELETE', `/schedules/${ids.schedule}`, undefined, true],
  ['POST', '/runs', { environmentId: ids.env }, true],
  ['GET', `/runs/${ids.run}`],
  ['GET', `/runs/${ids.run}/results`],
  ['GET', `/runs/${ids.run}/compare`],
  ['GET', `/runs/${ids.run}/files?path=summary.html`],
  ['POST', `/runs/${ids.run}/auth`, { otp: '123456' }, true],
  ['POST', `/runs/${ids.run}/modules`, { modules: ['/'] }, true],
  ['POST', `/runs/${ids.run}/cancel`, undefined, true],
];

test('every resource route is covered by this test', () => {
  const router = (app.getHttpAdapter().getInstance() as any).router;
  const declared = router.stack.filter((l: any) => l.route).map((l: any) => `${Object.keys(l.route.methods)[0].toUpperCase()} ${l.route.path}`);
  const patterns = routes().map(([method, path]) => [method, path.split('?')[0]] as const);
  const open = new Set(['GET /organizations', 'POST /organizations', 'POST /invitations/accept', 'POST /ci/runs', 'GET /ci/runs/:id']);
  const missing = declared.filter((route: string) => {
    const [method, path] = route.split(' ');
    const match = new RegExp(`^${path.replace(/:\w+/g, '[^/]+')}$`);
    return !open.has(route) && !patterns.some(([m, p]) => m === method && match.test(p));
  });
  assert.ok(declared.length > 40, `found ${declared.length} routes`);
  assert.deepEqual(missing, []);
});

test('someone outside the workspace gets 404 everywhere', async () => {
  for (const [method, path, body] of routes()) {
    assert.equal((await outsider(method, path, body)).status, 404, `${method} ${path}`);
  }
});

test('a viewer can read but not change anything', async () => {
  for (const [method, path, body, write] of routes()) {
    const { status } = await viewer(method, path, body);
    if (write) assert.equal(status, 403, `${method} ${path}`);
    else assert.ok(status === 200 || path.includes('/files'), `${method} ${path} -> ${status}`);
  }
});

test('tokens: missing, expired and foreign ones are refused', async () => {
  assert.equal((await raw('')('GET', '/organizations')).status, 401);
  assert.equal((await raw(await token('owner', { expires: '-1h' }))('GET', '/organizations')).status, 401);
  assert.equal((await raw(await token('owner', { issuer: 'someone-else' }))('GET', '/organizations')).status, 401);
});

test('an invitation works once, and the last owner cannot leave', async () => {
  assert.equal((await outsider('POST', '/invitations/accept', { token: ids.invite })).status, 404);
  assert.equal((await owner('DELETE', `/organizations/${ids.org}/members/owner`)).status, 400);
});

test('an environment from another workspace cannot be reached through a suite or schedule', async () => {
  const org = (await outsider('GET', '/organizations')).body[0].id;
  const mine = (await outsider('POST', `/organizations/${org}/projects`, { name: 'Mine', environment: target })).body;
  const environmentId = mine.environments[0].id;
  assert.equal((await outsider('POST', '/runs', { environmentId, suiteId: ids.suite })).status, 404);
  assert.equal((await outsider('POST', '/schedules', { name: 'x', environmentId, suiteId: ids.suite, frequency: 'daily', timeOfDay: '02:00', timezone: 'UTC' })).status, 404);
});

test('safe inspection is enforced by the server', async () => {
  assert.equal((await owner('POST', '/runs', { environmentId: ids.env, kinds: ['button'] })).status, 400);
  const production = { ...target, name: 'Live', type: 'production', safety: 'interactive' };
  assert.equal((await owner('POST', `/projects/${ids.project}/environments`, production)).status, 400);
  assert.equal((await owner('POST', `/projects/${ids.project}/environments`, { ...target, name: 'No', authorized: false })).status, 400);
});

test('saved sign-in details are encrypted and never returned', async () => {
  assert.equal((await owner('PUT', `/environments/${ids.env}/login`, { email: 'me@site.test', password: 'hunter2-secret' })).status, 204);
  const everything = JSON.stringify([
    (await owner('GET', `/projects/${ids.project}`)).body,
    (await owner('GET', `/organizations/${ids.org}/audit`)).body,
    await db.query(`SELECT * FROM environments`),
  ]);
  assert.ok(!everything.includes('hunter2-secret') && !everything.includes('me@site.test'));
  assert.equal((await owner('GET', `/projects/${ids.project}`)).body.environments[0].hasLogin, true);
});

test('CI keys: only their own workspace, only CI routes, and revocable', async () => {
  const { key } = (await owner('POST', `/organizations/${ids.org}/api-keys`, { name: 'GitHub' })).body;
  const ci = raw(key);
  const started = await ci('POST', '/ci/runs', { environmentId: ids.env, commitSha: 'abcdef1' });
  assert.equal(started.status, 201, JSON.stringify(started.body));
  assert.deepEqual([started.body.done, started.body.ok], [false, false]);
  assert.equal((await ci('GET', `/ci/runs/${started.body.id}`)).status, 200);
  assert.equal((await ci('GET', '/organizations')).status, 401);
  const foreign = (await db.query(`SELECT e.id FROM environments e JOIN projects p ON p.id = e.project_id WHERE p.organization_id <> $1`, [ids.org]))[0].id;
  assert.equal((await ci('POST', '/ci/runs', { environmentId: foreign })).status, 404);
  const [{ id }] = (await owner('GET', `/organizations/${ids.org}/api-keys`)).body;
  await owner('DELETE', `/organizations/${ids.org}/api-keys/${id}`);
  assert.equal((await ci('GET', `/ci/runs/${started.body.id}`)).status, 401);
});

test('schedules keep their local time across clock changes', async () => {
  const { SchedulesService } = await import('@/modules/schedules/services/schedules.service');
  const schedules = app.get(SchedulesService, { strict: false });
  const daily = { frequency: 'daily' as const, weekday: 1, timeOfDay: '09:00', timezone: 'America/New_York' };
  const at = async (timing: typeof daily | (Omit<typeof daily, 'frequency'> & { frequency: 'weekly' }), after: string) =>
    (await schedules.nextRun(timing, new Date(after))).toISOString();
  assert.equal(await at(daily, '2026-03-07T15:00:00Z'), '2026-03-08T13:00:00.000Z'); // clocks went forward
  assert.equal(await at(daily, '2026-10-31T14:00:00Z'), '2026-11-01T14:00:00.000Z'); // and back
  assert.equal(await at({ ...daily, frequency: 'weekly' }, '2026-06-01T13:00:00Z'), '2026-06-08T13:00:00.000Z'); // exactly due: next week
  // Inside the repeated hour the schedule must still fire only once.
  const night = { ...daily, timeOfDay: '01:30' };
  const first = await at(night, '2026-11-01T04:00:00Z');
  assert.equal(await at(night, first), '2026-11-02T06:30:00.000Z');
});
