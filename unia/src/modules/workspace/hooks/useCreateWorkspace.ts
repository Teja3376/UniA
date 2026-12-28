import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { Workspace } from '@/modules/workspace/types';

export const useCreateWorkspace = (onSuccess: (workspace: Workspace) => void) =>
  useSave(async (name: string) => (await api.post<Workspace>('/organizations', { name })).data, { done: 'Workspace created', inlineError: true, onSuccess });
