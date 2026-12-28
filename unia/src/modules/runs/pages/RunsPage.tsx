'use client';

import { ListChecks } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Pager } from '@/components/common/Pager';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { useProjects } from '@/modules/projects/hooks/useProjects';
import { RunsTable } from '@/modules/runs/components/RunsTable';
import { useRuns } from '@/modules/runs/hooks/useRuns';
import type { RunState } from '@/modules/runs/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

const STATE_OPTIONS = [
  { value: 'all', label: 'Any state' }, { value: 'running', label: 'Running' }, { value: 'finished', label: 'Finished' },
  { value: 'failed', label: 'Stopped' }, { value: 'cancelled', label: 'Cancelled' },
] as const;

export function RunsPage() {
  const { can } = useWorkspace();
  const [projectId, setProjectId] = useState(useSearchParams().get('project') ?? 'all');
  const [state, setState] = useState<(typeof STATE_OPTIONS)[number]['value']>('all');
  const [page, setPage] = useState(1);
  const filtered = projectId !== 'all' || state !== 'all';
  const { data: projects } = useProjects();
  const { data, error, refetch } = useRuns({
    projectId: projectId === 'all' ? undefined : projectId, state: state === 'all' ? undefined : (state as RunState), page,
  });
  const start = can('editor') && <Button asChild><Link href="/runs/new">New run</Link></Button>;

  return (
    <>
      <PageHeader title="Test runs" actions={start} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Choice label="Project" className="w-full bg-card sm:w-60" value={projectId} onChange={(v) => { setProjectId(v); setPage(1); }}
          options={[{ value: 'all', label: 'All projects' }, ...(projects ?? []).map((p) => ({ value: p.id, label: p.name }))]} />
        <Choice label="State" className="w-full bg-card sm:w-44" value={state} onChange={(v) => { setState(v); setPage(1); }} options={STATE_OPTIONS} />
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
