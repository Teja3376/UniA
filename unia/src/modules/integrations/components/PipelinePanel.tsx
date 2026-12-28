'use client';

import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { CopyButton } from '@/components/common/CopyButton';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { Field, FieldLabel } from '@/components/ui/field';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { API_BASE_URL } from '@/lib/http-client';
import { githubSnippet, gitlabSnippet } from '@/modules/integrations/utils/snippets';
import { useProjects } from '@/modules/projects/hooks/useProjects';
import { useSuites } from '@/modules/suites/hooks/useSuites';

export function PipelinePanel() {
  const [environmentId, setEnvironmentId] = useState<string>();
  const [suiteId, setSuiteId] = useState('none');
  const { data: projects } = useProjects();
  const options = (projects ?? []).flatMap((p) => p.environments.map((e) => ({ value: e.id, label: `${p.name}: ${e.name}`, projectId: p.id })));
  const chosen = options.find((o) => o.value === environmentId) ?? options[0];
  const { data: suites } = useSuites(chosen?.projectId);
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
