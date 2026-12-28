'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import CountCards from '@/components/count-cards';
import StatusPill from '@/components/status-pill';
import { getErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { card, hint, primaryButton } from '@/lib/ui';
import useApplications from '../hooks/useApplications';

const th = 'px-1.5 py-2 text-left font-normal text-ink-2';
const td = 'border-t border-line px-1.5 py-2.5';

// Screen A: every application UniA has tested.
export function ApplicationsPage() {
  const router = useRouter();
  const { data, error, isPending } = useApplications();

  return (
    <section className={card}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-medium">Applications</h1>
        <Link href="/runs/new" className={primaryButton}>▶ New run</Link>
      </div>
      {isPending && <p className={hint}>Loading…</p>}
      {error && <p className="text-sm text-danger">{getErrorMessage(error)}</p>}
      {data && (
        <>
          <CountCards
            cards={[
              { label: 'Applications', value: data.totals.applications },
              { label: 'Total runs', value: data.totals.runs },
              { label: 'Checks run', value: data.totals.checks },
              { label: 'Open failures', value: data.totals.openFailures, tone: 'fail' },
            ]}
          />
          {data.items.length === 0 ? (
            <p className={hint}>
              Test your first application: <Link href="/runs/new">start a run</Link>.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr>
                    <th className={th}>application</th><th className={th}>runs</th><th className={th}>last run</th>
                    <th className={th}>pass / fail / skip</th><th className={th}>pass rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((app) => (
                    <tr key={app.id} className="cursor-pointer hover:bg-muted" onClick={() => router.push(`/applications/${app.id}`)}>
                      <td className={td}><Link href={`/applications/${app.id}`} className="text-ink">{app.origin}</Link></td>
                      <td className={td}>{app.runs}</td>
                      <td className={td}>
                        {app.lastRun ? (
                          <span className="flex flex-wrap items-center gap-2">{formatDate(app.lastRun.startedAt)} <StatusPill state={app.lastRun.state} /></span>
                        ) : '—'}
                      </td>
                      <td className={td}>
                        {app.lastRun ? (
                          <><span className="text-success">{app.lastRun.passed}</span> / <span className="text-danger">{app.lastRun.failed}</span> / {app.lastRun.skipped}</>
                        ) : '—'}
                      </td>
                      <td className={td}>{app.passRate === null ? '—' : `${app.passRate}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default ApplicationsPage;
