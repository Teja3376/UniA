import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { AuditEvent } from '@/modules/settings/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useAuditEvents() {
  const { workspace } = useWorkspace();
  return useQuery({ queryKey: ['audit', workspace.id], queryFn: () => get<AuditEvent[]>(`/organizations/${workspace.id}/audit`) });
}
