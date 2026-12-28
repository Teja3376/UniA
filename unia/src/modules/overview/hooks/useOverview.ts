import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Overview } from '@/modules/overview/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useOverview(days: string) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: ['overview', workspace.id, days],
    queryFn: () => get<Overview>(`/organizations/${workspace.id}/overview`, { days }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
}
