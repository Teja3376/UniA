'use client';

import { FolderKanban } from 'lucide-react';
import type { FormEvent } from 'react';

import { Confirm } from '@/components/common/Confirm';
import { FormError } from '@/components/common/FormError';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useArchiveProject } from '@/modules/projects/hooks/useArchiveProject';
import { useUpdateProject } from '@/modules/projects/hooks/useUpdateProject';
import type { Project } from '@/modules/projects/types';
import { atLeast } from '@/modules/workspace/constants';

export function ProjectSettingsTab({ project, editable }: { project: Project; editable: boolean }) {
  const save = useUpdateProject(project.id);
  const archive = useArchiveProject(project);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <div className="grid max-w-2xl gap-6">
      <Panel className="p-5">
        <form className="grid gap-5" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field><FieldLabel htmlFor="name">Name</FieldLabel><Input id="name" name="name" defaultValue={project.name} maxLength={100} required disabled={!editable} /></Field>
            <Field><FieldLabel htmlFor="description">Description</FieldLabel><Textarea id="description" name="description" defaultValue={project.description} maxLength={1000} disabled={!editable} /></Field>
          </FieldGroup>
          <FormError error={save.error} />
          {editable && <div><Button type="submit" loading={save.isPending}>Save changes</Button></div>}
        </form>
      </Panel>
      {atLeast(project.role, 'admin') && (project.archivedAt ? (
        <div><Button variant="secondary" loading={archive.isPending} leadingIcon={<FolderKanban aria-hidden />} onClick={() => archive.mutate(false)}>Restore project</Button></div>
      ) : (
        <div>
          <Confirm trigger={<Button variant="destructive">Archive project</Button>} title={`Archive ${project.name}?`} action="Archive project" onConfirm={() => archive.mutate(true)}>
            Its schedules stop and nothing new can run. Results stay, and you can restore it later.
          </Confirm>
        </div>
      ))}
    </div>
  );
}
