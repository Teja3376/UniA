import { Injectable } from '@nestjs/common';
import type { Locator, Page } from 'playwright';
import { DANGEROUS_NAME } from '@/modules/crawler/constants/rules';
import { AuthStepService } from '@/modules/crawler/services/auth-step.service';
import { firstLine, pathOf, record, settle, type CrawlOptions, type CrawlSession } from '@/modules/crawler/services/session';
import { INTERACTIVE_STEPS, type TestStep } from '@/modules/projects/constants/project.constants';
import type { TestCase } from '@/modules/projects/entities/test-case.entity';

const STEP_TIMEOUT = 10_000;

class BlockedStepError extends Error {}

// Runs one saved test case and records one result for it.
@Injectable()
export class CaseRunnerService {
  constructor(private readonly auth: AuthStepService) {}

  async run(s: CrawlSession, testCase: TestCase, options: CrawlOptions): Promise<void> {
    const base = { kind: 'test' as const, name: testCase.name };
    const startPath = pathOf(options.startUrl);
    if (!options.interactive && testCase.steps.some((step) => INTERACTIVE_STEPS.includes(step.action))) {
      await record(s, { ...base, url: startPath, status: 'skip', expected: 'every step passes', actual: 'clicks or types, and this environment uses safe inspection' });
      return;
    }

    s.evidence.console.length = 0;
    s.evidence.requests.length = 0;
    let current = 'open the start page';
    try {
      await this.open(s, options.startUrl);
      for (const [index, step] of testCase.steps.entries()) {
        s.signal.throwIfAborted();
        current = `step ${index + 1}: ${describe(step)}`;
        await this.perform(s, step);
      }
      await record(s, { ...base, url: pathOf(s.page.url()), status: 'pass', expected: 'every step passes', actual: `${testCase.steps.length} steps passed` });
    } catch (error) {
      s.signal.throwIfAborted();
      const blocked = error instanceof BlockedStepError;
      await record(s, {
        ...base,
        url: pathOf(s.page.url()),
        status: blocked ? 'skip' : 'fail',
        expected: current,
        actual: firstLine(error),
        // The site may be wrong or the step may be out of date; UniA cannot tell which.
        classification: 'test',
      });
    }
  }

  private async open(s: CrawlSession, url: string): Promise<void> {
    await s.page.goto(url, { waitUntil: 'load', timeout: 30_000 });
    await settle(s.page);
    if ((await this.auth.gate(s)) === 'signed-in') {
      await s.page.goto(url, { waitUntil: 'load', timeout: 30_000 });
      await settle(s.page);
    }
  }

  private async perform(s: CrawlSession, step: TestStep): Promise<void> {
    const { page } = s;
    const target = step.target ?? '';
    const value = step.value ?? '';
    switch (step.action) {
      case 'goto': {
        const url = new URL(value, s.origin);
        if (url.origin !== s.origin) throw new BlockedStepError('leaves the tested site');
        return this.open(s, url.href);
      }
      case 'click': {
        const control = await this.visible(
          page.getByRole('button', { name: target }).or(page.getByRole('link', { name: target })).or(page.getByRole('tab', { name: target })),
          `"${target}" to click`,
        );
        const name = `${target} ${await control.innerText().catch(() => '')}`;
        if (DANGEROUS_NAME.test(name)) throw new BlockedStepError('blocked name (destructive, payment or sending)');
        s.guard.allowSubmit = true;
        try {
          await control.click({ timeout: STEP_TIMEOUT });
          await settle(page, true);
        } finally {
          s.guard.allowSubmit = false;
        }
        return;
      }
      case 'fill': {
        const field = await this.visible(page.getByLabel(target).or(page.getByPlaceholder(target)), `a field called "${target}"`);
        await field.fill(value, { timeout: STEP_TIMEOUT });
        return field.blur();
      }
      case 'expect_text':
        await this.visible(page.getByText(value), `the text "${value}"`);
        return;
      case 'expect_visible':
        await this.visible(page.getByRole('button', { name: target }).or(page.getByLabel(target)).or(page.getByText(target)), `"${target}"`);
        return;
      case 'expect_url':
        await this.waitForUrl(page, value);
    }
  }

  private async visible(locator: Locator, what: string): Promise<Locator> {
    const first = locator.filter({ visible: true }).first();
    await first.waitFor({ state: 'visible', timeout: STEP_TIMEOUT }).catch(() => {
      throw new Error(`could not find ${what}`);
    });
    return first;
  }

  private async waitForUrl(page: Page, value: string): Promise<void> {
    await page.waitForURL((url) => (url.pathname + url.search).includes(value), { timeout: STEP_TIMEOUT }).catch(() => {
      throw new Error(`the address is ${pathOf(page.url())}`);
    });
  }
}

// Typed values are left out: they may be private.
function describe(step: TestStep): string {
  switch (step.action) {
    case 'goto': return `open ${step.value}`;
    case 'click': return `click "${step.target}"`;
    case 'fill': return `fill "${step.target}"`;
    case 'expect_text': return `see the text "${step.value}"`;
    case 'expect_visible': return `see "${step.target}"`;
    case 'expect_url': return `address contains ${step.value}`;
  }
}
