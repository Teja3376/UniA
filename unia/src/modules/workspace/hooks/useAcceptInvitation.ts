import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { Workspace } from '@/modules/workspace/types';

export const useAcceptInvitation = (onSuccess: (workspace: Workspace) => void) =>
  useSave(async (token: string) => (await api.post<Workspace>('/invitations/accept', { token })).data, { inlineError: true, onSuccess });
