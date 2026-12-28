'use client';

import { FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Segmented } from '@/components/common/Segmented';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useProjects } from '@/modules/projects/hooks/useProjects';
import { LastRun } from '@/modules/runs/components/LastRun';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function ProjectsPage() {
  const [archived, setArchived] = useState(false);
  const [search, setSearch] = useState('');
  const { can } = useWorkspace();
  const { data, error, refetch } = useProjects(archived);
  const shown = data?.filter((p) => `${p.name} ${p.environments.map((e) => e.baseUrl).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()));
  const create = can('editor') && <Button asChild><Link href="/projects/new">New project</Link></Button>;

  return (
    <>
      <PageHeader title="Projects" description="A project is one website or app, with an environment for each place it runs." actions={create} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input type="search" aria-label="Search projects" placeholder="Search by name or address" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-card sm:w-72" />
        <Segmented label="Show" value={archived ? 'archived' : 'open'} onChange={(value) => setArchived(value === 'archived')} options={[{ value: 'open', label: 'Active' }, { value: 'archived', label: 'Archived' }]} />
      </div>
      {error ? <ErrorState error={error} retry={() => void refetch()} /> : !shown ? <Loading /> : shown.length === 0 ? (
        <EmptyState icon={FolderKanban} title={search ? 'No project matches' : archived ? 'Nothing archived' : 'No projects yet'} action={!search && !archived && create}>
          {search ? 'Try part of the name or address.' : archived ? 'Archived projects keep their history and appear here.' : 'Add the first website you want to test.'}
        </EmptyState>
      ) : (
        <Panel>
          <Table>
            <TableHeader><TableRow><TableHead className="pl-4">Project</TableHead><TableHead className="hidden md:table-cell">Environments</TableHead><TableHead className="pr-4">Last run</TableHead></TableRow></TableHeader>
            <TableBody>
              {shown.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="max-w-72 pl-4 whitespace-normal">
                    <Link href={`/projects/${project.id}`} className="font-semibold underline-offset-4 hover:underline">{project.name}</Link>
                    {project.description && <p className="line-clamp-1 text-muted-foreground">{project.description}</p>}
                  </TableCell>
                  <TableCell className="hidden max-w-96 md:table-cell">
                    {project.environments.map((e) => <div key={e.id} className="truncate">{e.name} <span className="text-muted-foreground">{e.baseUrl}</span></div>)}
                  </TableCell>
                  <TableCell className="pr-4"><LastRun run={project.lastRun} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
    </>
  );
}
