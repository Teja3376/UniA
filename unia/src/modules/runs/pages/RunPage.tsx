'use client';

import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { RunView } from '@/modules/runs/components/RunView';
import { useRun } from '@/modules/runs/hooks/useRun';

export function RunPage({ id }: { id: string }) {
  const { data: run, error, refetch } = useRun(id);

  if (!run) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;

  return <RunView run={run} offline={Boolean(error)} />;
}
