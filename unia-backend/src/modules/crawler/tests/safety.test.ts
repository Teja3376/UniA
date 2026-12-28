import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { INestApplicationContext } from '@nestjs/common';
import { cleanup, serve, setupEnvironment } from '@/tests/harness';
import { isPublicAddress } from '@/infra/network/addresses';
import { DANGEROUS_NAME, isExcluded, moduleOf } from '@/modules/crawler/constants/rules';

let context: INestApplicationContext;
let hits = 0;
let inner: string;

before(async () => {
  await setupEnvironment();
  process.env.ALLOW_PRIVATE_TARGETS = 'false';
  inner = await serve((_req, res) => {
    hits++;
    res.end('internal');
  });
  const { Module } = await import('@nestjs/common');
  const { ConfigModule } = await import('@nestjs/config');
  const { NestFactory } = await import('@nestjs/core');
  const { buildConfiguration, CONFIG_NAMESPACE } = await import('@/config/configuration');
  const { validateEnv } = await import('@/config/validation');
  const { BrowserModule } = await import('@/infra/browser/browser.module');
  const { NetworkModule } = await import('@/infra/network/network.module');
  class Probe {}
  Module({
    imports: [
      ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => ({ [CONFIG_NAMESPACE]: buildConfiguration(validateEnv(process.env)) })] }),
      BrowserModule, NetworkModule,
    ],
  })(Probe);
  context = await NestFactory.createApplicationContext(Probe, { logger: ['error'] });
});

after(async () => {
  await context?.close();
  await cleanup();
});

test('only public addresses are allowed', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1',
    '::1', '::', 'fe80::1', 'fc00::1', 'fd00:ec2::254', '::ffff:127.0.0.1', '::ffff:7f00:1', '64:ff9b::7f00:1', '2002:7f00:1::', 'nonsense']) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  for (const ip of ['1.1.1.1', '93.184.216.34', '172.32.0.1', '2606:4700::1111', '::ffff:1.1.1.1']) assert.equal(isPublicAddress(ip), true, ip);
});

test('Chromium itself cannot reach the local machine', async () => {
  const { BrowserService } = await import('@/infra/browser/browser.service');
  const browser = await context.get(BrowserService, { strict: false }).newContext();
  const page = await browser.newPage();
  const port = new URL(inner).port;
  for (const url of [inner, `http://localhost:${port}`, `http://[::1]:${port}`, `http://2130706433:${port}`]) {
    const response = await page.goto(url).catch(() => null);
    assert.ok(!response || response.status() === 403, url);
  }
  // A page resource, a fetch and a WebSocket from an otherwise harmless page.
  await page.setContent(`<img src="${inner}/pixel">`);
  await page.evaluate(async (target) => {
    await fetch(target, { mode: 'no-cors' }).catch(() => undefined);
    await new Promise((resolve) => {
      const socket = new WebSocket(target.replace('http', 'ws'));
      socket.onerror = resolve;
      socket.onopen = resolve;
    });
  }, inner);
  await browser.close();
  assert.equal(hits, 0);
});

test('a name that turns private later is refused when connecting', async () => {
  const { TargetPolicy } = await import('@/infra/network/target-policy.service');
  const { EgressProxy } = await import('@/infra/network/egress-proxy.service');
  const { BrowserService } = await import('@/infra/browser/browser.service');
  const policy = context.get(TargetPolicy, { strict: false });
  assert.ok(context.get(EgressProxy, { strict: false }));
  const site = await serve((req, res) => {
    if (req.url === '/redirect') res.writeHead(302, { location: `${inner}/secret` }).end();
    else res.end('<title>public</title>');
  });
  // Pretend site.test is public (dial our stub), while every other name follows the real rules.
  const real = policy.resolve.bind(policy);
  let rebound = false;
  policy.resolve = async (host) => (host === 'site.test' && !rebound ? '127.0.0.1' : real(host === 'site.test' ? '127.0.0.1' : host));
  const browser = await context.get(BrowserService, { strict: false }).newContext();
  const page = await browser.newPage();
  const base = `http://site.test:${new URL(site).port}`;
  await page.goto(base);
  assert.equal(await page.title(), 'public');
  const redirected = await page.goto(`${base}/redirect`).catch(() => null);
  assert.ok(!redirected || redirected.status() === 403);
  rebound = true;
  assert.equal((await page.goto(`${base}/again`).catch(() => null))?.status() ?? 403, 403);
  await browser.close();
  policy.resolve = real;
  assert.equal(hits, 0);
});

test('crawler rules', () => {
  assert.equal(moduleOf('/100%'), '100%');
  assert.equal(isExcluded('/admin/users', ['/admin']), true);
  assert.equal(isExcluded('/administrators', ['/admin/']), false);
  for (const name of ['Delete', 'Archive', 'Place order', 'Send', 'Log out']) assert.match(name, DANGEROUS_NAME);
  for (const name of ['Next', 'Open menu', 'Sender details']) assert.doesNotMatch(name, DANGEROUS_NAME);
});
