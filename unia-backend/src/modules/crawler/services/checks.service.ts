import { Injectable } from '@nestjs/common';
import axe from 'axe-core';
import type { Locator, Page, Response } from 'playwright';
import {
  CHECKED_INPUT_TYPES,
  DANGEROUS_NAME,
  ERROR_NODE_SELECTOR,
  MAP_SELECTOR,
  MAX_BUTTONS_PER_PAGE,
  MAX_FIELDS_PER_PAGE,
  PRIMARY_BUTTON_SELECTOR,
  fieldCases,
  type FieldCase,
  type FieldInfo,
} from '@/modules/crawler/constants/rules';
import { AuthStepService } from '@/modules/crawler/services/auth-step.service';
import {
  firstLine,
  gotoQuiet,
  pathOf,
  record,
  settle,
  type CrawlSession,
} from '@/modules/crawler/services/session';
import type { CheckKind } from '@/modules/runs/constants/check-kind';
import { LAYOUT_WIDTHS, type Viewport } from '@/modules/runs/constants/viewport';

interface ApiCall {
  name: string;
  status: number;
}

type FieldSnapshot = FieldInfo & { label: string; disabled: boolean; value: string };

// The automatic checks on one page. Forms are never submitted: fields are filled and blurred only, and the
// navigation guard in CrawlerService aborts POST navigations. A page's own scripts can still react to typing
// and clicking, which is why fields and buttons need an environment that allows interaction.
@Injectable()
export class ChecksService {
  constructor(private readonly auth: AuthStepService) {}

  async checkPage(s: CrawlSession, url: string, kinds: readonly CheckKind[]): Promise<void> {
    const { page, hooks } = s;
    const path = pathOf(url);
    const errors: string[] = [];
    const calls = new Map<string, ApiCall>();
    const onError = (error: Error) => errors.push(firstLine(error));
    const onResponse = (response: Response) => {
      const request = response.request();
      if (!['fetch', 'xhr'].includes(request.resourceType())) return;
      const target = new URL(response.url());
      const where = target.origin === s.origin ? target.pathname : `${target.host}${target.pathname}`;
      const name = `${request.method()} ${where}`;
      calls.set(`${name} ${response.status()}`, { name, status: response.status() });
    };

    s.evidence.console.length = 0;
    s.evidence.requests.length = 0;
    page.on('pageerror', onError);
    page.on('response', onResponse);
    try {
      await hooks.setCurrent(`page · ${path}`);
      let loaded = await this.load(page, url);
      const gate = await this.auth.gate(s);
      if (gate === 'login-page') {
        await record(s, { url: path, kind: 'page', name: 'load', status: 'skip', expected: 'page opens while signed in', actual: `sends you to the sign-in page ${pathOf(page.url())}` }, false);
        return;
      }
      if (gate === 'signed-in') {
        calls.clear();
        errors.length = 0;
        loaded = await this.load(page, url);
      }

      const content = await page
        .evaluate(() => ({
          title: document.title.trim(),
          text: (document.body?.innerText ?? '').trim().length,
        }))
        .catch(() => ({ title: '', text: 0 }));
      const problems: string[] = [];
      if (loaded.error) problems.push(`load failed: ${loaded.error}`);
      else if (loaded.status >= 400) problems.push(`HTTP ${loaded.status}`);
      if (!content.title && content.text === 0) problems.push('no title or body text');
      if (errors.length > 0) problems.push(`uncaught error: ${errors[0]}`);
      await record(s, {
        url: path,
        kind: 'page',
        name: 'load',
        status: problems.length > 0 ? 'fail' : 'pass',
        expected: 'loads with a title or text, no uncaught error',
        actual: problems.join('; ') || `HTTP ${loaded.status}, "${content.title || 'body text'}"`,
      });
      if (loaded.error) return;

      // Before fields and buttons, which change the page.
      if (kinds.includes('a11y')) {
        await hooks.setCurrent(`accessibility · ${path}`);
        await this.checkAccessibility(s, path);
      }
      if (kinds.includes('field')) {
        await hooks.setCurrent(`field · ${path}`);
        await this.checkFields(s, path);
      }
      if (kinds.includes('button')) {
        await hooks.setCurrent(`button · ${path}`);
        await this.checkButtons(s, url, path, errors);
      }

      for (const call of kinds.includes('api') ? calls.values() : []) {
        const ok = call.status >= 200 && call.status < 400;
        await record(s, { url: path, kind: 'api', name: call.name, status: ok ? 'pass' : 'fail', expected: '200-399', actual: String(call.status) }, !ok);
      }
    } finally {
      page.off('pageerror', onError);
      page.off('response', onResponse);
    }

    if (kinds.includes('layout')) await this.checkLayout(s, url, path);
  }

