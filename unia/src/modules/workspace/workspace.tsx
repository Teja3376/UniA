'use client';

import { useQuery } from '@tanstack/react-query';
import { createContext, useContext, useState, type ReactNode } from 'react';

import { ErrorState, Loading } from '@/components/states';
import { get } from '@/lib/http-client';

export const ROLES = ['viewer', 'editor', 'admin', 'owner'] as const;
export type Role = (typeof ROLES)[number];

export interface Workspace {
  id: string;
  name: string;
  role: Role;
}

interface Value {
  workspace: Workspace;
  workspaces: Workspace[];
  select: (id: string) => void;
  can: (role: Role) => boolean;
}

const STORAGE_KEY = 'unia.workspace';
const Context = createContext<Value | null>(null);

export const atLeast = (role: Role, needed: Role): boolean => ROLES.indexOf(role) >= ROLES.indexOf(needed);

export function rememberWorkspace(id: string): void {
  window.localStorage.setItem(STORAGE_KEY, id);
}

// Loads the workspaces this person belongs to. The server checks every request; `can` only hides buttons.
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { data, error, refetch } = useQuery({ queryKey: ['workspaces'], queryFn: () => get<Workspace[]>('/organizations') });
  const [selected, setSelected] = useState(() => (typeof window === 'undefined' ? null : window.localStorage.getItem(STORAGE_KEY)));

  if (!data) return <div className="p-6">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />}</div>;
  const workspace = data.find((w) => w.id === selected) ?? data[0];
  const value: Value = {
    workspace,
    workspaces: data,
    select: (id) => {
      rememberWorkspace(id);
      setSelected(id);
    },
    can: (role) => atLeast(workspace.role, role),
  };
  return <Context value={value}>{children}</Context>;
}

export function useWorkspace(): Value {
  const value = useContext(Context);
  if (!value) throw new Error('useWorkspace needs WorkspaceProvider');
  return value;
}
