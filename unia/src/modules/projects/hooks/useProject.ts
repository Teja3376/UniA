import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Project } from '@/modules/projects/types';

export const useProject = (id: string | undefined) =>
  useQuery({ queryKey: ['project', id], queryFn: () => get<Project>(`/projects/${id}`), enabled: Boolean(id) });
