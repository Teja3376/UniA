'use client';

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

import { plural } from '@/lib/format';
import type { Run } from '@/modules/runs/types';

export function RunProgress({ run }: { run: Run }) {
  const [slow, setSlow] = useState(false);
  const share = run.pagesTotal > 0 ? run.pagesChecked / run.pagesTotal : 0;
  const text =
    run.state === 'queued' ? (run.queuedAhead > 0 ? `${plural(run.queuedAhead, 'run')} ahead of this one` : 'Waiting for a worker to pick this up')
    : run.state === 'cancelling' ? 'Closing the browser'
    : run.state === 'finalizing' ? 'Uploading screenshots and the report'
    : run.pagesTotal > 0 ? `${run.pagesChecked} of ${plural(run.pagesTotal, 'page')} checked` : 'Mapping the site';

  useEffect(() => {
    if (run.state !== 'queued') return;
    const timer = setTimeout(() => setSlow(true), 20_000);
    return () => clearTimeout(timer);
  }, [run.state]);

  return (
    <div className="rounded-md border bg-card p-4">
      <p aria-live="polite" className="font-medium">{text}</p>
      <div role="progressbar" aria-label="Pages checked" aria-valuemin={0} aria-valuemax={run.pagesTotal || 1} aria-valuenow={run.pagesChecked} className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full origin-left bg-brand" initial={false} animate={{ scaleX: share }} />
      </div>
      {run.current && <p className="mt-2 truncate text-sm text-muted-foreground">{run.current.replace(' · ', ': ')}</p>}
      {slow && run.state === 'queued' && <p className="mt-2 text-sm text-warning">This is taking a while. All workers may be busy, or none is running.</p>}
    </div>
  );
}
