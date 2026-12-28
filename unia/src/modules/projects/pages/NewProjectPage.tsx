'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';

import { FormError } from '@/components/common/FormError';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { EnvironmentFields } from '@/modules/projects/components/EnvironmentFields';
import { useCreateProject } from '@/modules/projects/hooks/useCreateProject';
import { readEnvironment } from '@/modules/projects/utils/readEnvironment';

export function NewProjectPage() {
  const router = useRouter();
  const create = useCreateProject(({ environments }) => router.push(`/runs/new?environment=${environments[0].id}`));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate({ name: new FormData(event.currentTarget).get('name'), environment: readEnvironment(event, false) });
  }

  return (
    <>
      <PageHeader title="New project" parents={[{ href: '/projects', label: 'Projects' }]} description="Say what to test and what UniA is allowed to do there. Next, you choose the checks for the first run." />
      <Panel className="max-w-2xl p-5">
        <form className="grid gap-6" onSubmit={handleSubmit}>
          <FieldGroup><Field><FieldLabel htmlFor="name">Project name</FieldLabel><Input id="name" name="name" maxLength={100} required autoFocus /></Field></FieldGroup>
          <EnvironmentFields />
          <FormError error={create.error} />
          <div><Button type="submit" loading={create.isPending}>Create project</Button></div>
        </form>
      </Panel>
    </>
  );
}
