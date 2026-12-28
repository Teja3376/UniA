'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CircleCheck, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

import { PageHeader, Panel } from '@/components/page';
import { EmptyState, ErrorState, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { Segmented } from '@/components/segmented';
import { formatDuration, plural } from '@/lib/format';
import { get } from '@/lib/http-client';
import { KINDS, useRuns, type CheckKind } from '@/modules/runs/api';
import { moduleName, RunsTable } from '@/modules/runs/ui';
import { useWorkspace } from '@/modules/workspace/workspace';

interface Overview {
  totals: { projects: number; runs: number; passed: number; failed: number; averageSeconds: number | null; openFailures: number };
  trend: { day: string; passed: number; failed: number }[];
  openFailures: { id: string; runId: string; kind: CheckKind; name: string; url: string; viewport: string; projectName: string; environmentName: string }[];
  modules: { projectName: string; module: string; failed: number }[];
}

export default function OverviewPage() {
  const { workspace, can } = useWorkspace();
  const [days, setDays] = useState('30');
  const { data, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['overview', workspace.id, days],
    queryFn: () => get<Overview>(`/organizations/${workspace.id}/overview`, { days }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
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
            actions={<span className="text-sm text-muted-foreground">From the latest run of each environment and suite</span>}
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
            <Trend trend={data.trend} />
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
          <Panel title="Latest runs" actions={<Link href="/runs" className="text-sm text-primary underline-offset-4 hover:underline">All runs</Link>}><RunsTable runs={runs.items} /></Panel>
        )}
      </div>
    </>
  );
}

const dayLabel = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// Pass rate = passed / (passed + failed). Skipped checks don't count.
function Trend({ trend }: { trend: Overview['trend'] }) {
  const points = trend.filter((d) => d.passed + d.failed > 0).map((d) => ({ ...d, rate: Math.round((d.passed / (d.passed + d.failed)) * 1000) / 10 }));
  const latest = points.at(-1);
  return (
    <Panel title="Pass rate" actions={latest && <span className="text-sm"><span className="font-semibold tabular-nums">{latest.rate}%</span> on {dayLabel(latest.day)}</span>}>
      {points.length < 2 ? (
        <p className="p-4 text-sm text-muted-foreground">A trend appears after runs on two different days.</p>
      ) : (
        <div className="p-4">
          <ChartContainer config={{ rate: { label: 'Pass rate', color: 'var(--chart-1)' } }} className="aspect-auto h-44 w-full">
            <LineChart data={points} margin={{ top: 8, right: 12, left: -12 }} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tickFormatter={dayLabel} minTickGap={32} />
              <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} unit="%" />
              <ChartTooltip
                content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as (typeof points)[number] | undefined;
                  return active && point ? (
                    <div className="rounded-md border bg-popover px-3 py-2 text-popover-foreground shadow-md">
                      <p className="text-sm font-semibold tabular-nums">{point.rate}%</p>
                      <p>{dayLabel(point.day)}: {point.passed} passed, {point.failed} failed</p>
                    </div>
                  ) : null;
                }}
              />
              <Line dataKey="rate" stroke="var(--color-rate)" strokeWidth={2} dot={{ r: 4, fill: 'var(--color-rate)', stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ChartContainer>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
            <table className="mt-2 w-full tabular-nums">
              <thead><tr className="text-left"><th>Day</th><th>Pass rate</th><th>Passed</th><th>Failed</th></tr></thead>
              <tbody>{points.map((p) => <tr key={p.day}><td>{dayLabel(p.day)}</td><td>{p.rate}%</td><td>{p.passed}</td><td>{p.failed}</td></tr>)}</tbody>
            </table>
          </details>
        </div>
      )}
    </Panel>
  );
}
