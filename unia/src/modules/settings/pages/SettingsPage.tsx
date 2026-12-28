'use client';

import type { FormEvent } from 'react';

import { FormError } from '@/components/common/FormError';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ActivityPanel } from '@/modules/settings/components/ActivityPanel';
import { MembersPanel } from '@/modules/settings/components/MembersPanel';
import { useRenameWorkspace } from '@/modules/settings/hooks/useRenameWorkspace';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function SettingsPage() {
  const { workspace, can } = useWorkspace();
  const rename = useRenameWorkspace();

  function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    rename.mutate(String(new FormData(event.currentTarget).get('name')));
  }

  return (
    <>
      <PageHeader title="Workspace settings" />
      <div className="grid max-w-4xl gap-6">
        {can('admin') && (
          <Panel title="Name">
            <form className="flex flex-wrap items-end gap-3 p-4" onSubmit={handleRename}>
              <Field className="max-w-sm"><FieldLabel htmlFor="name">Workspace name</FieldLabel><Input id="name" name="name" defaultValue={workspace.name} maxLength={100} required /></Field>
              <Button type="submit" loading={rename.isPending}>Save changes</Button>
              <FormError error={rename.error} />
            </form>
          </Panel>
        )}
        <MembersPanel />
        {can('admin') && <ActivityPanel />}
      </div>
    </>
  );
}