  private async load(page: Page, url: string): Promise<{ status: number; error: string | null }> {
    try {
      const response = await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
      await settle(page);
      return { status: response?.status() ?? 0, error: null };
    } catch (error) {
      return { status: 0, error: firstLine(error) };
    }
  }

  // --- Accessibility --------------------------------------------------------

  // Automated WCAG 2.2 A/AA rules only: a pass does not mean the page conforms.
  private async checkAccessibility(s: CrawlSession, path: string): Promise<void> {
    const expected = 'no automated WCAG A/AA violations';
    let violations: { id: string; impact: string; help: string; count: number; target: string }[];
    try {
      await s.page.evaluate(axe.source);
      violations = await s.page.evaluate(async () => {
        const { axe: engine } = window as unknown as { axe: typeof axe };
        const found = await engine.run(document, {
          resultTypes: ['violations'],
          runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        });
        return found.violations.map((v) => ({
          id: v.id, impact: v.impact ?? 'unknown', help: v.help, count: v.nodes.length, target: String(v.nodes[0]?.target ?? ''),
        }));
      });
    } catch (error) {
      await record(s, { url: path, kind: 'a11y', name: 'accessibility rules', status: 'skip', expected, actual: `could not run: ${firstLine(error)}` });
      return;
    }
    if (violations.length === 0) {
      await record(s, { url: path, kind: 'a11y', name: 'accessibility rules', status: 'pass', expected, actual: 'none found' });
    }
    for (const v of violations) {
      await record(s, {
        url: path, kind: 'a11y', name: v.id, status: 'fail', expected,
        actual: `${v.help} (${v.impact}, ${v.count} element${v.count === 1 ? '' : 's'}, first: ${v.target})`,
      });
    }
  }

  // --- Buttons --------------------------------------------------------------

  private async checkButtons(s: CrawlSession, url: string, path: string, errors: string[]): Promise<void> {
    const { page } = s;
    const buttons = page.locator('button:visible, [role="button"]:visible');
    const total = Math.min(await buttons.count().catch(() => 0), 40);
    let clicked = 0;

    for (let i = 0; i < total && clicked < MAX_BUTTONS_PER_PAGE; i++) {
      const button = buttons.nth(i);
      // Read the name right before clicking, so a DOM change can't swap in a dangerous control.
      const info = await button
        .evaluate((el) => {
          const node = el as HTMLButtonElement;
          const name = (el.getAttribute('aria-label') || (el as HTMLElement).innerText || el.getAttribute('title') || node.value || '')
            .trim()
            .replace(/\s+/g, ' ')
            .slice(0, 80);
          return {
            name,
            disabled: node.disabled === true || el.getAttribute('aria-disabled') === 'true',
            submitsForm: el.tagName === 'BUTTON' && !!node.form && node.type === 'submit',
          };
        }, undefined, { timeout: 2000 })
        .catch(() => null);
      if (!info) continue;

      const name = info.name || `unnamed button ${i + 1}`;
      const skip = info.disabled
        ? 'disabled'
        : DANGEROUS_NAME.test(info.name)
          ? 'blocked name (destructive or payment)'
          : info.submitsForm
            ? 'submits a form'
            : null;
      if (skip) {
        await record(s, { url: path, kind: 'button', name, status: 'skip', expected: 'click', actual: skip });
        continue;
      }

      clicked++;
      const errorsBefore = errors.length;
      try {
        await button.click({ timeout: 3000 });
        await page.waitForTimeout(400);
      } catch (error) {
        await record(s, { url: path, kind: 'button', name, status: 'fail', expected: 'clickable', actual: `click failed: ${firstLine(error)}` });
        await gotoQuiet(page, url);
        continue;
      }
      const newError = errors[errorsBefore];
      const moved = pathOf(page.url()) !== path;
      await record(s, {
        url: path,
        kind: 'button',
        name,
        status: newError ? 'fail' : 'pass',
        expected: 'click works, no uncaught error',
        actual: newError ? `uncaught error: ${newError}` : moved ? `opened ${pathOf(page.url())}` : 'ok',
      });
      await page.keyboard.press('Escape').catch(() => undefined);
      if (moved) await gotoQuiet(page, url);
    }
  }

