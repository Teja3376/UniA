'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { PageHeader } from '@/components/layout/PageHeader';
import { NavigationTabs } from '@/components/navigation/NavigationTabs';
import { Button } from '@/components/ui/button';
import { EnvironmentsTab } from '@/modules/projects/components/EnvironmentsTab';
import { ProjectRunsTab } from '@/modules/projects/components/ProjectRunsTab';
import { ProjectSettingsTab } from '@/modules/projects/components/ProjectSettingsTab';
import { SiteMapTab } from '@/modules/projects/components/SiteMapTab';
import { useProject } from '@/modules/projects/hooks/useProject';
import { SuitesTab } from '@/modules/suites/components/SuitesTab';
import { atLeast } from '@/modules/workspace/constants';

const TABS = [
  { value: 'runs', label: 'Runs' }, { value: 'map', label: 'Site map' }, { value: 'suites', label: 'Test suites' },
  { value: 'environments', label: 'Environments' }, { value: 'settings', label: 'Settings' },
];

export function ProjectPage({ id }: { id: string }) {
  const wanted = useSearchParams().get('tab');
  const tab = TABS.some((t) => t.value === wanted) ? wanted! : 'runs';
  const { data: project, error, refetch } = useProject(id);

  if (!project) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  const editable = atLeast(project.role, 'editor') && !project.archivedAt;

  return (
    <>
      <PageHeader
        title={project.name}
        parents={[{ href: '/projects', label: 'Projects' }]}
        description={project.archivedAt ? 'Archived. Its history stays readable, and nothing new can run.' : project.description}
        actions={editable && project.environments[0] && <Button asChild><Link href={`/runs/new?environment=${project.environments[0].id}`}>New run</Link></Button>}
      />
      <NavigationTabs label="Project sections" active={tab} items={TABS.map((t) => ({ ...t, href: `/projects/${id}?tab=${t.value}` }))} />
      {tab === 'runs' && <ProjectRunsTab projectId={id} />}
      {tab === 'map' && <SiteMapTab project={project} editable={editable} />}
      {tab === 'suites' && <SuitesTab project={project} editable={editable} />}
      {tab === 'environments' && <EnvironmentsTab project={project} editable={editable} />}
      {tab === 'settings' && <ProjectSettingsTab project={project} editable={editable} />}
    </>
  );
}
