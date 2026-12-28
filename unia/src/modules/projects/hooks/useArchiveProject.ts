import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { Project } from '@/modules/projects/types';

export const useArchiveProject = (project: Project) =>
  useSave((archived: boolean) => api.patch(`/projects/${project.id}`, { archived }), { done: project.archivedAt ? 'Project restored' : 'Project archived' });
