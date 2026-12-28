'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/errors';
import { fileUrl, KINDS, type CheckResult } from './api';
import { CheckStatusLabel, moduleName } from './ui';

const CAUSES: Record<string, string> = {
  application: 'The site answered, but not as expected.',
  authentication: 'The site refused access. Check the sign-in details and what that account may see.',
  network: 'The browser could not reach an address the page needs.',
  timeout: 'The site did not answer in time. It may be slow or overloaded.',
  test: 'A saved step did not match. Either the site changed or the step is out of date.',
  inconclusive: 'UniA could not finish the check, so the site may be fine.',
};

export function ResultSheet({ runId, check, onClose }: { runId: string; check?: CheckResult; onClose: () => void }) {
  return (
    <Sheet open={Boolean(check)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {check && (
          <>
            <SheetHeader>
              <SheetTitle className="pr-8 text-lg break-words">{check.name}</SheetTitle>
              <SheetDescription className="break-all">{KINDS[check.kind].label} on {check.url}{check.viewport !== 'n/a' && `, ${check.viewport}px wide`}</SheetDescription>
            </SheetHeader>
            <div className="grid gap-5 px-4 pb-6 text-sm">
              <CheckStatusLabel status={check.status} />
              <Part title="Expected">{check.expected}</Part>
              <Part title="What happened">{check.actual}</Part>
              {check.classification && CAUSES[check.classification] && <Part title="Kind of problem">{CAUSES[check.classification]}</Part>}
              <Part title="Module">{moduleName(check.module)}</Part>
              {check.screenshot && <Screenshot runId={runId} file={check.screenshot} name={check.name} />}
              <Lines title="Failed requests on this page" lines={check.evidence?.requests} />
              <Lines title="Browser errors on this page" lines={check.evidence?.console} />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return <div><h3 className="font-semibold">{title}</h3><p className="mt-0.5 break-words whitespace-pre-wrap">{children}</p></div>;
}

function Lines({ title, lines }: { title: string; lines?: string[] }) {
  if (!lines?.length) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-1 grid gap-1 rounded-md bg-muted p-3">{lines.map((line, i) => <li key={i} className="break-all">{line}</li>)}</ul>
    </div>
  );
}

function Screenshot({ runId, file, name }: { runId: string; file: string; name: string }) {
  // Links last 5 minutes, so an old one is fetched again.
  const { data: url, error } = useQuery({ queryKey: ['shot', runId, file], queryFn: () => fileUrl(runId, file), staleTime: 240_000, gcTime: 240_000 });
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
