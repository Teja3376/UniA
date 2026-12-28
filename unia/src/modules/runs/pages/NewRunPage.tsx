'use client';

import { FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { useProject } from '@/modules/projects/hooks/useProject';
import { useProjects } from '@/modules/projects/hooks/useProjects';
import { RunSetupForm } from '@/modules/runs/components/RunSetupForm';
import { useSuites } from '@/modules/suites/hooks/useSuites';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function NewRunPage() {
  const params = useSearchParams();
  const { can } = useWorkspace();
  const [environmentId, setEnvironmentId] = useState(params.get('environment') ?? '');
  const { data: projects, error, refetch } = useProjects();
  const options = (projects ?? []).flatMap((p) => p.environments.map((e) => ({ value: e.id, label: `${p.name}: ${e.name}`, projectId: p.id })));
  const chosen = options.find((o) => o.value === environmentId) ?? options[0];
  const { data: project } = useProject(chosen?.projectId);
  const { data: suites } = useSuites(chosen?.projectId);
  const environment = project?.environments.find((e) => e.id === chosen?.value);

  if (!projects) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  if (!can('editor')) return <EmptyState icon={FolderKanban} title="You can look, not run">Ask an owner of this workspace for the editor role to start runs.</EmptyState>;
  if (!chosen) {
    return <EmptyState icon={FolderKanban} title="Add a project first" action={<Button asChild><Link href="/projects/new">New project</Link></Button>}>A run needs a website to test.</EmptyState>;
  }

  return (
    <>
      <PageHeader title="New run" />
      <Field className="mb-6 max-w-md">
        <FieldLabel htmlFor="environment">Where to run</FieldLabel>
        <Choice id="environment" className="w-full bg-card" value={chosen.value} onChange={setEnvironmentId} options={options} />
      </Field>
      {environment && suites ? <RunSetupForm key={environment.id} environment={environment} suites={suites} initialSuite={params.get('suite')} /> : <Loading />}
    </>
  );
}
