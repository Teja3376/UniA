import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { PageEntry } from '@/modules/projects/types';

export const usePages = (environmentId: string | undefined) =>
  useQuery({ queryKey: ['pages', environmentId], queryFn: () => get<PageEntry[]>(`/environments/${environmentId}/pages`), enabled: Boolean(environmentId) });
