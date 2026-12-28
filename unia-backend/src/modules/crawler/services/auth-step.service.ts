import { Injectable } from '@nestjs/common';
import type { Locator, Page } from 'playwright';
import {
  DANGEROUS_NAME,
  LOGIN_BUTTON_NAME,
  OTP_FIELD_HINT,
  OTP_PAGE_TEXT,
  VERIFY_BUTTON_NAME,
} from '@/modules/crawler/constants/rules';
import {
  AuthFailedError,
  pathOf,
  record,
  settle,
  type CrawlSession,
} from '@/modules/crawler/services/session';

const PASSWORD = 'input[type="password"]:visible';
const OTP_BOXES = 'input[maxlength="1"]:visible';
const LOGIN_ID_FIELD = [
  'input[type="email"]',
  'input[autocomplete="username"]',
  'input[autocomplete="email"]',
  'input[name*="email" i]',
  'input[id*="email" i]',
  'input[name*="user" i]',
  'input[id*="user" i]',
  'input[name*="login" i]',
  'input[type="text"]',
  'input:not([type])',
]
  .map((selector) => `${selector}:visible`)
  .join(', ');

// The login and OTP pause. The only place UniA submits a form.
// Credentials live only in this call's locals; nothing here logs or records them.
@Injectable()
export class AuthStepService {
  // 'clear': no login form. 'signed-in': it just signed in (the page is now wherever the site sent us).
  // 'login-page': a login form after we are already signed in, e.g. a route that always redirects
  // to /login. That page is skipped instead of asking the operator again.
  async gate(s: CrawlSession): Promise<'clear' | 'signed-in' | 'login-page'> {
    const { page, hooks } = s;
    if (!(await this.hasPasswordField(page))) return 'clear';
    if (s.signedIn) return 'login-page';

    const loginPath = pathOf(page.url());
    let usedOtp = false;
    s.guard.allowSubmit = true;
    try {
      const { email, password } = await hooks.waitForCredentials(loginPath);
      await hooks.setCurrent(`auth · signing in on ${loginPath}`);
      await this.fillLogin(page, email, password);
      await settle(page, true);

      if (await this.isOtpScreen(page)) {
        usedOtp = true;
        const otp = await hooks.waitForOtp(pathOf(page.url()));
        await hooks.setCurrent('auth · verifying code');
        await this.fillOtp(page, otp);
        await settle(page, true);
      }
    } finally {
      s.guard.allowSubmit = false;
    }

    const expected = 'sign-in and code screens gone';
    if ((await this.hasPasswordField(page)) || (await this.isOtpScreen(page))) {
      const actual = (await this.hasPasswordField(page))
        ? 'still on the sign-in screen'
        : 'still on the code screen';
      await record(s, { url: loginPath, kind: 'auth', name: usedOtp ? 'sign in + code' : 'sign in', status: 'fail', expected, actual }, false);
      throw new AuthFailedError(`Sign-in did not complete on ${loginPath}`);
    }
    await record(s, { url: loginPath, kind: 'auth', name: usedOtp ? 'sign in + code' : 'sign in', status: 'pass', expected, actual: `signed in, now on ${pathOf(page.url())}` }, false);
    s.signedIn = true;
    return 'signed-in';
  }

  async hasPasswordField(page: Page): Promise<boolean> {
    return page
      .locator(PASSWORD)
      .count()
      .then((count) => count > 0)
      .catch(() => false);
  }

  // A code screen: several 1-char boxes, one numeric field with maxlength 4-8,
  // or OTP/code/verification text next to a field that looks like a code field.
  async isOtpScreen(page: Page): Promise<boolean> {
    return page
      .evaluate(
        ({ textSource, hintSource }) => {
          const visible = (el: Element) => {
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden';
          };
          const ignored = ['hidden', 'submit', 'button', 'checkbox', 'radio', 'password', 'email', 'search'];
          const inputs = [...document.querySelectorAll('input')].filter(
            (input) => visible(input) && !ignored.includes(input.type),
          );
          if (inputs.filter((input) => input.maxLength === 1).length >= 4) return true;
          const numeric = (input: HTMLInputElement) =>
            input.inputMode === 'numeric' || input.type === 'number' || input.type === 'tel' || /\\d|0-9/.test(input.pattern);
          if (inputs.some((input) => input.maxLength >= 4 && input.maxLength <= 8 && numeric(input))) return true;
          const hint = new RegExp(hintSource, 'i');
          return (
            new RegExp(textSource, 'i').test(document.body?.innerText ?? '') &&
            inputs.some(
              (input) =>
                input.autocomplete === 'one-time-code' ||
                hint.test(`${input.name} ${input.id} ${input.placeholder} ${input.getAttribute('aria-label') ?? ''}`),
            )
          );
        },
        { textSource: OTP_PAGE_TEXT.source, hintSource: OTP_FIELD_HINT.source },
      )
      .catch(() => false);
  }

  private async fillLogin(page: Page, email: string, password: string): Promise<void> {
    const passwordField = page.locator(PASSWORD).first();
    const form = passwordField.locator('xpath=ancestor::form[1]');
    const scope = (await form.count()) > 0 ? form : page.locator('body');
    const idField = scope.locator(LOGIN_ID_FIELD).first();
    if ((await idField.count()) > 0) await idField.fill(email, { timeout: 5000 });
    await passwordField.fill(password, { timeout: 5000 });
    await this.submit(scope, LOGIN_BUTTON_NAME, passwordField);
  }

  private async fillOtp(page: Page, otp: string): Promise<void> {
    const boxes = page.locator(OTP_BOXES);
    if ((await boxes.count()) >= 4) {
      // Typing handles boxes that move focus by themselves.
      await boxes.first().click({ timeout: 5000 });
      await page.keyboard.type(otp, { delay: 60 });
      const form = boxes.first().locator('xpath=ancestor::form[1]');
      await this.submit((await form.count()) > 0 ? form : page.locator('body'), VERIFY_BUTTON_NAME, boxes.last()).catch(() => undefined);
      return;
    }
    const field = page
      .locator(
        'input[autocomplete="one-time-code"]:visible, input[name*="otp" i]:visible, input[id*="otp" i]:visible, input[name*="code" i]:visible, input[id*="code" i]:visible, input[inputmode="numeric"]:visible, input[type="tel"]:visible, input[type="number"]:visible, input[type="text"]:visible',
      )
      .first();
    await field.fill(otp, { timeout: 5000 });
    const form = field.locator('xpath=ancestor::form[1]');
    // The page may auto-submit a complete code and navigate before the click.
    await this.submit((await form.count()) > 0 ? form : page.locator('body'), VERIFY_BUTTON_NAME, field).catch(() => undefined);
  }

  private async submit(scope: Locator, name: RegExp, fallback: Locator): Promise<void> {
    const submit = scope.locator('button[type="submit"]:visible, input[type="submit"]:visible').first();
    if ((await submit.count()) > 0) {
      await submit.click({ timeout: 5000 });
      return;
    }
    const named = scope.getByRole('button', { name }).filter({ hasNotText: DANGEROUS_NAME }).first();
    if ((await named.count()) > 0) {
      await named.click({ timeout: 5000 });
      return;
    }
    await fallback.press('Enter');
  }
}
