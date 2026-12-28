import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/http-client';
import type { ApplicationsOverview } from '../types';
import { applicationKeys } from './keys';

export default function useApplications() {
  return useQuery({
    queryKey: applicationKeys.list(),
    queryFn: async (): Promise<ApplicationsOverview> => (await api.get<ApplicationsOverview>('/applications')).data,
  });
}

export { useApplications };
