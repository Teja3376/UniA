import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Suite } from '@/modules/suites/types';

export const useSuites = (projectId: string | undefined) =>
  useQuery({ queryKey: ['suites', projectId], queryFn: () => get<Suite[]>(`/projects/${projectId}/suites`), enabled: Boolean(projectId) });
