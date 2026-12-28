import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import type { CheckStatus, ResultPage } from '../types';
import { runKeys } from './keys';

export default function useRunResults(id: string, filter: { status?: CheckStatus; module?: string }, enabled = true) {
  return useQuery({
    queryKey: runKeys.results(id, filter),
    queryFn: async (): Promise<ResultPage> =>
      (await api.get<ResultPage>(`/runs/${id}/results`, { params: { ...filter, limit: 500 } })).data,
    enabled,
  });
}

export { useRunResults };
