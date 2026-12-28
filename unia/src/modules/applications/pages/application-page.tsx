'use client';

import Link from 'next/link';

import CountCards from '@/components/count-cards';
import StatusPill from '@/components/status-pill';
import { getErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { card, hint, primaryButton } from '@/lib/ui';
import useRunFile from '@/modules/runs/hooks/useRunFile';
import { moduleLabel } from '@/modules/runs/types';
import useApplication from '../hooks/useApplication';

const th = 'px-1.5 py-2 text-left font-normal text-ink-2';
const td = 'border-t border-line px-1.5 py-2.5';

// Screen B: one application and its run history.
export function ApplicationPage({ id }: { id: string }) {
  const { data: app, error, isPending } = useApplication(id);

  if (isPending) return <p className={hint}>Loading…</p>;
  if (error || !app) return <p className="text-sm text-danger">{getErrorMessage(error)}</p>;

  return (
    <section className={card}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-medium"><Link href="/" className="text-ink">←</Link> {app.origin}</h1>
        <Link href={`/runs/new?url=${encodeURIComponent(app.origin)}`} className={primaryButton}>▶ New run</Link>
      </div>
      <CountCards
        cards={[
          { label: 'Runs', value: app.runs },
          { label: 'Modules', value: app.modules },
          { label: 'Pages checked', value: app.pagesChecked },
          { label: 'Failures now', value: app.failuresNow, tone: 'fail' },
        ]}
      />
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={th}>run</th><th className={th}>state</th><th className={th}>modules</th><th className={th}>pages</th>
              <th className={th}>pass / fail / skip</th><th className={th}>files</th>
            </tr>
          </thead>
          <tbody>
            {app.runHistory.map((run) => {
              const done = run.state === 'finished' || run.state === 'failed';
              return (
                <tr key={run.id}>
                  <td className={td}><Link href={`/runs/${run.id}`}>{formatDate(run.startedAt)}</Link></td>
                  <td className={td}><StatusPill state={run.state} /></td>
                  <td className={td}>{run.selectedModules?.map(moduleLabel).join(', ') ?? '—'}</td>
                  <td className={td}>{run.pagesChecked}</td>
                  <td className={td}><span className="text-success">{run.passed}</span> / <span className="text-danger">{run.failed}</span> / {run.skipped}</td>
                  <td className={td}>
                    {done ? (
                      <RunFiles runId={run.id} />
                    ) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RunFiles({ runId }: { runId: string }) {
  const file = useRunFile(runId);
  const link = 'cursor-pointer text-accent hover:underline disabled:opacity-50';
  return (
    <span className="flex gap-2">
      <button type="button" className={link} disabled={file.isPending} onClick={() => file.mutate('failures.xlsx')}>xlsx</button>
      <button type="button" className={link} disabled={file.isPending} onClick={() => file.mutate('summary.html')}>summary</button>
      {file.error && <span className="text-danger">{getErrorMessage(file.error)}</span>}
    </span>
  );
}

export default ApplicationPage;
