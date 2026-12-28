import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import { isActive } from '@/modules/runs/constants';
import type { Run } from '@/modules/runs/types';

export const useRun = (id: string) =>
  useQuery({
    queryKey: ['run', id],
    queryFn: () => get<Run>(`/runs/${id}`),
    // Keeps asking after a failed request, so the page recovers by itself.
    refetchInterval: (query) => (query.state.data && !isActive(query.state.data.state) ? false : 1_500),
  });
