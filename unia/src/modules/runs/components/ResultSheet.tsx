'use client';

import type { ReactNode } from 'react';

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CheckStatusLabel } from '@/modules/runs/components/CheckStatusLabel';
import { Screenshot } from '@/modules/runs/components/Screenshot';
import { KINDS, moduleName } from '@/modules/runs/constants';
import type { CheckResult } from '@/modules/runs/types';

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
