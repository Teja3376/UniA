import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';
import type { Role } from '@/modules/workspace/types';

export function useChangeRole() {
  const { workspace } = useWorkspace();
  return useSave(
    ({ userId, role }: { userId: string; role: Role }) => api.patch(`/organizations/${workspace.id}/members/${encodeURIComponent(userId)}`, { role }),
    { done: 'Role changed' },
  );
}
