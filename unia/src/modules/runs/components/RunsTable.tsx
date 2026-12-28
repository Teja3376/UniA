import Link from 'next/link';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, formatDuration } from '@/lib/format';
import { Counts } from '@/modules/runs/components/Counts';
import { RunStateLabel } from '@/modules/runs/components/RunStateLabel';
import { isActive } from '@/modules/runs/constants';
import type { RunListItem } from '@/modules/runs/types';

const TRIGGERS = { manual: 'By hand', schedule: 'Schedule', ci: 'Pipeline' } as const;

export function RunsTable({ runs, showProject = true }: { runs: RunListItem[]; showProject?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Result</TableHead>
          <TableHead>{showProject ? 'Project' : 'Environment'}</TableHead>
          <TableHead className="hidden sm:table-cell">Checks</TableHead>
          <TableHead className="hidden lg:table-cell">Started by</TableHead>
          <TableHead className="hidden md:table-cell">Took</TableHead>
          <TableHead className="pr-4">Created</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((run) => (
          <TableRow key={run.id} className="relative">
            <TableCell className="pl-4">
              <Link href={`/runs/${run.id}`} className="rounded-sm after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <RunStateLabel state={run.state} failed={run.failed} />
              </Link>
            </TableCell>
            <TableCell>
              {showProject && <div className="font-medium">{run.projectName}</div>}
              <div className={showProject ? 'text-muted-foreground' : undefined}>{run.environmentName}{run.suiteName && `, ${run.suiteName}`}</div>
            </TableCell>
            <TableCell className="hidden sm:table-cell"><Counts {...run} /></TableCell>
            <TableCell className="hidden max-w-52 truncate lg:table-cell">{run.trigger === 'manual' ? run.createdBy : `${TRIGGERS[run.trigger]}: ${run.createdBy ?? ''}`}</TableCell>
            <TableCell className="hidden tabular-nums md:table-cell">
              {run.startedAt && run.finishedAt ? formatDuration((Date.parse(run.finishedAt) - Date.parse(run.startedAt)) / 1000) : isActive(run.state) ? 'In progress' : 'Didn’t start'}
            </TableCell>
            <TableCell className="pr-4 whitespace-nowrap">{formatDate(run.createdAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
