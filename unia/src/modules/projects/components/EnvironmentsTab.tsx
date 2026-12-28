'use client';

import type { ReactNode } from 'react';

import { Confirm } from '@/components/common/Confirm';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { formatDate, plural } from '@/lib/format';
import { EnvironmentDialog } from '@/modules/projects/components/EnvironmentDialog';
import { LoginDialog } from '@/modules/projects/components/LoginDialog';
import { ENVIRONMENT_TYPES } from '@/modules/projects/constants';
import { useDeleteEnvironment } from '@/modules/projects/hooks/useDeleteEnvironment';
import type { Project } from '@/modules/projects/types';
import { atLeast } from '@/modules/workspace/constants';

export function EnvironmentsTab({ project, editable }: { project: Project; editable: boolean }) {
  const remove = useDeleteEnvironment();

  return (
    <div className="grid gap-4">
      {editable && <div><EnvironmentDialog project={project} trigger={<Button variant="secondary">Add environment</Button>} /></div>}
      {project.environments.map((environment) => (
        <Panel
          key={environment.id}
          title={environment.name}
          actions={editable && (
            <div className="flex flex-wrap gap-2">
              <LoginDialog environment={environment} />
              <EnvironmentDialog project={project} environment={environment} trigger={<Button size="sm" variant="secondary">Edit</Button>} />
              {atLeast(project.role, 'admin') && project.environments.length > 1 && (
                <Confirm trigger={<Button size="sm" variant="destructive">Delete</Button>} title={`Delete ${environment.name}?`} action="Delete environment" onConfirm={() => remove.mutate(environment.id)}>
                  Its map, saved sign-in and schedules go too. Environments that have run history can’t be deleted.
                </Confirm>
              )}
            </div>
          )}
        >
          <dl className="grid gap-x-8 gap-y-3 p-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
            <Fact label="Address"><span className="break-all">{environment.baseUrl}</span></Fact>
            <Fact label="Kind">{ENVIRONMENT_TYPES.find((t) => t.value === environment.type)?.label}</Fact>
            <Fact label="UniA may">{environment.safety === 'interactive' ? 'Look, type and click' : 'Only look (safe inspection)'}</Fact>
            <Fact label="Limits">{plural(environment.maxPages, 'page')}, {plural(environment.maxDepth, 'click')} deep</Fact>
            <Fact label="Left out">{environment.excludedPaths.length > 0 ? environment.excludedPaths.join(', ') : 'Nothing'}</Fact>
            <Fact label="Saved sign-in">{environment.hasLogin ? 'Yes, encrypted' : 'None: a run asks when it needs one'}</Fact>
            <Fact label="Permission to test">{environment.authorizedBy}, {formatDate(environment.authorizedAt)}</Fact>
          </dl>
        </Panel>
      ))}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-muted-foreground">{label}</dt><dd>{children}</dd></div>;
}
