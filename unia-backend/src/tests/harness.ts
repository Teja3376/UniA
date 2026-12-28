import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { INestApplication, INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { DataSource } from 'typeorm';

// Everything here is local: a throwaway database, a stub storage server and a stub key server.
// Set TEST_DB_PORT to a local Postgres whose `postgres` user needs no password. Each test file creates its
// own database there and drops it afterwards; nothing that already exists is touched.
const servers: Server[] = [];
const DATABASE = `unia_test_${process.pid}`;

export async function serve(handler: RequestListener): Promise<string> {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

async function admin(sql: string): Promise<void> {
  const server = await new DataSource({
    type: 'postgres', host: '127.0.0.1', port: Number(process.env.TEST_DB_PORT), username: 'postgres', database: 'postgres',
  }).initialize();
  await server.query(sql).finally(() => server.destroy());
}

export async function cleanup(): Promise<void> {
  await admin(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`);
  for (const server of servers) {
    server.closeAllConnections();
    server.close();
  }
}

export const stored = new Map<string, Buffer>();
export const storage = { down: false };
const { publicKey, privateKey } = await generateKeyPair('EdDSA');
const jwk = { ...(await exportJWK(publicKey)), kid: 'test', alg: 'EdDSA' };

export async function setupEnvironment(): Promise<void> {
  if (!process.env.TEST_DB_PORT) throw new Error('Set TEST_DB_PORT to the port of a local Postgres');
  await admin(`CREATE DATABASE ${DATABASE}`);
  const jwks = await serve((_req, res) => res.setHeader('content-type', 'application/json').end(JSON.stringify({ keys: [jwk] })));
  const s3 = await serve((req, res) => {
    if (storage.down) return void res.writeHead(500).end();
    const key = decodeURIComponent((req.url ?? '').split('?')[0]);
    if (req.method === 'PUT') {
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => {
        stored.set(key, Buffer.concat(chunks));
        res.end();
      });
    } else res.writeHead(stored.has(key) ? 200 : 404).end(req.method === 'GET' ? stored.get(key) : undefined);
  });
  Object.assign(process.env, {
    NODE_ENV: 'test', DB_HOST: '127.0.0.1', DB_PORT: process.env.TEST_DB_PORT, DB_USERNAME: 'postgres', DB_PASSWORD: '',
    DB_NAME: DATABASE, DB_SSL: 'false', AUTH_JWKS_URL: `${jwks}/jwks.json`, AUTH_ISSUER: 'unia-test', AUTH_AUDIENCE: 'unia-test',
    SECRETS_KEY: randomBytes(32).toString('base64'), ALLOW_PRIVATE_TARGETS: 'true', WORKER_CONCURRENCY: '4',
    REPORT_DIR: mkdtempSync(join(tmpdir(), 'unia-test-')), S3_BUCKET: 'test', AWS_ENDPOINT_URL_S3: s3, AWS_REGION: 'local',
    AWS_ACCESS_KEY_ID: 'test', AWS_SECRET_ACCESS_KEY: 'test',
  });
}

export async function freshDatabase(migrate = true): Promise<DataSource> {
  const { createDataSource } = await import('@/database/data-source');
  const db = await createDataSource().initialize();
  if (migrate) await db.runMigrations({ transaction: 'each' });
  return db;
}

export function token(user: string, claims: { issuer?: string; expires?: string } = {}): Promise<string> {
  return new SignJWT({ email: `${user}@example.com` })
    .setProtectedHeader({ alg: 'EdDSA', kid: 'test' })
    .setSubject(user)
    .setIssuer(claims.issuer ?? 'unia-test')
    .setAudience('unia-test')
    .setExpirationTime(claims.expires ?? '1h')
    .sign(privateKey);
}

export type Call = (method: string, path: string, body?: unknown) => Promise<{ status: number; body: any }>;

export async function startApi(): Promise<{ app: INestApplication; as: (user: string) => Promise<Call>; raw: (bearer: string) => Call }> {
  const { AppModule } = await import('@/app.module');
  const app = await NestFactory.create(AppModule, { logger: ['error'] });
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl();
  const raw = (bearer: string): Call => async (method, path, body) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${bearer}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  return { app, raw, as: async (user) => raw(await token(user)) };
}

export async function startWorker(): Promise<INestApplicationContext> {
  const { WorkerModule } = await import('@/modules/worker/worker.module');
  return NestFactory.createApplicationContext(WorkerModule, { logger: ['error'] });
}

export async function until<T>(read: () => Promise<T>, done: (value: T) => boolean, ms = 60_000): Promise<T> {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await read();
    if (done(value)) return value;
    if (Date.now() > deadline) throw new Error(`Timed out; last value: ${JSON.stringify(value)}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}
