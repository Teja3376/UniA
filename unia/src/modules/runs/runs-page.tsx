'use client';

import { ListChecks } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Choice } from '@/components/choice';
import { PageHeader, Panel } from '@/components/page';
import { Pager } from '@/components/pager';
import { EmptyState, ErrorState, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useProjects } from '@/modules/projects/api';
import { useWorkspace } from '@/modules/workspace/workspace';
import { useRuns, type RunState } from './api';
import { RunsTable } from './ui';

const STATES = [
  { value: 'all', label: 'Any state' }, { value: 'running', label: 'Running' }, { value: 'finished', label: 'Finished' },
  { value: 'failed', label: 'Stopped' }, { value: 'cancelled', label: 'Cancelled' },
] as const;

export default function RunsPage() {
  const { can } = useWorkspace();
  const [projectId, setProjectId] = useState(useSearchParams().get('project') ?? 'all');
  const [state, setState] = useState<(typeof STATES)[number]['value']>('all');
  const [page, setPage] = useState(1);
  const { data: projects } = useProjects();
  const filtered = projectId !== 'all' || state !== 'all';
  const { data, error, refetch } = useRuns({
    projectId: projectId === 'all' ? undefined : projectId, state: state === 'all' ? undefined : (state as RunState), page,
  });
  const start = can('editor') && <Button asChild><Link href="/runs/new">New run</Link></Button>;
  return (
    <>
      <PageHeader title="Runs" actions={start} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Choice label="Project" className="w-full bg-card sm:w-60" value={projectId} onChange={(v) => { setProjectId(v); setPage(1); }}
          options={[{ value: 'all', label: 'All projects' }, ...(projects ?? []).map((p) => ({ value: p.id, label: p.name }))]} />
        <Choice label="State" className="w-full bg-card sm:w-44" value={state} onChange={(v) => { setState(v); setPage(1); }} options={STATES} />
      </div>
      {error && !data ? <ErrorState error={error} retry={() => void refetch()} /> : !data ? <Loading /> : data.items.length === 0 ? (
        <EmptyState icon={ListChecks} title={filtered ? 'No runs match' : 'No runs yet'} action={!filtered && start}>
          {filtered ? 'Choose another project or state.' : 'A run maps a site, checks its pages and shows what failed.'}
        </EmptyState>
      ) : (
        <><Panel><RunsTable runs={data.items} /></Panel><Pager {...data} onChange={setPage} /></>
      )}
    </>
  );
}
