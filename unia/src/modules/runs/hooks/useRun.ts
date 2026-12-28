import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import { ACTIVE_STATES, type RunSummary } from '../types';
import { runKeys } from './keys';

// Refreshes every 2s while the run is still going.
export default function useRun(id: string) {
  return useQuery({
    queryKey: runKeys.detail(id),
    queryFn: async (): Promise<RunSummary> => (await api.get<RunSummary>(`/runs/${id}`)).data,
    refetchInterval: (query) => (query.state.data && ACTIVE_STATES.includes(query.state.data.state) ? 2000 : false),
  });
}

export { useRun };
