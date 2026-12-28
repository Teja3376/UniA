import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import { ACTIVE_STATES, type RunStatus } from '../types';
import { runKeys } from './keys';

// Polls once a second while a run is active, otherwise stays put.
export default function useRunStatus() {
  return useQuery({
    queryKey: runKeys.current(),
    queryFn: async (): Promise<RunStatus> => (await api.get<RunStatus>('/runs/current')).data,
    refetchInterval: (query) => (query.state.data && ACTIVE_STATES.includes(query.state.data.state) ? 1000 : false),
    staleTime: 0,
  });
}

export { useRunStatus };
