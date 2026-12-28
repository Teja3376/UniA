import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';
import type { Role } from '@/modules/workspace/types';

export function useCreateInvitation() {
  const { workspace } = useWorkspace();
  return useSave(
    async (role: Role) => (await api.post<{ token: string; expiresAt: string }>(`/organizations/${workspace.id}/invitations`, { role })).data,
    { inlineError: true },
  );
}
