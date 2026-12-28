'use client';

import { ListChecks } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Pager } from '@/components/common/Pager';
import { Segmented } from '@/components/common/Segmented';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckStatusLabel } from '@/modules/runs/components/CheckStatusLabel';
import { ResultSheet } from '@/modules/runs/components/ResultSheet';
import { isActive, KINDS, moduleName } from '@/modules/runs/constants';
import { useResults } from '@/modules/runs/hooks/useResults';
import type { CheckKind, CheckStatus, Run } from '@/modules/runs/types';

const STATUS_TABS: { value: CheckStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'fail', label: 'Failed' }, { value: 'pass', label: 'Passed' }, { value: 'skip', label: 'Skipped' },
];

export function RunResults({ run, module, onModule }: { run: Run; module?: string; onModule: (module?: string) => void }) {
  const wanted = useSearchParams().get('status');
  const [status, setStatus] = useState<CheckStatus | 'all'>(wanted === 'fail' || (!isActive(run.state) && run.failed > 0) ? 'fail' : 'all');
  const [kind, setKind] = useState<CheckKind | 'all'>('all');
  const [position, setPosition] = useState({ page: 1, module });
  const [openId, setOpenId] = useState<string>();
  // Choosing a module in the strip starts again at the first page.
  const page = position.module === module ? position.page : 1;
  const counts = { all: run.passed + run.failed + run.skipped, fail: run.failed, pass: run.passed, skip: run.skipped };
  const { data, error, refetch } = useResults(run, { status: status === 'all' ? undefined : status, kind: kind === 'all' ? undefined : kind, module, page });

  const reset = () => setPosition({ page: 1, module });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Segmented label="Result" value={status} onChange={(v) => { setStatus(v); reset(); }}
          options={STATUS_TABS.map((t) => ({ value: t.value, label: <>{t.label} <span className="tabular-nums">{counts[t.value]}</span></> }))} />
        <Choice label="Kind of check" className="w-44 bg-card" value={kind} onChange={(v) => { setKind(v); reset(); }}
          options={[{ value: 'all', label: 'All checks' }, ...Object.entries(KINDS).map(([value, k]) => ({ value: value as CheckKind, label: k.label }))]} />
        {module && <Button size="sm" variant="secondary" onClick={() => onModule(undefined)}>{moduleName(module)}: show all modules</Button>}
      </div>
      {error && !data ? <ErrorState error={error} retry={() => void refetch()} /> : !data ? <Loading /> : data.items.length === 0 ? (
        <EmptyState icon={ListChecks} title={counts.all === 0 ? 'No results yet' : 'Nothing here'}>
          {counts.all === 0 ? (isActive(run.state) ? 'Results appear as each check finishes.' : 'The run ended before any check finished.') : status === 'fail' && run.failed === 0 ? 'No check failed in this run.' : 'No check matches these filters.'}
        </EmptyState>
      ) : (
        <>
          <Panel>
            <Table>
              <TableHeader><TableRow><TableHead className="pl-4">Result</TableHead><TableHead>Check</TableHead><TableHead className="hidden md:table-cell">Page</TableHead><TableHead className="hidden pr-4 lg:table-cell">What happened</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.items.map((check) => (
                  <TableRow key={check.id} className="relative">
                    <TableCell className="pl-4 align-top"><CheckStatusLabel status={check.status} /></TableCell>
                    <TableCell className="max-w-72 align-top whitespace-normal">
                      <button type="button" onClick={() => setOpenId(check.id)} className="rounded-sm text-left font-medium break-words after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{check.name}</button>
                      <div className="text-muted-foreground">{KINDS[check.kind].label}{check.viewport !== 'n/a' && ` at ${check.viewport}px`}</div>
                      <div className="break-all text-muted-foreground md:hidden">{check.url}</div>
                    </TableCell>
                    <TableCell className="hidden max-w-72 align-top break-all whitespace-normal md:table-cell">{check.url}</TableCell>
                    <TableCell className="hidden max-w-md pr-4 align-top whitespace-normal lg:table-cell"><span className="line-clamp-2 break-words">{check.actual}</span></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
          <Pager {...data} page={page} onChange={(next) => setPosition({ page: next, module })} />
        </>
      )}
      <ResultSheet runId={run.id} check={data?.items.find((c) => c.id === openId)} onClose={() => setOpenId(undefined)} />
    </>
  );
}
