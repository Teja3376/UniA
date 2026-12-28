'use client';

import { FolderKanban, ListChecks, Map as MapIcon } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';

import { Choice } from '@/components/choice';
import { Confirm } from '@/components/confirm';
import { PageHeader, Panel } from '@/components/page';
import { EmptyState, ErrorState, FormError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useSave } from '@/hooks/use-save';
import { formatDate, plural } from '@/lib/format';
import { api } from '@/lib/http-client';
import { useRuns } from '@/modules/runs/api';
import { moduleName, RunsTable } from '@/modules/runs/ui';
import SuitesTab from '@/modules/suites/suites-tab';
import { atLeast } from '@/modules/workspace/workspace';
import { ENVIRONMENT_TYPES, usePages, useProject, type Environment, type PageEntry, type Project } from './api';
import { EnvironmentFields, readEnvironment } from './environment-form';

export default function ProjectPage({ id }: { id: string }) {
  const { data: project, error, refetch } = useProject(id);
  const [tab, setTab] = useState(useSearchParams().get('tab') ?? 'runs');
  if (!project) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  const editable = atLeast(project.role, 'editor') && !project.archivedAt;

  return (
    <>
      <PageHeader
        title={project.name}
        back={{ href: '/projects', label: 'Projects' }}
        description={project.archivedAt ? 'Archived. Its history stays readable, and nothing new can run.' : project.description}
        actions={editable && project.environments[0] && <Button asChild><Link href={`/runs/new?environment=${project.environments[0].id}`}>New run</Link></Button>}
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-3 max-w-full justify-start overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
          <TabsTrigger value="runs">Runs</TabsTrigger>
          <TabsTrigger value="map">Site map</TabsTrigger>
          <TabsTrigger value="suites">Test suites</TabsTrigger>
          <TabsTrigger value="environments">Environments</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="runs"><RunsTab projectId={id} /></TabsContent>
        <TabsContent value="map"><MapTab project={project} editable={editable} /></TabsContent>
        <TabsContent value="suites"><SuitesTab project={project} editable={editable} /></TabsContent>
        <TabsContent value="environments"><EnvironmentsTab project={project} editable={editable} /></TabsContent>
        <TabsContent value="settings"><SettingsTab project={project} editable={editable} /></TabsContent>
      </Tabs>
    </>
  );
}

function RunsTab({ projectId }: { projectId: string }) {
  const { data, error, refetch } = useRuns({ projectId, limit: 25 });
  if (!data) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  if (data.items.length === 0) return <EmptyState icon={ListChecks} title="No runs yet">Start a run to map this site and check its pages.</EmptyState>;
  return (
    <>
      <Panel><RunsTable runs={data.items} showProject={false} /></Panel>
      {data.total > data.items.length && <Button asChild variant="link" className="mt-2 px-0"><Link href={`/runs?project=${projectId}`}>All {data.total} runs</Link></Button>}
    </>
  );
}