  // --- Fields ---------------------------------------------------------------

  private async checkFields(s: CrawlSession, path: string): Promise<void> {
    const controls = s.page.locator('input:visible, textarea:visible, select:visible');
    const total = Math.min(await controls.count().catch(() => 0), 60);
    let checked = 0;

    for (let i = 0; i < total && checked < MAX_FIELDS_PER_PAGE; i++) {
      const control = controls.nth(i);
      const info = await this.readField(control);
      if (!info || info.disabled) continue;
      if (info.tag === 'input' && !CHECKED_INPUT_TYPES.includes(info.type)) continue;
      checked++;

      const kindLabel = info.tag === 'input' ? info.type : info.tag;
      const cases = fieldCases(info);
      if (cases.length === 0) {
        await record(s, { url: path, kind: 'field', name: `${info.label} (${kindLabel})`, status: 'skip', expected: 'n/a', actual: 'no rule applies (optional field)' });
        continue;
      }

      const baseline = await this.readSignal(control);
      for (const fieldCase of cases) {
        const actual = await this.tryCase(control, info, fieldCase, baseline?.errors ?? 0);
        const pass =
          fieldCase.expect === 'invalid' ? actual === 'invalid' || actual === 'rejected' : actual === 'valid';
        await record(s, {
          url: path,
          kind: 'field',
          name: `${info.label} (${kindLabel}) ${this.describe(fieldCase.value)}`,
          status: pass ? 'pass' : 'fail',
          expected: fieldCase.expect,
          actual: actual === 'valid' && fieldCase.expect === 'invalid' ? 'accepted' : actual,
        });
      }
      await this.restore(control, info);
    }
  }

  private describe(value: string | boolean): string {
    if (value === true) return 'checked';
    if (value === false) return 'unchecked';
    return value === '' ? 'empty' : `"${value}"`;
  }

  private async readField(control: Locator): Promise<FieldSnapshot | null> {
    return control
      .evaluate((el) => {
        const node = el as HTMLInputElement & HTMLSelectElement;
        const tag = el.tagName.toLowerCase() as 'input' | 'textarea' | 'select';
        // Label text without the text of controls inside it (a select's options).
        const label = node.labels?.[0]?.cloneNode(true) as HTMLElement | undefined;
        label?.querySelectorAll('input, select, textarea').forEach((inner) => inner.remove());
        const labelText =
          el.getAttribute('aria-label') ||
          label?.textContent?.trim() ||
          el.getAttribute('placeholder') ||
          el.getAttribute('name') ||
          el.id ||
          tag;
        const options = tag === 'select' ? [...node.options] : [];
        return {
          tag,
          type: tag === 'input' ? (node.type || 'text').toLowerCase() : tag,
          required: node.required === true || el.getAttribute('aria-required') === 'true',
          minLength: tag === 'select' ? -1 : node.minLength,
          maxLength: tag === 'select' ? -1 : node.maxLength,
          inputMode: el.getAttribute('inputmode') ?? '',
          checked: node.checked === true,
          firstRealOption: options.find((o) => o.value !== '' && !o.disabled)?.value ?? null,
          hasPlaceholderOption: options.some((o) => o.value === ''),
          label: labelText.trim().replace(/\s+/g, ' ').slice(0, 60),
          disabled: node.disabled === true || node.readOnly === true,
          value: node.value ?? '',
        };
      }, undefined, { timeout: 2000 })
      .catch(() => null);
  }

  // Invalid = validity.valid false, aria-invalid, or a new visible error node near the control.
  private async readSignal(control: Locator): Promise<{ invalid: boolean; errors: number; value: string } | null> {
    return control
      .evaluate((el, selector) => {
        const node = el as HTMLInputElement;
        const container = node.closest('form') ?? node.parentElement?.parentElement?.parentElement ?? document.body;
        const errors = [...container.querySelectorAll(selector)].filter((candidate) => {
          if (candidate === node || candidate.contains(node)) return false;
          const rect = candidate.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && (candidate.textContent ?? '').trim().length > 0;
        }).length;
        return {
          invalid: (node.validity ? !node.validity.valid : false) || el.getAttribute('aria-invalid') === 'true',
          errors,
          value: node.value ?? '',
        };
      }, ERROR_NODE_SELECTOR, { timeout: 2000 })
      .catch(() => null);
  }

