import { mkdir } from 'node:fs/promises';
import { Injectable } from '@nestjs/common';
import type { Page } from 'playwright';
import { BrowserService } from '@/infra/browser/browser.service';
import {
  DANGEROUS_NAME,
  DOWNLOAD_EXTENSION,
  SKIPPED_PROTOCOLS,
  commonPrefix,
  isExcluded,
  moduleOf,
} from '@/modules/crawler/constants/rules';
import { AuthStepService } from '@/modules/crawler/services/auth-step.service';
import { CaseRunnerService } from '@/modules/crawler/services/case-runner.service';
import { ChecksService } from '@/modules/crawler/services/checks.service';
import {
  gotoQuiet,
  normalizeUrl,
  pathOf,
  type CrawlHooks,
  type CrawlOptions,
  type CrawlSession,
  type FoundPage,
} from '@/modules/crawler/services/session';
import type { ModuleInfo } from '@/modules/runs/entities/run.entity';

const MAX_EVIDENCE = 10;
const MAX_URL_LENGTH = 1000;

// Runs one crawl: discovery (with the sign-in pause), the module choice, then every check.
@Injectable()
export class CrawlerService {
  constructor(
    private readonly browser: BrowserService,
    private readonly auth: AuthStepService,
    private readonly checks: ChecksService,
    private readonly cases: CaseRunnerService,
  ) {}

  async crawl(options: CrawlOptions, hooks: CrawlHooks): Promise<void> {
    await mkdir(options.shotsDir, { recursive: true });
    const context = await this.browser.newContext();
    // Closing the browser context is what actually interrupts a running step.
    const stop = () => void context.close().catch(() => undefined);
    options.signal.addEventListener('abort', stop, { once: true });
    try {
      options.signal.throwIfAborted();
      const page = await context.newPage();
      const origin = new URL(options.startUrl).origin;
      const s: CrawlSession = {
        page,
        origin,
        shotsDir: options.shotsDir,
        hooks,
        signal: options.signal,
        guard: { allowSubmit: false },
        signedIn: false,
        modulePrefix: [],
        modules: new Map(),
        evidence: { console: [], requests: [] },
      };
      await this.protect(s, page);
      this.collectEvidence(s, page);

      if (options.kinds.length > 0) await this.checkSite(s, options);
      for (const testCase of options.cases) {
        await hooks.setCurrent(`test · ${testCase.name}`);
        await this.cases.run(s, testCase, options);
      }
    } finally {
      options.signal.removeEventListener('abort', stop);
      await context.close().catch(() => undefined);
    }
  }

  // Safety net: outside sign-in and written test steps, no form submit (POST) and no leaving the site.
  private async protect(s: CrawlSession, page: Page): Promise<void> {
    await page.route('**/*', (route) => {
      const request = route.request();
      if (!s.guard.allowSubmit && request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        if (request.method() !== 'GET' || normalizeUrl(request.url(), s.origin) === null) {
          return route.abort('blockedbyclient');
        }
      }
      return route.continue();
    });
    page.context().on('page', (popup) => {
      if (popup !== page) void popup.close().catch(() => undefined);
    });
    page.on('dialog', (dialog) => void dialog.dismiss().catch(() => undefined));
  }

  private collectEvidence(s: CrawlSession, page: Page): void {
    const add = (list: string[], text: string) => {
      if (list.length < MAX_EVIDENCE) list.push(text.slice(0, 300));
    };
    page.on('console', (message) => {
      if (message.type() === 'error') add(s.evidence.console, message.text());
    });
    page.on('requestfailed', (request) =>
      add(s.evidence.requests, `${request.method()} ${withoutQuery(request.url())} ${request.failure()?.errorText ?? 'failed'}`),
    );
    page.on('response', (response) => {
      if (response.status() >= 400) {
        add(s.evidence.requests, `${response.request().method()} ${withoutQuery(response.url())} ${response.status()}`);
      }
    });
  }

