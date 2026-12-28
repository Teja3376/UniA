import { createContext, useContext } from 'react';

import type { Role, Workspace } from '@/modules/workspace/types';

interface WorkspaceValue {
  workspace: Workspace;
  workspaces: Workspace[];
  select: (id: string) => void;
  can: (role: Role) => boolean;
}

const STORAGE_KEY = 'unia.workspace';

export const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function rememberWorkspace(id: string): void {
  window.localStorage.setItem(STORAGE_KEY, id);
}

export const rememberedWorkspace = (): string | null => (typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEY));

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace needs WorkspaceProvider');
  return value;
}
