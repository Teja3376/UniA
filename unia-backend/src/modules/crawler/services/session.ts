import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { Page } from 'playwright';
import { moduleOf } from '@/modules/crawler/constants/rules';
import type { CheckKind } from '@/modules/runs/constants/check-kind';
import type { CheckStatus } from '@/modules/runs/constants/check-status';
import type { Viewport } from '@/modules/runs/constants/viewport';
import type { TestCase } from '@/modules/projects/entities/test-case.entity';
import type { CheckResultRecord, Classification, Evidence } from '@/modules/runs/dto/check-result.dto';
import type { ModuleInfo } from '@/modules/runs/entities/run.entity';

export interface Credentials {
  email: string;
  password: string;
}

export interface FoundPage {
  path: string;
  title: string;
  module: string;
}

// What the crawler needs from whoever owns the run (RunWorker).
export interface CrawlHooks {
  setCurrent(text: string): Promise<void>;
  record(check: CheckResultRecord): Promise<void>;
  waitForCredentials(pagePath: string): Promise<Credentials>;
  waitForOtp(pagePath: string): Promise<string>;
  // Saves the map and returns the pages to offer, with any module a person chose for them.
  pagesFound(pages: FoundPage[]): Promise<FoundPage[]>;
  chooseModules(modules: ModuleInfo[]): Promise<string[]>;
  pageChecked(done: number, total: number): Promise<void>;
}

export interface CrawlOptions {
  startUrl: string;
  maxPages: number;
  maxDepth: number;
  shotsDir: string;
  // Empty: only the test cases run.
  kinds: CheckKind[];
  // False: nothing is typed or clicked, except signing in.
  interactive: boolean;
  excludedPaths: string[];
  cases: TestCase[];
  // Aborted when the run is cancelled or this worker lost it.
  signal: AbortSignal;
}

// Shared by every step of one run: the single page (and its session) plus the hooks.
export interface CrawlSession {
  page: Page;
  origin: string;
  shotsDir: string;
  hooks: CrawlHooks;
  signal: AbortSignal;
  // While true the navigation guard lets a form submit through (sign-in, or a test step a person wrote).
  guard: { allowSubmit: boolean };
  // Set after the first successful sign-in; a login form seen after that is skipped, not re-asked.
  signedIn: boolean;
  // Shared path prefix used to name modules (see commonPrefix), set after discovery.
  modulePrefix: string[];
  // Path -> module, for every page in the map.
  modules: Map<string, string>;
  // Console errors and failed requests since the current page was opened.
  evidence: Evidence;
}

export class AuthFailedError extends Error {}

export interface CheckInput {
  url: string;
  kind: CheckKind;
  name: string;
  viewport?: Viewport;
  status: CheckStatus;
  expected: string;
  actual: string;
  classification?: Classification;
}

// Records one check; failures get a screenshot unless the caller says no (auth rows).
export async function record(s: CrawlSession, input: CheckInput, screenshot = true): Promise<void> {
  s.signal.throwIfAborted();
  const id = randomUUID();
  const failed = input.status === 'fail';
  let shot: string | undefined;
  if (screenshot && input.status === 'fail') {
    const file = `${id}.png`;
    shot = await s.page
      .screenshot({ path: join(s.shotsDir, file), timeout: 5000 })
      .then(() => `shots/${file}`)
      .catch(() => undefined);
  }
  await s.hooks.record({
    id,
    module: s.modules.get(input.url) ?? moduleOf(new URL(input.url, s.origin).pathname, s.modulePrefix),
    url: input.url,
    kind: input.kind,
    name: input.name.slice(0, 200),
    viewport: input.viewport ?? 'n/a',
    status: input.status,
    expected: input.expected,
    actual: input.actual.slice(0, 500),
    screenshot: shot,
    classification: failed ? (input.classification ?? classify(input)) : undefined,
    evidence: failed && s.evidence.console.length + s.evidence.requests.length > 0 ? structuredClone(s.evidence) : undefined,
  });
}

// Fixed rules, not a guess at the root cause: they only separate "the site answered wrongly" from
// "UniA could not get a proper answer".
export function classify({ kind, actual }: Pick<CheckInput, 'kind' | 'actual'>): Classification {
  if (kind === 'auth' || /\b(HTTP )?(401|403)\b/.test(actual)) return 'authentication';
  if (/timeout|timed out/i.test(actual)) return 'timeout';
  if (/net::|ERR_|did not load/i.test(actual)) return 'network';
  if (kind === 'button' && /click failed/.test(actual)) return 'inconclusive';
  return 'application';
}

export function pathOf(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname + parsed.search;
  } catch {
    return url;
  }
}

// Same-origin http(s) URL without the hash, or null.
export function normalizeUrl(href: string, origin: string): string | null {
  try {
    const url = new URL(href, origin);
    if (url.origin !== origin) return null;
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}

export function firstLine(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split('\n')[0].slice(0, 200);
}

// Waits for load, then briefly for the network to go quiet (SPAs keep fetching).
export async function settle(page: Page, afterAction = false): Promise<void> {
  if (afterAction) await page.waitForTimeout(800);
  await page.waitForLoadState('load', { timeout: 15_000 }).catch(() => undefined);
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
}

export async function gotoQuiet(page: Page, url: string): Promise<boolean> {
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
    await settle(page);
    return true;
  } catch {
    return false;
  }
}
