'use client';

import { Building2, Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useCreateWorkspace } from '@/modules/workspace/hooks/useCreateWorkspace';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function WorkspaceSwitcher() {
  const { workspace, workspaces, select } = useWorkspace();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const create = useCreateWorkspace((created) => {
    setCreating(false);
    setName('');
    handleOpen(created.id);
  });

  const handleOpen = (id: string) => {
    select(id);
    router.push('/');
  };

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
            <DropdownMenuItem key={w.id} onSelect={() => handleOpen(w.id)}>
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
          <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); create.mutate(name); }}>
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