  private async tryCase(
    control: Locator,
    info: FieldInfo,
    fieldCase: FieldCase,
    baselineErrors: number,
  ): Promise<'invalid' | 'valid' | 'rejected'> {
    try {
      if (info.tag === 'select') {
        await control.selectOption(String(fieldCase.value), { timeout: 2000 });
      } else if (typeof fieldCase.value === 'boolean') {
        if (fieldCase.value || info.checked) await control.setChecked(fieldCase.value, { timeout: 2000 });
      } else {
        await control.fill(fieldCase.value, { timeout: 2000 });
      }
      await control.blur({ timeout: 2000 });
      await control.page().waitForTimeout(150);
    } catch {
      // The browser would not take the value (letters in a number field): it rejected it.
      return 'rejected';
    }
    const signal = await this.readSignal(control);
    if (!signal) return 'rejected';
    if (signal.invalid || signal.errors > baselineErrors) return 'invalid';
    // A field that strips or changes a bad value also rejected it.
    if (fieldCase.expect === 'invalid' && typeof fieldCase.value === 'string' && info.tag !== 'select' && signal.value !== fieldCase.value) {
      return 'rejected';
    }
    return 'valid';
  }

  private async restore(control: Locator, info: FieldSnapshot): Promise<void> {
    try {
      if (info.tag === 'select') await control.selectOption(info.value, { timeout: 2000 });
      else if (info.type === 'checkbox' || info.type === 'radio') {
        if (!info.checked) await control.setChecked(false, { timeout: 2000 });
      } else await control.fill(info.value, { timeout: 2000 });
      await control.blur({ timeout: 2000 });
    } catch {
      // Leaving a test value in an unsent form is harmless.
    }
  }

  // --- Layout ---------------------------------------------------------------

  private async checkLayout(s: CrawlSession, url: string, path: string): Promise<void> {
    const { page, hooks } = s;
    try {
      for (const width of LAYOUT_WIDTHS) {
        await hooks.setCurrent(`layout · ${path} @ ${width}`);
        const viewport = String(width) as Viewport;
        await page.setViewportSize({ width, height: 900 });
        if (!(await gotoQuiet(page, url))) {
          await record(s, { url: path, kind: 'layout', name: 'fits the screen', viewport, status: 'fail', expected: 'page loads', actual: 'page did not load' });
          continue;
        }
        const m = await page
          .evaluate(
            ({ mapSelector, primarySelector }) => {
              const hidden = [...document.querySelectorAll<HTMLElement>(mapSelector)].map((el) => {
                const previous = el.style.display;
                el.style.display = 'none';
                return { el, previous };
              });
              const innerWidth = window.innerWidth;
              const scrollWidth = document.documentElement.scrollWidth;
              const primary = [...document.querySelectorAll<HTMLElement>(primarySelector)].find((el) => {
                const rect = el.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
              });
              let primaryOff: string | null = null;
              if (primary) {
                const rect = primary.getBoundingClientRect();
                if (rect.left < 0 || rect.right > innerWidth) {
                  primaryOff = (primary.innerText || primary.getAttribute('aria-label') || 'primary button').trim().slice(0, 40);
                }
              }
              for (const { el, previous } of hidden) el.style.display = previous;
              return { innerWidth, scrollWidth, primaryOff };
            },
            { mapSelector: MAP_SELECTOR, primarySelector: PRIMARY_BUTTON_SELECTOR },
          )
          .catch(() => null);
        if (!m) continue;
        const problems: string[] = [];
        if (m.scrollWidth > m.innerWidth + 1) problems.push(`sideways scroll: scrollWidth ${m.scrollWidth} > ${m.innerWidth}`);
        if (m.primaryOff) problems.push(`primary button "${m.primaryOff}" off-screen`);
        await record(s, {
          url: path,
          kind: 'layout',
          name: 'fits the screen',
          viewport,
          status: problems.length > 0 ? 'fail' : 'pass',
          expected: 'no sideways scroll, primary button on screen',
          actual: problems.join('; ') || 'ok',
        });
      }
    } finally {
      await page.setViewportSize({ width: 1440, height: 900 }).catch(() => undefined);
    }
  }
}
