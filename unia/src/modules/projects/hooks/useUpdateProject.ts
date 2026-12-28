import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useUpdateProject = (id: string) =>
  useSave((changes: object) => api.patch(`/projects/${id}`, changes), { done: 'Project saved', inlineError: true });
