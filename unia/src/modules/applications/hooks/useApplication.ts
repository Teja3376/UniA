import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import type { ApplicationDetail } from '../types';
import { applicationKeys } from './keys';

export default function useApplication(id: string) {
  return useQuery({
    queryKey: applicationKeys.detail(id),
    queryFn: async (): Promise<ApplicationDetail> => (await api.get<ApplicationDetail>(`/applications/${id}`)).data,
  });
}

export { useApplication };
