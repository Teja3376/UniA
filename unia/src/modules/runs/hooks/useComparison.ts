import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Change } from '@/modules/runs/types';

export const useComparison = (id: string, base?: string) =>
  useQuery({
    queryKey: ['comparison', id, base],
    queryFn: () => get<{ base: { id: string; createdAt: string } | null; items: Change[] }>(`/runs/${id}/compare`, { with: base }),
  });
