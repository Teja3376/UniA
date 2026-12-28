import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { StartRun } from '@/modules/runs/types';

export const useStartRun = (onSuccess: (run: { id: string }) => void, inlineError = false) =>
  useSave(async (input: StartRun) => (await api.post<{ id: string }>('/runs', input)).data, { onSuccess, inlineError });
