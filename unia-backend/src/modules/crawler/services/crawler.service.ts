import { mkdir } from 'node:fs/promises';
import { Injectable } from '@nestjs/common';
import type { Page } from 'playwright';
import { BrowserService } from '@/infra/browser/browser.service';
import {
  DANGEROUS_NAME,
  DOWNLOAD_EXTENSION,
  SKIPPED_PROTOCOLS,
  commonPrefix,
  moduleOf,
} from '@/modules/crawler/constants/rules';
import { AuthStepService } from '@/modules/crawler/services/auth-step.service';
import { ChecksService } from '@/modules/crawler/services/checks.service';
import {
  gotoQuiet,
  normalizeUrl,
  pathOf,
  type CrawlHooks,
  type CrawlOptions,
  type CrawlSession,
  type ModuleInfo,
} from '@/modules/crawler/services/session';

// Runs one crawl: discovery (with the sign-in pause), the module choice, then every check.
@Injectable()
export class CrawlerService {
  constructor(
    private readonly browser: BrowserService,
    private readonly auth: AuthStepService,
    private readonly checks: ChecksService,
  ) {}

  async crawl(options: CrawlOptions, hooks: CrawlHooks): Promise<void> {
    await mkdir(options.shotsDir, { recursive: true });
    const context = await this.browser.newContext();
    try {
      const page = await context.newPage();
      const origin = new URL(options.startUrl).origin;
      const session: CrawlSession = {
        page,
        origin,
        shotsDir: options.shotsDir,
        hooks,
        guard: { authInProgress: false },
        signedIn: false,
        modulePrefix: [],
      };

      // Safety net: outside the sign-in step, no form submit (POST) and no leaving the site.
      await page.route('**/*', (route) => {
        const request = route.request();
        if (!session.guard.authInProgress && request.isNavigationRequest() && request.frame() === page.mainFrame()) {
          if (request.method() !== 'GET' || normalizeUrl(request.url(), origin) === null) {
            return route.abort('blockedbyclient');
          }
        }
        return route.continue();
      });
      context.on('page', (popup) => {
        if (popup !== page) void popup.close().catch(() => undefined);
      });
      page.on('dialog', (dialog) => void dialog.dismiss().catch(() => undefined));

      const pages = await this.discover(session, options);
      session.modulePrefix = commonPrefix(pages.map((url) => new URL(url).pathname));
      const chosen = new Set(await hooks.waitForModules(groupModules(pages, session.modulePrefix)));
      const targets = pages.filter((url) => chosen.has(moduleOf(new URL(url).pathname, session.modulePrefix)));

      for (const [index, url] of targets.entries()) {
        await this.checks.checkPage(session, url);
        await hooks.pageChecked(index + 1, targets.length);
      }
    } finally {
      await context.close().catch(() => undefined);
    }
  }

  // Breadth-first over same-origin links, only collecting URLs. Signs in when asked.
  private async discover(s: CrawlSession, options: CrawlOptions): Promise<string[]> {
    const start = normalizeUrl(options.startUrl, s.origin) ?? options.startUrl;
    const queue = [{ url: start, depth: 0 }];
    const seen = new Set([start]);
    const found: string[] = [];

    while (queue.length > 0 && found.length < options.maxPages) {
      const { url, depth } = queue.shift()!;
      s.hooks.setCurrent(`discover · ${pathOf(url)}`);
      if (!(await gotoQuiet(s.page, url))) {
        found.push(url); // the page check will report why it failed
        continue;
      }
      // After signing in, carry on from wherever the site sent us (often /dashboard): going back to
      // the start URL can redirect to /login again. A login form seen after sign-in is not a page to test.
      const gate = await this.auth.gate(s);
      if (gate === 'login-page') continue;

      const landed = normalizeUrl(s.page.url(), s.origin) ?? url;
      seen.add(landed);
      if (!found.includes(landed)) found.push(landed);
      if (depth >= options.maxDepth) continue;

      for (const link of await this.collectLinks(s.page, s.origin)) {
        if (seen.has(link)) continue;
        seen.add(link);
        queue.push({ url: link, depth: depth + 1 });
      }
    }
    return found;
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

export function groupModules(pages: string[], prefix: string[] = []): ModuleInfo[] {
  const groups = new Map<string, string[]>();
  for (const url of pages) {
    const name = moduleOf(new URL(url).pathname, prefix);
    groups.set(name, [...(groups.get(name) ?? []), pathOf(url)]);
  }
  return [...groups]
    .map(([name, paths]) => ({ name, pages: paths.length, examples: paths.slice(0, 3) }))
    .sort((a, b) => (a.name === '/' ? -1 : b.name === '/' ? 1 : a.name.localeCompare(b.name)));
}
