'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/errors';
import { useScreenshot } from '@/modules/runs/hooks/useRunFile';

export function Screenshot({ runId, file, name }: { runId: string; file: string; name: string }) {
  const { data: url, error } = useScreenshot(runId, file);

  return (
    <div>
      <h3 className="font-semibold">Screenshot</h3>
      {error ? <p className="mt-1 text-muted-foreground">The screenshot isn’t available. They are uploaded when the run ends. ({getErrorMessage(error)})</p> : !url ? <Skeleton className="mt-1 h-48" /> : (
        <a href={url} target="_blank" rel="noreferrer" className="mt-1 block overflow-hidden rounded-md border">
          {/* A short-lived signed link: next/image could not cache it. */}
          <img src={url} alt={`The page when “${name}” was checked`} className="w-full" />
        </a>
      )}
    </div>
  );
}
