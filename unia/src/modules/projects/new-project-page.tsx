'use client';

import { useRouter } from 'next/navigation';

import { PageHeader, Panel } from '@/components/page';
import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSave } from '@/hooks/use-save';
import { api } from '@/lib/http-client';
import { useWorkspace } from '@/modules/workspace/workspace';
import { EnvironmentFields, readEnvironment } from './environment-form';

export default function NewProjectPage() {
  const router = useRouter();
  const { workspace } = useWorkspace();
  const create = useSave(
    async (input: object) => (await api.post<{ id: string; environments: { id: string }[] }>(`/organizations/${workspace.id}/projects`, input)).data,
    { done: 'Project created', inlineError: true, onSuccess: ({ environments }) => router.push(`/runs/new?environment=${environments[0].id}`) },
  );
  return (
    <>
      <PageHeader title="New project" parents={[{ href: '/projects', label: 'Projects' }]} description="Say what to test and what UniA is allowed to do there. Next, you choose the checks for the first run." />
      <Panel className="max-w-2xl p-5">
        <form
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate({ name: new FormData(event.currentTarget).get('name'), environment: readEnvironment(event, false) });
          }}
        >
          <FieldGroup><Field><FieldLabel htmlFor="name">Project name</FieldLabel><Input id="name" name="name" maxLength={100} required autoFocus /></Field></FieldGroup>
          <EnvironmentFields />
          <FormError error={create.error} />
          <div><Button type="submit" loading={create.isPending}>Create project</Button></div>
        </form>
      </Panel>
    </>
  );
}
