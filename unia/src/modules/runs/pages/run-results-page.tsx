'use client';

import Link from 'next/link';

import CountCards from '@/components/count-cards';
import StatusPill from '@/components/status-pill';
import { getErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { button, card, hint, primaryButton } from '@/lib/ui';
import useRun from '../hooks/useRun';
import useRunFile from '../hooks/useRunFile';
import ModuleResults from '../ui/module-results';
import { ACTIVE_STATES } from '../types';

// Screens: Results by module + Finished.
export function RunResultsPage({ id }: { id: string }) {
  const { data: run, error, isPending } = useRun(id);
  const file = useRunFile(id);

  if (isPending) return <p className={hint}>Loading…</p>;
  if (error || !run) return <p className="text-sm text-danger">{getErrorMessage(error)}</p>;

  const active = ACTIVE_STATES.includes(run.state);
  const done = run.state === 'finished' || run.state === 'failed';

  return (
    <>
      <section className={card}>
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-medium">
              <Link href={`/applications/${run.applicationId}`} className="text-ink">{run.origin}</Link>
            </h1>
            <p className="m-0 text-sm text-ink-2">
              {formatDate(run.startedAt)} · {run.pagesChecked} pages · {run.selectedModules ? `${run.selectedModules.length} modules` : 'modules not chosen'}
            </p>
          </div>
          <StatusPill state={run.state} />
        </div>
        <CountCards
          cards={[
            { label: 'Passed', value: run.passed, tone: 'pass' },
            { label: 'Failed', value: run.failed, tone: 'fail' },
            { label: 'Skipped', value: run.skipped },
          ]}
        />
        {run.error && <p className="mb-3 text-sm text-danger">{run.error}</p>}
        <div className="flex flex-wrap gap-2">
          {done && (
            <>
              <button type="button" className={button} disabled={file.isPending} onClick={() => file.mutate('failures.xlsx')}>⤓ Download failures.xlsx</button>
              <button type="button" className={button} disabled={file.isPending} onClick={() => file.mutate('summary.html')}>Open summary</button>
              <Link className={primaryButton} href={`/runs/new?url=${encodeURIComponent(run.startUrl)}`}>▶ Run again</Link>
            </>
          )}
          {active && <Link className={primaryButton} href="/runs/new">Follow the live run</Link>}
        </div>
        {file.error && <p className="mt-2 text-sm text-danger">{getErrorMessage(file.error)}</p>}
      </section>

      <section className={card}>
        <h2 className="mb-2 text-base font-medium">Results by module</h2>
        <ModuleResults runId={id} modules={run.modules} />
      </section>
    </>
  );
}

export default RunResultsPage;
