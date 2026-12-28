import assert from 'node:assert/strict';
import { commonPrefix, moduleOf } from '@/modules/crawler/constants/rules';

// Admin app: every page under /dashboard → modules are the next segment.
const admin = ['/dashboard', '/dashboard/users', '/dashboard/users/7', '/dashboard/deal-room'];
const prefix = commonPrefix(admin);
assert.deepEqual(prefix, ['dashboard']);
assert.deepEqual(admin.map((p) => moduleOf(p, prefix)), ['dashboard', 'users', 'users', 'deal-room']);

// Normal site: no shared prefix → first segment, "/" for home.
const site = ['/', '/orders', '/orders/new', '/settings/profile'];
assert.deepEqual(commonPrefix(site), []);
assert.deepEqual(site.map((p) => moduleOf(p, [])), ['/', 'orders', 'orders', 'settings']);

// One page only: no prefix, and a page outside the prefix keeps its first segment.
assert.deepEqual(commonPrefix(['/dashboard/users']), []);
assert.equal(moduleOf('/login', ['dashboard']), 'login');
console.log('check-rules: ok');
