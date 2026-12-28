'use client';

import { useState, type ReactNode } from 'react';

import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { atLeast } from '@/modules/workspace/constants';
import { rememberedWorkspace, rememberWorkspace, WorkspaceContext } from '@/modules/workspace/hooks/useWorkspace';
import { useWorkspaces } from '@/modules/workspace/hooks/useWorkspaces';
import type { Role } from '@/modules/workspace/types';

// Loads the workspaces this person belongs to. The server checks every request; `can` only hides buttons.
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState(rememberedWorkspace);
  const { data, error, refetch } = useWorkspaces();

  if (!data) return <div className="p-6">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />}</div>;

  const workspace = data.find((w) => w.id === selected) ?? data[0];
  const value = {
    workspace,
    workspaces: data,
    select: (id: string) => {
      rememberWorkspace(id);
      setSelected(id);
    },
    can: (role: Role) => atLeast(workspace.role, role),
  };
  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}
