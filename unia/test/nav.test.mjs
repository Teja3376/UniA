import assert from 'node:assert/strict';
import { test } from 'node:test';

import { activeHref, bottomItems, NAV_GROUPS, sidebarItems } from '../src/components/navigation/navConfig.ts';

test('an address lights up its own page, and nested pages their parent', () => {
  const items = sidebarItems(true);
  const cases = {
    '/': '/', '/runs': '/runs', '/runs/123': '/runs', '/runs/new': '/runs/new', '/projects/new': '/projects',
    '/projects/abc': '/projects', '/suites/abc': '/projects', '/settings': '/settings', '/schedules': '/schedules',
  };
  for (const [path, href] of Object.entries(cases)) assert.equal(activeHref(path, items), href, path);
});

test('similar words and unknown addresses light up nothing', () => {
  for (const path of ['/runsheet', '/projects-old', '/nowhere']) assert.equal(activeHref(path, sidebarItems(true)), undefined, path);
});

test('people who cannot run tests get no New run item', () => {
  assert.ok(![...sidebarItems(false), ...bottomItems(false)].some((item) => item.href === '/runs/new'));
  assert.equal(activeHref('/runs/new', sidebarItems(false)), '/runs');
});

test('no empty groups and no address twice', () => {
  assert.ok(NAV_GROUPS.every((group) => group.items.length > 0));
  const hrefs = sidebarItems(true).map((item) => item.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
});
