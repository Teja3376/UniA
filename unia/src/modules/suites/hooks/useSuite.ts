import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { SuiteDetail } from '@/modules/suites/types';

export const useSuite = (id: string) => useQuery({ queryKey: ['suite', id], queryFn: () => get<SuiteDetail>(`/suites/${id}`) });
