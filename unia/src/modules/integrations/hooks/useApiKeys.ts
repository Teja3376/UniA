import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { ApiKey } from '@/modules/integrations/types';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function useApiKeys() {
  const { workspace } = useWorkspace();
  return useQuery({ queryKey: ['api-keys', workspace.id], queryFn: () => get<ApiKey[]>(`/organizations/${workspace.id}/api-keys`) });
}
