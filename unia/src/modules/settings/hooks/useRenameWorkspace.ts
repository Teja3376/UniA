import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useRenameWorkspace() {
  const { workspace } = useWorkspace();
  return useSave((name: string) => api.patch(`/organizations/${workspace.id}`, { name }), { done: 'Workspace saved', inlineError: true });
}
