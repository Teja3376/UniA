import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useRemoveMember() {
  const { workspace } = useWorkspace();
  return useSave((userId: string) => api.delete(`/organizations/${workspace.id}/members/${encodeURIComponent(userId)}`), { done: 'Member removed' });
}
