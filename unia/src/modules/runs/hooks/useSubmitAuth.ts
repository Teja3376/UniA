import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import type { AuthRequest, RunStatus } from '../types';
import { runKeys } from './keys';

// Sends the sign-in details or code to the waiting run. Nothing is kept in the cache.
export default function useSubmitAuth() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AuthRequest): Promise<RunStatus> =>
      (await api.post<RunStatus>('/runs/current/auth', input)).data,
    onSuccess: (status) => queryClient.setQueryData(runKeys.current(), status),
  });
}

export { useSubmitAuth };
