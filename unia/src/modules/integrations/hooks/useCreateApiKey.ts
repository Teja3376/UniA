import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useCreateApiKey(onSuccess: () => void) {
  const { workspace } = useWorkspace();
  return useSave(async (name: string) => (await api.post<{ key: string }>(`/organizations/${workspace.id}/api-keys`, { name })).data, { inlineError: true, onSuccess });
}
