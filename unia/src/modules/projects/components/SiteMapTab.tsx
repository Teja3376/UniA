'use client';

import { Map as MapIcon } from 'lucide-react';
import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, plural } from '@/lib/format';
import { ModuleInput } from '@/modules/projects/components/ModuleInput';
import { usePages } from '@/modules/projects/hooks/usePages';
import { useUpdatePage } from '@/modules/projects/hooks/useUpdatePage';
import type { Project } from '@/modules/projects/types';
import { moduleName } from '@/modules/runs/constants';

export function SiteMapTab({ project, editable }: { project: Project; editable: boolean }) {
  const [environmentId, setEnvironmentId] = useState(project.environments[0]?.id);
  const { data: pages, error, refetch } = usePages(environmentId);
  const update = useUpdatePage();
  const modules = [...new Set(pages?.map((p) => p.module))];

  return (
    <div className="grid gap-4">
      <Choice label="Environment" className="w-full bg-card sm:w-72" value={environmentId} onChange={setEnvironmentId} options={project.environments.map((e) => ({ value: e.id, label: e.name }))} />
      {!pages ? (error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />) : pages.length === 0 ? (
        <EmptyState icon={MapIcon} title="No map yet">The first run finds the pages of this site and groups them into modules.</EmptyState>
      ) : (
        <>
          <p className="max-w-[75ch] text-sm text-muted-foreground">
            {plural(pages.length, 'page')} in {plural(modules.length, 'module')}. Switch a page off to leave it out of future runs, or move it to another module.
          </p>
          <datalist id="module-names">{modules.map((m) => <option key={m} value={m} />)}</datalist>
          <Panel>
            <Table>
              <TableHeader><TableRow><TableHead className="pl-4">Page</TableHead><TableHead className="hidden md:table-cell">Last seen</TableHead><TableHead>Module</TableHead><TableHead className="pr-4">Test it</TableHead></TableRow></TableHeader>
              {modules.map((name) => (
                <TableBody key={name} className="border-t">
                  <TableRow className="bg-muted hover:bg-muted"><th scope="rowgroup" colSpan={4} className="px-4 py-2 text-left font-semibold">{moduleName(name)}</th></TableRow>
                  {pages.filter((p) => p.module === name).map((page) => (
                    <TableRow key={page.id}>
                      <TableCell className="max-w-96 pl-4 whitespace-normal">
                        <div className="font-medium break-all">{page.path}</div>
                        {page.title && page.title !== page.path && <div className="text-muted-foreground">{page.title}</div>}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{formatDate(page.lastSeenAt)}</TableCell>
                      <TableCell><ModuleInput key={page.module} page={page} disabled={!editable} onSave={(module) => update.mutate({ id: page.id, module })} /></TableCell>
                      <TableCell className="pr-4">
                        <Switch aria-label={`Test ${page.path}`} checked={!page.excluded} disabled={!editable || update.isPending} onCheckedChange={(on) => update.mutate({ id: page.id, excluded: !on })} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              ))}
            </Table>
          </Panel>
        </>
      )}
    </div>
  );
}
