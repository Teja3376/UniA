import { CircleDashed } from 'lucide-react';
import Link from 'next/link';

import { formatDate } from '@/lib/format';
import { RunStateLabel } from '@/modules/runs/components/RunStateLabel';
import type { RunState } from '@/modules/runs/types';

export function LastRun({ run }: { run: { id: string; state: RunState; failed?: number; createdAt: string } | null }) {
  if (!run) return <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CircleDashed aria-hidden className="size-4" />Not run yet</span>;
  return (
    <Link href={`/runs/${run.id}`} className="inline-flex flex-wrap items-center gap-x-2 underline-offset-4 hover:underline">
      <RunStateLabel state={run.state} failed={run.failed} /><span className="text-sm text-muted-foreground">{formatDate(run.createdAt)}</span>
    </Link>
  );
}
