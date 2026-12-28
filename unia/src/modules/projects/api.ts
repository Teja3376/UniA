import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { RunState } from '@/modules/runs/api';
import { useWorkspace, type Role } from '@/modules/workspace/workspace';

export type EnvironmentType = 'development' | 'staging' | 'production';
export type Safety = 'inspect' | 'interactive';

export interface Environment {
  id: string; projectId: string; name: string; type: EnvironmentType; baseUrl: string; safety: Safety; excludedPaths: string[];
  maxPages: number; maxDepth: number; hasLogin: boolean; authorizedBy: string; authorizedAt: string;
}
export interface LastRunInfo { id: string; state: RunState; passed: number; failed: number; skipped: number; createdAt: string }
export interface ProjectListItem {
  id: string; name: string; description: string; archivedAt: string | null; lastRun: LastRunInfo | null;
  environments: Pick<Environment, 'id' | 'name' | 'type' | 'baseUrl'>[];
}
export interface Project {
  id: string; name: string; description: string; archivedAt: string | null; organizationId: string; role: Role; environments: Environment[];
}
export interface PageEntry { id: string; path: string; title: string; module: string; excluded: boolean; lastSeenAt: string }

export const ENVIRONMENT_TYPES = [
  { value: 'development', label: 'Development' }, { value: 'staging', label: 'Staging' }, { value: 'production', label: 'Production' },
] as const satisfies readonly { value: EnvironmentType; label: string }[];

export function useProjects(archived = false) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: ['projects', workspace.id, archived],
    queryFn: () => get<ProjectListItem[]>(`/organizations/${workspace.id}/projects`, { archived }),
  });
}

export const useProject = (id: string | undefined) =>
  useQuery({ queryKey: ['project', id], queryFn: () => get<Project>(`/projects/${id}`), enabled: Boolean(id) });

export const usePages = (environmentId: string | undefined) =>
  useQuery({ queryKey: ['pages', environmentId], queryFn: () => get<PageEntry[]>(`/environments/${environmentId}/pages`), enabled: Boolean(environmentId) });
