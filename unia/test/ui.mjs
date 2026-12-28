// Checks the buttons and navigation in a real browser on the /dev/ui page of a running `npm run dev`.
// Uses the Playwright and axe that the backend already installs. Other address: npm run test:ui -- http://localhost:3100
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const backend = createRequire(new URL('../../unia-backend/package.json', import.meta.url));
const { chromium } = backend('playwright');
const axe = backend('axe-core');
const url = `${process.argv[2] ?? 'http://localhost:3000'}/dev/ui`;

const browser = await chromium.launch();
let failed = 0;
async function check(name, options, body) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(url);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.waitForLoadState('networkidle');
    await body(page);
    assert.deepEqual(errors, []);
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}\n${error.message}`);
  }
  await context.close();
}
const button = (page, name) => page.getByRole('button', { name, exact: true });

await check('variants look different, sizes match the guide, disabled blocks', {}, async (page) => {
  const looks = await page.evaluate(() => ['primary', 'secondary', 'outline', 'ghost', 'destructive', 'success', 'warning'].map((v) => { const s = getComputedStyle(document.querySelector(`[data-variant=${v}][data-size=md]`)); return s.backgroundColor + s.borderColor + s.color; }));
  assert.equal(new Set(looks).size, 7);
  for (const [size, height] of Object.entries({ lg: 44, md: 40, sm: 32, xs: 28 })) assert.equal((await button(page, `Size ${size}`).boundingBox()).height, height);
  assert.ok(await button(page, 'Disabled').first().isDisabled());
});

await check('a busy button keeps its size and focus and ignores presses', {}, async (page) => {
  const idle = await button(page, 'Save').boundingBox();
  await button(page, 'Run checks').click();
  const busy = button(page, 'Running...');
  assert.equal(await busy.getAttribute('aria-busy'), 'true');
  assert.ok(await busy.evaluate((el) => el === document.activeElement));
  await busy.click({ force: true });
  await page.keyboard.press('Enter');
  await page.getByLabel('Sample field').press('Enter');
  assert.equal(await page.getByText(/^Pressed/).innerText(), 'Pressed 1 times');
  assert.equal((await button(page, 'Save').boundingBox()).width, idle.width);
});

await check('icon buttons have a name and a tooltip', {}, async (page) => {
  assert.equal(await page.locator('button').evaluateAll((all) => all.filter((b) => !(b.getAttribute('aria-label') ?? b.textContent).trim()).length), 0);
  await button(page, 'More, ghost').focus();
  await page.getByRole('tooltip', { name: 'More, ghost' }).waitFor();
});

await check('sidebar collapses, says so and remembers it', {}, async (page) => {
  const width = () => page.locator('[data-slot=sidebar-container]').evaluate((el) => el.getBoundingClientRect().width);
  assert.equal(await width(), 256);
  await button(page, 'Collapse sidebar').click();
  await page.waitForTimeout(400);
  assert.equal(await width(), 72);
  await page.reload();
  await button(page, 'Expand sidebar').waitFor();
  assert.equal(await width(), 72);
});

await check('tabs are links that work with back and reload', {}, async (page) => {
  const tabs = page.getByRole('navigation', { name: 'Showcase sections' });
  const current = () => tabs.locator('[aria-current=page]');
  await tabs.getByRole('link', { name: 'Status' }).click();
  await page.waitForURL(/tab=status/);
  await page.reload();
  assert.equal(await current().innerText(), 'Status');
  await page.goBack();
  await tabs.locator('[aria-current=page]', { hasText: 'Buttons' }).waitFor();
});

await check('account menu works by keyboard', {}, async (page) => {
  const trigger = button(page, 'Account: sample@example.test');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Sign out' }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  assert.ok(await trigger.evaluate((el) => el === document.activeElement));
});

await check('phone: drawer opens from both buttons, closes, and gives focus back', { viewport: { width: 390, height: 844 } }, async (page) => {
  for (const name of ['Open menu', 'More']) {
    await button(page, name).click();
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await drawer.getByRole('link', { name: 'Schedules' }).waitFor();
    if (name === 'More') await page.keyboard.press('Escape'); else await button(page, 'Close menu').click();
    await drawer.waitFor({ state: 'detached' });
    assert.ok(await button(page, name).evaluate((el) => el === document.activeElement), `focus returns to ${name}`);
  }
  await button(page, 'Show parent pages').click();
  await page.getByRole('menuitem', { name: 'Projects' }).waitFor();
});

for (const width of [390, 768, 1024, 1440]) {
  for (const colorScheme of ['light', 'dark']) {
    await check(`${width}px ${colorScheme}: nothing overflows, no accessibility problems`, { viewport: { width, height: 900 }, colorScheme }, async (page) => {
      assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, 'page scrolls sideways');
      await page.evaluate(axe.source);
      const found = await page.evaluate(() => window.axe.run({ exclude: ['nextjs-portal'] }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }).then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).slice(0, 3).join('; ')}`)));
      assert.deepEqual(found, []);
    });
  }
}
await browser.close();
if (failed) process.exit(1);
