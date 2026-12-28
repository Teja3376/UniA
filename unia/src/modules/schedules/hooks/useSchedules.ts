import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Schedule } from '@/modules/schedules/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useSchedules() {
  const { workspace } = useWorkspace();
  return useQuery({ queryKey: ['schedules', workspace.id], queryFn: () => get<Schedule[]>(`/organizations/${workspace.id}/schedules`) });
}
