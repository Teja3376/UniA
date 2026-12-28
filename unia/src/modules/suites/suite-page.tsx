'use client';

import { ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Confirm } from '@/components/confirm';
import { PageHeader, Panel } from '@/components/page';
import { EmptyState, ErrorState, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useSave } from '@/hooks/use-save';
import { plural } from '@/lib/format';
import { api } from '@/lib/http-client';
import { useProject } from '@/modules/projects/api';
import { KINDS } from '@/modules/runs/api';
import { atLeast } from '@/modules/workspace/workspace';
import { STEP_ACTIONS, useSuite, type Step } from './api';
import { CaseDialog } from './case-dialog';
import { SuiteDialog } from './suite-dialog';

const PRIORITY = { low: 'Low priority', medium: 'Medium priority', high: 'High priority', critical: 'Critical' };

export default function SuitePage({ id }: { id: string }) {
  const router = useRouter();
  const { data: suite, error, refetch } = useSuite(id);
  const { data: project } = useProject(suite?.projectId);
  const removeSuite = useSave(() => api.delete(`/suites/${id}`), { done: 'Suite deleted', onSuccess: () => router.push(`/projects/${suite?.projectId}?tab=suites`) });
  const removeCase = useSave((caseId: string) => api.delete(`/cases/${caseId}`), { done: 'Test case deleted' });
  const toggle = useSave(({ caseId, enabled }: { caseId: string; enabled: boolean }) => api.patch(`/cases/${caseId}`, { enabled }));
  if (!suite || !project) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  const editable = atLeast(project.role, 'editor') && !project.archivedAt;
  const add = editable && <CaseDialog suiteId={id} trigger={<Button variant="secondary">Add test case</Button>} />;

  return (
    <>
      <PageHeader
        title={suite.name}
        parents={[{ href: '/projects', label: 'Projects' }, { href: `/projects/${suite.projectId}?tab=suites`, label: project.name }]}
        description={<>{suite.description && <p>{suite.description}</p>}<p>Automatic checks: {suite.kinds.map((k) => KINDS[k].label).join(', ') || 'none'}. {suite.modules.length > 0 ? `Modules: ${suite.modules.join(', ')}.` : 'Whole site.'}</p></>}
        actions={editable && (
          <>
            <Confirm trigger={<Button variant="destructive">Delete</Button>} title={`Delete ${suite.name}?`} action="Delete suite" onConfirm={() => removeSuite.mutate()}>
              Its test cases and schedules are deleted too. Results of past runs stay.
            </Confirm>
            <SuiteDialog projectId={suite.projectId} suite={suite} trigger={<Button variant="secondary">Edit</Button>} />
            <Button asChild><Link href={`/runs/new?environment=${project.environments[0]?.id}&suite=${id}`}>Run suite</Link></Button>
          </>
        )}
      />
      {suite.cases.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No test cases yet" action={add}>Describe something a person does on the site, step by step, and what they should see.</EmptyState>
      ) : (
        <Panel title={plural(suite.cases.length, 'test case')} actions={add}>
          <ul className="divide-y">
            {suite.cases.map((testCase) => (
              <li key={testCase.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <h3 className="font-semibold">{testCase.name} <span className="text-sm font-normal text-muted-foreground">{PRIORITY[testCase.priority]}</span></h3>
                  {testCase.description && <p className="text-sm text-muted-foreground">{testCase.description}</p>}
                  <ol className="mt-2 grid list-decimal gap-1 pl-5 text-sm">{testCase.steps.map((step, i) => <li key={i} className="break-words">{describe(step)}</li>)}</ol>
                </div>
                <div className="flex items-start gap-2">
                  <label className="flex h-8 items-center gap-2 text-sm"><Switch checked={testCase.enabled} disabled={!editable} onCheckedChange={(enabled) => toggle.mutate({ caseId: testCase.id, enabled })} />{testCase.enabled ? 'On' : 'Off'}</label>
                  {editable && (
                    <>
                      <CaseDialog suiteId={id} testCase={testCase} trigger={<Button size="sm" variant="secondary">Edit</Button>} />
                      <Confirm trigger={<Button size="sm" variant="destructive">Delete</Button>} title={`Delete ${testCase.name}?`} action="Delete test case" onConfirm={() => removeCase.mutate(testCase.id)}>Results of past runs stay.</Confirm>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

function describe({ action, target, value }: Step): string {
  const label = STEP_ACTIONS.find((a) => a.value === action)?.label ?? action;
  if (action === 'fill') return `Fill “${target}” with “${value ?? ''}”`;
  return `${label}: ${target ?? value}`;
}
