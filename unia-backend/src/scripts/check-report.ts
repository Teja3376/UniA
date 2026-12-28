import 'reflect-metadata';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ExcelJS from 'exceljs';
import { FAILURES_FILE, SUMMARY_FILE, writeReport } from '@/modules/reports/services/reports.service';
import type { CheckResultRecord } from '@/modules/runs/dto/check-result.dto';

// Build-order step 1: one pass, one fail, one skip → three counts in the HTML, one workbook row.
const base = { module: 'orders', url: '/orders', viewport: 'n/a' as const, expected: 'x', actual: 'x' };
const results: CheckResultRecord[] = [
  { ...base, id: '1', kind: 'page', name: 'load', status: 'pass' },
  { ...base, id: '2', kind: 'api', name: 'GET /api/orders', status: 'fail', expected: '200-399', actual: '500' },
  { ...base, id: '3', kind: 'button', name: 'Delete', status: 'skip' },
];

const dir = await mkdtemp(join(tmpdir(), 'unia-report-'));
try {
  await writeReport(results, dir);
  const html = await readFile(join(dir, SUMMARY_FILE), 'utf8');
  assert.match(html, /Passed: 1/);
  assert.match(html, /Failed: 1/);
  assert.match(html, /Skipped: 1/);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(join(dir, FAILURES_FILE));
  const sheet = workbook.getWorksheet('failures');
  assert.ok(sheet);
  assert.equal(sheet.actualRowCount, 2, 'header + one failure row');
  assert.equal(sheet.getRow(2).getCell(5).value, '200-399');
  assert.deepEqual(
    (sheet.getRow(1).values as unknown[]).slice(1, 8),
    ['url', 'kind', 'name', 'viewport', 'expected', 'actual', 'screenshot'],
  );
  console.log('check-report: ok');
} finally {
  await rm(dir, { recursive: true, force: true });
}