function MapTab({ project, editable }: { project: Project; editable: boolean }) {
  const [environmentId, setEnvironmentId] = useState(project.environments[0]?.id);
  const { data: pages, error, refetch } = usePages(environmentId);
  const update = useSave(({ id, ...changes }: { id: string; excluded?: boolean; module?: string }) => api.patch(`/pages/${id}`, changes));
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

function ModuleInput({ page, disabled, onSave }: { page: PageEntry; disabled: boolean; onSave: (module: string) => void }) {
  return (
    <Input
      aria-label={`Module of ${page.path}`} list="module-names" defaultValue={page.module} maxLength={200} disabled={disabled} className="h-8 w-36"
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={(e) => {
        const next = e.currentTarget.value.trim();
        if (next && next !== page.module) onSave(next);
        else e.currentTarget.value = page.module;
      }}
    />
  );
}

function EnvironmentsTab({ project, editable }: { project: Project; editable: boolean }) {
  const remove = useSave((id: string) => api.delete(`/environments/${id}`), { done: 'Environment deleted' });
  return (
    <div className="grid gap-4">
      {editable && <div><EnvironmentDialog project={project} trigger={<Button variant="outline" className="bg-card">Add environment</Button>} /></div>}
      {project.environments.map((environment) => (
        <Panel
          key={environment.id}
          title={environment.name}
          actions={editable && (
            <div className="flex flex-wrap gap-2">
              <LoginDialog environment={environment} />
              <EnvironmentDialog project={project} environment={environment} trigger={<Button size="sm" variant="outline">Edit</Button>} />
              {atLeast(project.role, 'admin') && project.environments.length > 1 && (
                <Confirm trigger={<Button size="sm" variant="ghost">Delete</Button>} title={`Delete ${environment.name}?`} action="Delete environment" onConfirm={() => remove.mutate(environment.id)}>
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

function EnvironmentDialog({ project, environment, trigger }: { project: Project; environment?: Environment; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const save = useSave(
    (input: object) => (environment ? api.patch(`/environments/${environment.id}`, input) : api.post(`/projects/${project.id}/environments`, input)),
    { done: environment ? 'Environment saved' : 'Environment added', inlineError: true, onSuccess: () => setOpen(false) },
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{environment ? `Edit ${environment.name}` : 'Add environment'}</DialogTitle></DialogHeader>
        <form className="grid gap-6" onSubmit={(event) => { event.preventDefault(); save.mutate(readEnvironment(event, Boolean(environment))); }}>
          <EnvironmentFields environment={environment} />
          <FormError error={save.error} />
          <DialogFooter><Button type="submit" disabled={save.isPending}>{environment ? 'Save changes' : 'Add environment'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LoginDialog({ environment }: { environment: Environment }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const save = useSave((login: object) => api.put(`/environments/${environment.id}/login`, login), { done: 'Sign-in saved', inlineError: true, onSuccess: close });
  const remove = useSave(() => api.delete(`/environments/${environment.id}/login`), { done: 'Sign-in removed', inlineError: true, onSuccess: close });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({ email: form.get('login'), password: form.get('site-password') });
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline">{environment.hasLogin ? 'Change sign-in' : 'Save sign-in'}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign-in for {environment.name}</DialogTitle>
          <DialogDescription>Schedules and pipelines need this to get past a login page. Use a test account. It is stored encrypted and never shown again.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={submit}>
          <FieldGroup>
            <Field><FieldLabel htmlFor="login">Email or username</FieldLabel><Input id="login" name="login" autoComplete="off" maxLength={320} required /></Field>
            <Field><FieldLabel htmlFor="site-password">Password</FieldLabel><Input id="site-password" name="site-password" type="password" autoComplete="new-password" maxLength={512} required /></Field>
          </FieldGroup>
          <FormError error={save.error ?? remove.error} />
          <DialogFooter>
            {environment.hasLogin && <Button type="button" variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate()}>Remove saved sign-in</Button>}
            <Button type="submit" disabled={save.isPending}>Save sign-in</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SettingsTab({ project, editable }: { project: Project; editable: boolean }) {
  const save = useSave((input: object) => api.patch(`/projects/${project.id}`, input), { done: 'Project saved', inlineError: true });
  const archive = useSave((archived: boolean) => api.patch(`/projects/${project.id}`, { archived }), { done: project.archivedAt ? 'Project restored' : 'Project archived' });
  return (
    <div className="grid max-w-2xl gap-6">
      <Panel className="p-5">
        <form className="grid gap-5" onSubmit={(event) => { event.preventDefault(); save.mutate(Object.fromEntries(new FormData(event.currentTarget))); }}>
          <FieldGroup>
            <Field><FieldLabel htmlFor="name">Name</FieldLabel><Input id="name" name="name" defaultValue={project.name} maxLength={100} required disabled={!editable} /></Field>
            <Field><FieldLabel htmlFor="description">Description</FieldLabel><Textarea id="description" name="description" defaultValue={project.description} maxLength={1000} disabled={!editable} /></Field>
          </FieldGroup>
          <FormError error={save.error} />
          {editable && <div><Button type="submit" disabled={save.isPending}>Save changes</Button></div>}
        </form>
      </Panel>
      {atLeast(project.role, 'admin') && (project.archivedAt ? (
        <div><Button variant="outline" className="bg-card" onClick={() => archive.mutate(false)}><FolderKanban aria-hidden />Restore project</Button></div>
      ) : (
        <div>
          <Confirm trigger={<Button variant="outline" className="bg-card">Archive project</Button>} title={`Archive ${project.name}?`} action="Archive project" onConfirm={() => archive.mutate(true)}>
            Its schedules stop and nothing new can run. Results stay, and you can restore it later.
          </Confirm>
        </div>
      ))}
    </div>
  );
}
