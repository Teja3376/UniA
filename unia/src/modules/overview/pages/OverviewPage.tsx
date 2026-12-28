'use client';

import { CircleCheck, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Segmented } from '@/components/common/Segmented';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { formatDuration, plural } from '@/lib/format';
import { PassRateTrend } from '@/modules/overview/components/PassRateTrend';
import { useOverview } from '@/modules/overview/hooks/useOverview';
import { RunsTable } from '@/modules/runs/components/RunsTable';
import { KINDS, moduleName } from '@/modules/runs/constants';
import { useRuns } from '@/modules/runs/hooks/useRuns';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function OverviewPage() {
  const { workspace, can } = useWorkspace();
  const [days, setDays] = useState('30');
  const { data, error, refetch, isPlaceholderData } = useOverview(days);
  const { data: runs } = useRuns({ limit: 5 });

  if (!data) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading rows={6} />;
  if (data.totals.projects === 0) {
    return (
      <>
        <PageHeader title={workspace.name} />
        <EmptyState icon={FolderKanban} title="Test your first website" action={can('editor') && <Button asChild><Link href="/projects/new">New project</Link></Button>}>
          Give UniA an address. It maps the site, checks each page and shows you what failed.
        </EmptyState>
      </>
    );
  }

  const { totals, openFailures } = data;
  return (
    <>
      <PageHeader
        title={workspace.name}
        actions={<Segmented label="Period" value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]} />}
      />
      <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Panel
            title={openFailures.length === 0 ? 'Nothing is failing' : `${plural(totals.openFailures, 'check')} failing now`}
            actions={<span className="text-sm text-muted-foreground">Until a newer run checks them again</span>}
          >
            {openFailures.length === 0 ? (
              <p className="flex items-center gap-2 p-4 text-sm"><CircleCheck aria-hidden className="size-4 text-pass" />{totals.runs === 0 ? 'No runs in this period. Start one to find out.' : 'The latest runs passed.'}</p>
            ) : (
              <ul className="divide-y text-sm">
                {openFailures.map((f) => (
                  <li key={f.id}>
                    <Link href={`/runs/${f.runId}?status=fail`} className="grid gap-x-6 px-4 py-2.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset sm:grid-cols-[3fr_2fr]">
                      <span className="min-w-0"><span className="block truncate font-medium">{f.name}</span><span className="block truncate text-muted-foreground">{KINDS[f.kind].label} on {f.url}{f.viewport !== 'n/a' && ` at ${f.viewport}px`}</span></span>
                      <span className="truncate text-muted-foreground sm:text-right">{f.projectName}, {f.environmentName}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <div className="grid content-start gap-5">
            <PassRateTrend trend={data.trend} />
            <Panel title="Most failures by module">
              {data.modules.length === 0 ? <p className="p-4 text-sm text-muted-foreground">No failures in this period.</p> : (
                <ol className="divide-y text-sm">
                  {data.modules.map((m) => <li key={`${m.projectName}|${m.module}`} className="flex justify-between gap-4 px-4 py-2"><span className="truncate">{m.projectName}: {moduleName(m.module)}</span><span className="tabular-nums">{m.failed.toLocaleString()}</span></li>)}
                </ol>
              )}
            </Panel>
          </div>
        </div>
        <p className="my-5 text-sm text-muted-foreground">
          {plural(totals.runs, 'run')} in the last {days} days across {plural(totals.projects, 'project')}{totals.averageSeconds !== null && `, ${formatDuration(totals.averageSeconds)} on average`}.
        </p>
        {runs && runs.items.length > 0 && (
          <Panel title="Latest runs" actions={<Link href="/runs" className="text-sm text-brand underline-offset-4 hover:underline">All runs</Link>}><RunsTable runs={runs.items} /></Panel>
        )}
      </div>
    </>
  );
}
