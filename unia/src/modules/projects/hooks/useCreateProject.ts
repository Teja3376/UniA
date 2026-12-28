import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useCreateProject(onSuccess: (project: { id: string; environments: { id: string }[] }) => void) {
  const { workspace } = useWorkspace();
  return useSave(
    async (input: object) => (await api.post<{ id: string; environments: { id: string }[] }>(`/organizations/${workspace.id}/projects`, input)).data,
    { done: 'Project created', inlineError: true, onSuccess },
  );
}
