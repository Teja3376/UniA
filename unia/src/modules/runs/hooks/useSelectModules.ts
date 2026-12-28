import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useSelectModules = (runId: string) =>
  useSave((modules: string[]) => api.post(`/runs/${runId}/modules`, { modules }), { inlineError: true });
