'use client';

import { ListChecks } from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { RunsTable } from '@/modules/runs/components/RunsTable';
import { useRuns } from '@/modules/runs/hooks/useRuns';

export function ProjectRunsTab({ projectId }: { projectId: string }) {
  const { data, error, refetch } = useRuns({ projectId, limit: 25 });

  if (!data) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  if (data.items.length === 0) return <EmptyState icon={ListChecks} title="No runs yet">Start a run to map this site and check its pages.</EmptyState>;

  return (
    <>
      <Panel><RunsTable runs={data.items} showProject={false} /></Panel>
      {data.total > data.items.length && <Button asChild variant="link" className="mt-2 px-0"><Link href={`/runs?project=${projectId}`}>All {data.total} runs</Link></Button>}
    </>
  );
}
