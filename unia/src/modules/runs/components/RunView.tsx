'use client';

import { TriangleAlert, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/format';
import { CheckStrip } from '@/modules/runs/components/CheckStrip';
import { Counts } from '@/modules/runs/components/Counts';
import { PausePanel } from '@/modules/runs/components/PausePanel';
import { RunActions } from '@/modules/runs/components/RunActions';
import { RunChanges } from '@/modules/runs/components/RunChanges';
import { RunDetails } from '@/modules/runs/components/RunDetails';
import { RunProgress } from '@/modules/runs/components/RunProgress';
import { RunResults } from '@/modules/runs/components/RunResults';
import { RunStateLabel } from '@/modules/runs/components/RunStateLabel';
import { isActive } from '@/modules/runs/constants';
import type { Run } from '@/modules/runs/types';
import { atLeast } from '@/modules/workspace/constants';

export function RunView({ run, offline }: { run: Run; offline: boolean }) {
  const [module, setModule] = useState<string>();
  const active = isActive(run.state);
  const waiting = run.state.startsWith('waiting_for_');
  const editable = atLeast(run.role, 'editor');
  const checked = run.passed + run.failed + run.skipped;

  return (
    <>
      <PageHeader
        title={<span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">{run.projectName}<span className="text-lg"><RunStateLabel state={run.state} failed={run.failed} /></span></span>}
        parents={[{ href: '/projects', label: 'Projects' }, { href: `/projects/${run.projectId}`, label: run.projectName }]}
        current={`Run from ${formatDate(run.createdAt)}`}
        description={<>{run.environmentName}{run.suiteName && `, suite ${run.suiteName}`}. <span className="break-all">{run.startUrl}</span></>}
        actions={<RunActions run={run} editable={editable} />}
      />
      <div className="grid gap-5">
        {offline && active && (
          <Alert><WifiOff aria-hidden /><AlertTitle>Connection lost</AlertTitle><AlertDescription>The run carries on. This page is trying to reconnect.</AlertDescription></Alert>
        )}
        {run.error && <Alert variant="destructive"><TriangleAlert aria-hidden /><AlertTitle>The run stopped early</AlertTitle><AlertDescription>{run.error}</AlertDescription></Alert>}
        {run.warning && <Alert><TriangleAlert aria-hidden /><AlertTitle>Finished with a problem</AlertTitle><AlertDescription>{run.warning}</AlertDescription></Alert>}
        <AnimatePresence initial={false}>
          {waiting && (
            <motion.div key={run.state} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              {editable ? <PausePanel run={run} /> : <p className="rounded-md bg-warning-soft p-4 text-warning">This run is waiting for an answer from an editor.</p>}
            </motion.div>
          )}
        </AnimatePresence>
        {active && !waiting && <RunProgress run={run} />}
        {checked > 0 && (
          <Panel title="Checks" actions={<span className="text-sm"><Counts {...run} /></span>}>
            <div className="px-2.5 py-3"><CheckStrip modules={run.moduleResults} selected={module} onSelect={setModule} /></div>
          </Panel>
        )}
        <Tabs defaultValue="results">
          <TabsList className="mb-3">
            <TabsTrigger value="results">Results</TabsTrigger>
            {run.state === 'finished' && <TabsTrigger value="changes">Changes</TabsTrigger>}
            <TabsTrigger value="setup">Setup</TabsTrigger>
          </TabsList>
          <TabsContent value="results"><RunResults run={run} module={module} onModule={setModule} /></TabsContent>
          <TabsContent value="changes"><RunChanges run={run} /></TabsContent>
          <TabsContent value="setup"><RunDetails run={run} /></TabsContent>
        </Tabs>
      </div>
    </>
  );
}
