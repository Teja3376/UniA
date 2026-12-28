import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, NotFoundException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { StorageService } from '@/infra/storage/storage.service';
import { CHECK_STATUS, type CheckStatus } from '@/modules/runs/constants/check-status';
import type { CheckResultRecord } from '@/modules/runs/dto/check-result.dto';

export const SUMMARY_FILE = 'summary.html';
export const FAILURES_FILE = 'failures.xlsx';
export const RESULTS_FILE = 'results.json';

// Workbook columns, in the order the spec asks for; module added at the end.
const FAILURE_COLUMNS = [
  'url',
  'kind',
  'name',
  'viewport',
  'expected',
  'actual',
  'screenshot',
  'module',
] as const;

export function runStorageKey(runId: string, path = ''): string {
  return `unia/runs/${runId}${path ? `/${path}` : ''}`;
}

@Injectable()
export class ReportsService {
  constructor(private readonly storage: StorageService) {}

  // Writes the report files, copies the run folder to storage, then removes the local copy.
  async publish(runId: string, results: CheckResultRecord[], outDir: string): Promise<void> {
    await writeReport(results, outDir);
    await this.storage.uploadDir(outDir, runStorageKey(runId));
    await rm(outDir, { recursive: true, force: true });
  }

  async link(runId: string, path: string): Promise<string> {
    const key = runStorageKey(runId, path);
    if (!(await this.storage.exists(key))) throw new NotFoundException('File not found. Is the run finished?');
    return this.storage.signedUrl(key, path === FAILURES_FILE ? `unia-failures-${runId.slice(0, 8)}.xlsx` : undefined);
  }
}

// Plain function so the self-check script can call it without Nest.
export async function writeReport(results: CheckResultRecord[], outDir: string): Promise<void> {
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, RESULTS_FILE), `${JSON.stringify(results, null, 2)}\n`, 'utf8');
  await writeFile(join(outDir, SUMMARY_FILE), renderSummary(results), 'utf8');

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('failures');
  sheet.columns = FAILURE_COLUMNS.map((key) => ({ header: key, key, width: key === 'url' ? 40 : 20 }));
  for (const result of results) {
    if (result.status !== CHECK_STATUS.FAIL) continue;
    sheet.addRow({
      url: result.url,
      kind: result.kind,
      name: result.name,
      viewport: result.viewport,
      expected: result.expected,
      actual: result.actual,
      screenshot: result.screenshot ?? '',
      module: result.module,
    });
  }
  sheet.getRow(1).font = { bold: true };
  await workbook.xlsx.writeFile(join(outDir, FAILURES_FILE));
}

type Counts = Record<CheckStatus, number>;

function countBy(results: CheckResultRecord[], key: 'kind' | 'module'): Map<string, Counts> {
  const groups = new Map<string, Counts>();
  for (const result of results) {
    const counts = groups.get(result[key]) ?? { pass: 0, fail: 0, skip: 0 };
    counts[result.status] += 1;
    groups.set(result[key], counts);
  }
  return groups;
}

function renderSummary(results: CheckResultRecord[]): string {
  const totals: Counts = { pass: 0, fail: 0, skip: 0 };
  for (const result of results) totals[result.status] += 1;

  const table = (title: string, groups: Map<string, Counts>) => `
    <h2>${title}</h2>
    <table><tr><th>${title.split(' ').pop()}</th><th>passed</th><th>failed</th><th>skipped</th></tr>
    ${[...groups]
      .map(([name, c]) => `<tr><td>${escapeHtml(name)}</td><td>${c.pass}</td><td>${c.fail}</td><td>${c.skip}</td></tr>`)
      .join('')}
    </table>`;

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>UniA summary</title>
<style>
body{font-family:system-ui,sans-serif;margin:2rem;color:#1a1a1a}
table{border-collapse:collapse;margin-bottom:1.5rem}
td,th{border:1px solid #ddd;padding:6px 12px;text-align:left}
.totals span{display:inline-block;margin-right:2rem;font-size:1.2rem}
</style></head><body>
<h1>UniA summary</h1>
<p class="totals"><span id="passed">Passed: ${totals.pass}</span><span id="failed">Failed: ${totals.fail}</span><span id="skipped">Skipped: ${totals.skip}</span></p>
${table('By kind', countBy(results, 'kind'))}
${table('By module', countBy(results, 'module'))}
</body></html>
`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
