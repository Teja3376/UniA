import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import type { RunRequest, RunStatus } from '../types';
import { runKeys } from './keys';

export default function useStartRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: RunRequest): Promise<RunStatus> => (await api.post<RunStatus>('/runs', input)).data,
    onSuccess: (status) => queryClient.setQueryData(runKeys.current(), status),
  });
}

export { useStartRun };
