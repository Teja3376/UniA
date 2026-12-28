import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { Workspace } from '@/modules/workspace/types';

export const useWorkspaces = () => useQuery({ queryKey: ['workspaces'], queryFn: () => get<Workspace[]>('/organizations') });
