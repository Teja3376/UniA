'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Fragment, useState, type ReactNode } from 'react';

import AuthGate from '@/components/auth-gate';
import { ProfileMenu, ShellFrame } from '@/components/shell-frame';
import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSave } from '@/hooks/use-save';
import { authClient } from '@/lib/auth-client';
import { api } from '@/lib/http-client';
import { useWorkspace, WorkspaceProvider, type Workspace as WorkspaceInfo } from '@/modules/workspace/workspace';

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <WorkspaceProvider><Workspace>{children}</Workspace></WorkspaceProvider>
    </AuthGate>
  );
}

function Workspace({ children }: { children: ReactNode }) {
  const { workspace, can } = useWorkspace();
  const { data: session } = authClient.useSession();
  const client = useQueryClient();
  async function signOut() {
    await authClient.signOut();
    client.clear();
  }
  return (
    <ShellFrame canRun={can('editor')} context={<WorkspaceSwitcher />} profile={<ProfileMenu email={session?.user.email ?? ''} onSignOut={() => void signOut()} />}>
      {/* Switching workspace starts the screen again, so nothing from the last one stays on it. */}
      <Fragment key={workspace.id}>{children}</Fragment>
    </ShellFrame>
  );
}

function WorkspaceSwitcher() {
  const { workspace, workspaces, select } = useWorkspace();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const open = (id: string) => {
    select(id);
    router.push('/');
  };
  const create = useSave(async () => (await api.post<WorkspaceInfo>('/organizations', { name })).data, {
    done: 'Workspace created',
    inlineError: true,
    onSuccess: ({ id }) => {
      setCreating(false);
      setName('');
      open(id);
    },
  });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" aria-label={`Workspace: ${workspace.name}`} className="min-w-0 shrink px-2.5" leadingIcon={<Building2 aria-hidden className="text-muted-foreground" />} trailingIcon={<ChevronsUpDown aria-hidden className="text-muted-foreground" />}>
            <span className="truncate">{workspace.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-60">
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          {workspaces.map((w) => (
            <DropdownMenuItem key={w.id} onSelect={() => open(w.id)}>
              <span className="truncate">{w.name}</span>
              {w.id === workspace.id && <Check aria-label="Current" className="ml-auto" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreating(true)}><Plus aria-hidden />New workspace</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>New workspace</DialogTitle></DialogHeader>
          <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
            <Field>
              <FieldLabel htmlFor="workspace-name">Name</FieldLabel>
              <Input id="workspace-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
            </Field>
            <FormError error={create.error} />
            <DialogFooter><Button type="submit" loading={create.isPending}>Create workspace</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
