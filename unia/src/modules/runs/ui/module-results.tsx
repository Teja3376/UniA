'use client';

import { useState } from 'react';

import FailuresTable from '@/components/failures-table';
import { hint } from '@/lib/ui';
import useRunFile, { type RunFilePath } from '../hooks/useRunFile';
import useRunResults from '../hooks/useRunResults';
import { moduleLabel, type ModuleSummary } from '../types';

const row = 'grid grid-cols-[minmax(0,1fr)_44px_44px_44px] items-center gap-2 px-1.5 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_60px_60px_60px_140px]';

function Bar({ m }: { m: ModuleSummary }) {
  const total = m.passed + m.failed + m.skipped || 1;
  return (
    <div className="hidden h-1.5 overflow-hidden rounded-full bg-muted sm:flex">
      <div className="bg-success-fill" style={{ width: `${(m.passed / total) * 100}%` }} />
      <div className="bg-danger-fill" style={{ width: `${(m.failed / total) * 100}%` }} />
    </div>
  );
}

function ModuleFailures({ runId, module }: { runId: string; module: string }) {
  const { data, isPending } = useRunResults(runId, { status: 'fail', module });
  const file = useRunFile(runId);
  if (isPending) return <p className={`${hint} px-1.5 py-2`}>Loading…</p>;
  return (
    <div className="px-1.5 pb-3">
      <FailuresTable rows={data?.items ?? []} empty="No failures in this module." onShot={(path) => file.mutate(path as RunFilePath)} />
    </div>
  );
}

export function ModuleResults({ runId, modules }: { runId: string; modules: ModuleSummary[] }) {
  const [open, setOpen] = useState<string | null>(modules.find((m) => m.failed > 0)?.module ?? null);
  if (modules.length === 0) return <p className={hint}>No results yet.</p>;

  return (
    <div>
      <div className={`${row} text-xs text-ink-2`}>
        <span>module</span><span>pass</span><span>fail</span><span>skip</span><span className="hidden sm:block" />
      </div>
      {modules.map((m) => (
        <div key={m.module} className="border-t border-line">
          <button
            type="button"
            className={`${row} w-full cursor-pointer text-left text-ink ${open === m.module ? 'bg-muted' : 'hover:bg-muted'}`}
            onClick={() => setOpen(open === m.module ? null : m.module)}
            aria-expanded={open === m.module}
          >
            <span>{open === m.module ? '▾' : '▸'} {moduleLabel(m.module)}</span>
            <span>{m.passed}</span>
            <span className={m.failed > 0 ? 'text-danger' : ''}>{m.failed}</span>
            <span>{m.skipped}</span>
            <Bar m={m} />
          </button>
          {open === m.module && <ModuleFailures runId={runId} module={m.module} />}
        </div>
      ))}
    </div>
  );
}

export default ModuleResults;
