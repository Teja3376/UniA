'use client';

import { useQuery } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';

import { Choice } from '@/components/choice';
import { Confirm } from '@/components/confirm';
import { CopyButton } from '@/components/copy-button';
import { PageHeader, Panel } from '@/components/page';
import { EmptyState, ErrorState, FormError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSave } from '@/hooks/use-save';
import { formatDate } from '@/lib/format';
import { api, API_BASE_URL, get } from '@/lib/http-client';
import { useProjects } from '@/modules/projects/api';
import { useSuites } from '@/modules/suites/api';
import { useWorkspace } from '@/modules/workspace/workspace';
import { githubSnippet, gitlabSnippet } from './snippets';

interface ApiKey { id: string; name: string; prefix: string; createdAt: string; lastUsedAt: string | null; revokedAt: string | null }

export default function IntegrationsPage() {
  const { can } = useWorkspace();
  return (
    <>
      <PageHeader title="Integrations" description="Run UniA from your pipeline and stop a release when a check fails." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {can('admin') ? <ApiKeys /> : <EmptyState icon={KeyRound} title="Keys are for admins">Ask an admin of this workspace to create an API key for your pipeline.</EmptyState>}
        <Pipeline />
      </div>
    </>
  );
}

function ApiKeys() {
  const { workspace } = useWorkspace();
  const path = `/organizations/${workspace.id}/api-keys`;
  const { data, error, refetch } = useQuery({ queryKey: ['api-keys', workspace.id], queryFn: () => get<ApiKey[]>(path) });
  const [name, setName] = useState('');
  const create = useSave(async () => (await api.post<{ key: string }>(path, { name })).data, { inlineError: true, onSuccess: () => setName('') });
  const revoke = useSave((id: string) => api.delete(`${path}/${id}`), { done: 'Key revoked' });
  return (
    <Panel title="API keys">
      <form className="flex items-end gap-3 p-4" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
        <Field><FieldLabel htmlFor="key-name">What the key is for</FieldLabel><Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="GitHub Actions" maxLength={100} required /></Field>
        <Button type="submit" loading={create.isPending}>Create key</Button>
      </form>
      <div className="px-4"><FormError error={create.error} /></div>
      {create.data && (
        <div role="status" className="mx-4 mb-4 grid gap-2 rounded-md border border-warning bg-warning-soft p-3 text-sm">
          <p className="font-semibold text-warning">Copy this key now. It won’t be shown again.</p>
          <p className="break-all select-all">{create.data.key}</p>
          <div className="flex gap-2"><CopyButton text={create.data.key} label="Copy key" /><Button size="sm" variant="ghost" onClick={() => create.reset()}>I saved it</Button></div>
        </div>
      )}
      {!data ? <div className="p-4 pt-0">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading rows={2} />}</div> : data.length > 0 && (
        <ul className="divide-y border-t text-sm">
          {data.map((key) => (
            <li key={key.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{key.name} <span className="font-normal text-muted-foreground">{key.prefix}…</span></p>
                <p className="text-muted-foreground">{key.revokedAt ? `Revoked ${formatDate(key.revokedAt)}` : key.lastUsedAt ? `Last used ${formatDate(key.lastUsedAt)}` : `Created ${formatDate(key.createdAt)}, not used yet`}</p>
              </div>
              {!key.revokedAt && (
                <Confirm trigger={<Button size="sm" variant="destructive">Revoke</Button>} title={`Revoke ${key.name}?`} action="Revoke key" onConfirm={() => revoke.mutate(key.id)}>Pipelines that use it stop working right away.</Confirm>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Pipeline() {
  const { data: projects } = useProjects();
  const options = (projects ?? []).flatMap((p) => p.environments.map((e) => ({ value: e.id, label: `${p.name}: ${e.name}`, projectId: p.id })));
  const [environmentId, setEnvironmentId] = useState<string>();
  const chosen = options.find((o) => o.value === environmentId) ?? options[0];
  const { data: suites } = useSuites(chosen?.projectId);
  const [suiteId, setSuiteId] = useState('none');
  const suite = suites?.find((s) => s.id === suiteId)?.id;
  if (projects && !chosen) return <Panel title="Pipeline setup"><p className="p-4 text-sm text-muted-foreground">Create a project first. The setup needs an environment to test.</p></Panel>;
  if (!chosen) return <Loading />;
  const snippets = { GitHub: githubSnippet(API_BASE_URL, chosen.value, suite), GitLab: gitlabSnippet(API_BASE_URL, chosen.value, suite) };
  return (
    <Panel title="Pipeline setup">
      <div className="grid gap-4 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field><FieldLabel htmlFor="ci-environment">Where to run</FieldLabel><Choice id="ci-environment" value={chosen.value} onChange={setEnvironmentId} options={options} /></Field>
          <Field><FieldLabel htmlFor="ci-suite">What to run</FieldLabel><Choice id="ci-suite" value={suite ?? 'none'} onChange={setSuiteId} options={[{ value: 'none', label: 'Standard checks' }, ...(suites ?? []).map((s) => ({ value: s.id, label: s.name }))]} /></Field>
        </div>
        <p className="text-sm">Store the key as a secret named UNIA_API_KEY, then add this to your pipeline. The job fails when a check fails.</p>
        <Tabs defaultValue="GitHub">
          <TabsList><TabsTrigger value="GitHub">GitHub Actions</TabsTrigger><TabsTrigger value="GitLab">GitLab CI</TabsTrigger></TabsList>
          {Object.entries(snippets).map(([name, text]) => (
            <TabsContent key={name} value={name} className="grid gap-2">
              <pre tabIndex={0} aria-label={`${name} setup`} className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs leading-relaxed">{text}</pre>
              <div><CopyButton text={text} /></div>
            </TabsContent>
          ))}
        </Tabs>
        {API_BASE_URL.includes('localhost') && <p className="text-sm text-warning">This UniA server runs on localhost, which a hosted pipeline can’t reach. Put its public address in the API line.</p>}
      </div>
    </Panel>
  );
}
