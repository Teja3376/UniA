import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Member } from '@/modules/settings/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useMembers() {
  const { workspace } = useWorkspace();
  return useQuery({ queryKey: ['members', workspace.id], queryFn: () => get<Member[]>(`/organizations/${workspace.id}/members`) });
}
