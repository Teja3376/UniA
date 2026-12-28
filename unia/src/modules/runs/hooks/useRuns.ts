import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import { isActive } from '@/modules/runs/constants';
import type { Page, RunListItem, RunState } from '@/modules/runs/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useRuns(filter: { projectId?: string; suiteId?: string; state?: RunState; page?: number; limit?: number }) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: ['runs', workspace.id, filter],
    queryFn: () => get<Page<RunListItem>>(`/organizations/${workspace.id}/runs`, filter),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.items.some((run) => isActive(run.state)) ? 4_000 : false),
  });
}
