import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { ProjectListItem } from '@/modules/projects/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useProjects(archived = false) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: ['projects', workspace.id, archived],
    queryFn: () => get<ProjectListItem[]>(`/organizations/${workspace.id}/projects`, { archived }),
  });
}
