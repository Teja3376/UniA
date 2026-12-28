import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import type { RunStatus } from '../types';
import { runKeys } from './keys';

export default function useSelectModules() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (modules: string[]): Promise<RunStatus> =>
      (await api.post<RunStatus>('/runs/current/modules', { modules })).data,
    onSuccess: (status) => queryClient.setQueryData(runKeys.current(), status),
  });
}

export { useSelectModules };
