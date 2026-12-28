'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Fragment, type ReactNode } from 'react';

import { ShellFrame } from '@/components/layout/ShellFrame';
import { ProfileMenu } from '@/components/navigation/ProfileMenu';
import { authClient } from '@/lib/auth-client';
import { AuthGate } from '@/modules/auth/components/AuthGate';
import { WorkspaceProvider } from '@/modules/workspace/components/WorkspaceProvider';
import { WorkspaceSwitcher } from '@/modules/workspace/components/WorkspaceSwitcher';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <WorkspaceProvider><WorkspaceShell>{children}</WorkspaceShell></WorkspaceProvider>
    </AuthGate>
  );
}

function WorkspaceShell({ children }: { children: ReactNode }) {
  const { workspace, can } = useWorkspace();
  const { data: session } = authClient.useSession();
  const client = useQueryClient();

  async function handleSignOut() {
    await authClient.signOut();
    client.clear();
  }

  return (
    <ShellFrame canRun={can('editor')} context={<WorkspaceSwitcher />} profile={<ProfileMenu email={session?.user.email ?? ''} onSignOut={() => void handleSignOut()} />}>
      {/* Switching workspace starts the screen again, so nothing from the last one stays on it. */}
      <Fragment key={workspace.id}>{children}</Fragment>
    </ShellFrame>
  );
}
