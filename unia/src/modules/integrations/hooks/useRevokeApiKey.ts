import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useRevokeApiKey() {
  const { workspace } = useWorkspace();
  return useSave((id: string) => api.delete(`/organizations/${workspace.id}/api-keys/${id}`), { done: 'Key revoked' });
}