  private async checkSite(s: CrawlSession, options: CrawlOptions): Promise<void> {
    const found = await this.discover(s, options);
    s.modulePrefix = commonPrefix(found.map((page) => new URL(page.url).pathname));
    const pages = await s.hooks.pagesFound(
      found.map(({ url, title }) => ({ path: pathOf(url), title, module: moduleOf(new URL(url).pathname, s.modulePrefix) })),
    );
    s.modules = new Map(pages.map((page) => [page.path, page.module]));
    const chosen = new Set(await s.hooks.chooseModules(groupModules(pages)));
    const targets = pages.filter((page) => chosen.has(page.module));
    if (targets.length === 0) throw new Error('None of the chosen modules were found on the site');

    await s.hooks.pageChecked(0, targets.length);
    for (const [index, target] of targets.entries()) {
      await this.checks.checkPage(s, new URL(target.path, s.origin).href, options.kinds);
      await s.hooks.pageChecked(index + 1, targets.length);
    }
  }

  // Breadth-first over same-origin links, only collecting URLs. Signs in when asked.
  private async discover(s: CrawlSession, options: CrawlOptions): Promise<{ url: string; title: string }[]> {
    const start = normalizeUrl(options.startUrl, s.origin) ?? options.startUrl;
    const queue = [{ url: start, depth: 0 }];
    const seen = new Set([start]);
    const found = new Map<string, string>();

    while (queue.length > 0 && found.size < options.maxPages) {
      s.signal.throwIfAborted();
      const { url, depth } = queue.shift()!;
      await s.hooks.setCurrent(`discover · ${pathOf(url)}`);
      if (!(await gotoQuiet(s.page, url))) {
        found.set(url, ''); // the page check will report why it failed
        continue;
      }
      // After signing in, carry on from wherever the site sent us (often /dashboard): going back to
      // the start URL can redirect to /login again. A login form seen after sign-in is not a page to test.
      const gate = await this.auth.gate(s);
      if (gate === 'login-page') continue;

      const landed = normalizeUrl(s.page.url(), s.origin) ?? url;
      seen.add(landed);
      if (!isExcluded(new URL(landed).pathname, options.excludedPaths)) {
        found.set(landed, (await s.page.title().catch(() => '')).slice(0, 200));
      }
      if (depth >= options.maxDepth) continue;

      for (const link of await this.collectLinks(s.page, s.origin)) {
        if (seen.has(link) || link.length > MAX_URL_LENGTH || isExcluded(new URL(link).pathname, options.excludedPaths)) continue;
        seen.add(link);
        queue.push({ url: link, depth: depth + 1 });
      }
    }
    return [...found].map(([url, title]) => ({ url, title }));
  }

  private async collectLinks(page: Page, origin: string): Promise<string[]> {
    const anchors = await page
      .$$eval('a[href]', (nodes) =>
        nodes.map((a) => ({
          href: a.getAttribute('href') ?? '',
          absolute: (a as HTMLAnchorElement).href,
          text: (a.textContent ?? '').trim(),
          download: a.hasAttribute('download'),
        })),
      )
      .catch(() => []);

    const links: string[] = [];
    for (const anchor of anchors) {
      const raw = anchor.href.trim().toLowerCase();
      if (anchor.download || SKIPPED_PROTOCOLS.some((protocol) => raw.startsWith(protocol))) continue;
      // A GET link named "Log out" or "Delete" still logs out or deletes.
      if (DANGEROUS_NAME.test(anchor.text) || /log-?out|sign-?out/i.test(anchor.absolute)) continue;
      const url = normalizeUrl(anchor.absolute, origin);
      if (!url || DOWNLOAD_EXTENSION.test(new URL(url).pathname)) continue;
      links.push(url);
    }
    return links;
  }
}

export function groupModules(pages: FoundPage[]): ModuleInfo[] {
  const groups = new Map<string, string[]>();
  for (const { module, path } of pages) groups.set(module, [...(groups.get(module) ?? []), path]);
  return [...groups]
    .map(([name, paths]) => ({ name, pages: paths.length, examples: paths.slice(0, 3) }))
    .sort((a, b) => (a.name === '/' ? -1 : b.name === '/' ? 1 : a.name.localeCompare(b.name)));
}

function withoutQuery(url: string): string {
  return url.split(/[?#]/)[0];
}
