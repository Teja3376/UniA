import Link from 'next/link';
import type { ReactNode } from 'react';

import { Panel } from '@/components/layout/Panel';
import { formatDate, formatDuration, plural } from '@/lib/format';
import { KINDS, moduleName } from '@/modules/runs/constants';
import type { Run } from '@/modules/runs/types';

export function RunDetails({ run }: { run: Run }) {
  const took = run.startedAt && run.finishedAt ? formatDuration((Date.parse(run.finishedAt) - Date.parse(run.startedAt)) / 1000) : null;
  const rows: [string, ReactNode][] = [
    ['Started by', run.trigger === 'ci' ? `Pipeline key “${run.createdBy}”` : run.trigger === 'schedule' ? `Schedule “${run.createdBy}”` : (run.createdBy ?? 'Unknown')],
    ['Created', formatDate(run.createdAt)],
    ['Took', took ?? 'Not finished'],
    ['Checks', (run.config.kinds ?? []).map((k) => KINDS[k].label).join(', ') || 'Only saved test cases'],
    ['Allowed to', run.config.safety === 'interactive' ? 'Look, type and click' : 'Only look (safe inspection)'],
    ['Modules', run.selectedModules?.map(moduleName).join(', ') || 'All'],
    ['Left out', run.config.excludedPaths?.join(', ') || 'Nothing'],
    ['Limits', `${plural(run.maxPages, 'page')}, ${plural(run.maxDepth, 'click')} deep`],
    ...(run.commitSha ? [['Commit', run.commitSha] as [string, ReactNode]] : []),
  ];
  return (
    <Panel>
      <dl className="divide-y text-sm">
        {rows.map(([label, value]) => <div key={label} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[12rem_1fr]"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}
      </dl>
      <p className="border-t px-4 py-3 text-sm"><Link className="text-brand underline-offset-4 hover:underline" href={`/projects/${run.projectId}?tab=map`}>See the site map</Link></p>
    </Panel>
  );
}
