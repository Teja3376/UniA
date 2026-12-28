import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useSave } from '@/hooks/use-save';
import { api, get } from '@/lib/http-client';
import { useWorkspace, type Role } from '@/modules/workspace/workspace';

export type RunState =
  | 'queued' | 'running' | 'waiting_for_credentials' | 'waiting_for_otp' | 'waiting_for_modules'
  | 'finalizing' | 'cancelling' | 'cancelled' | 'finished' | 'failed';
export type CheckStatus = 'pass' | 'fail' | 'skip';
export type CheckKind = 'page' | 'api' | 'layout' | 'a11y' | 'field' | 'button' | 'auth' | 'test';

const ENDED: readonly RunState[] = ['finished', 'failed', 'cancelled'];
export const isActive = (state: RunState): boolean => !ENDED.includes(state);
export const canCancel = (state: RunState): boolean => isActive(state) && state !== 'finalizing' && state !== 'cancelling';

export const KINDS: Record<CheckKind, { label: string; about: string }> = {
  page: { label: 'Page loads', about: 'Each page opens without an error status or script crash' },
  api: { label: 'API calls', about: 'Requests a page makes come back with a good status' },
  layout: { label: 'Layout', about: 'Nothing overflows or breaks on phone, tablet and desktop widths' },
  a11y: { label: 'Accessibility', about: 'Automated WCAG 2.2 A and AA rules' },
  field: { label: 'Form fields', about: 'Types into fields to test their validation' },
  button: { label: 'Buttons', about: 'Clicks buttons and watches for errors' },
  auth: { label: 'Sign-in', about: 'Signing in to the tested site' },
  test: { label: 'Test cases', about: 'Your saved steps' },
};
export const AUTOMATIC_KINDS = ['page', 'api', 'layout', 'a11y'] as const satisfies readonly CheckKind[];
export const INTERACTIVE_KINDS = ['field', 'button'] as const satisfies readonly CheckKind[];

export interface ModuleCounts { module: string; passed: number; failed: number; skipped: number }
export interface ModuleInfo { name: string; pages: number; examples: string[] }

export interface RunListItem {
  id: string; state: RunState; trigger: 'manual' | 'schedule' | 'ci';
  passed: number; failed: number; skipped: number;
  createdAt: string; startedAt: string | null; finishedAt: string | null; createdBy: string | null;
  projectId: string; projectName: string; environmentName: string; suiteName: string | null;
}

export interface Run extends RunListItem {
  environmentId: string; environmentType: string; suiteId: string | null; commitSha: string | null; startUrl: string;
  maxPages: number; maxDepth: number;
  config: { kinds?: CheckKind[]; safety?: 'inspect' | 'interactive'; modules?: string[] | null; excludedPaths?: string[] };
  selectedModules: string[] | null; current: string | null; modules: ModuleInfo[] | null; authPage: string | null;
  pagesTotal: number; pagesChecked: number; error: string | null; warning: string | null;
  role: Role; queuedAhead: number; moduleResults: ModuleCounts[];
}

export interface CheckResult {
  id: string; module: string; url: string; kind: CheckKind; name: string; viewport: string; status: CheckStatus;
  expected: string; actual: string; screenshot?: string | null; classification?: string | null;
  evidence?: { console: string[]; requests: string[] } | null; createdAt: string;
}

export interface Page<T> { items: T[]; total: number; page: number; limit: number }

export interface Change {
  kind: CheckKind; url: string; name: string; viewport: string; module: string; actual: string | null;
  change: 'broken' | 'new_check_failing' | 'still_failing' | 'fixed';
}

export interface StartRun {
  environmentId: string; suiteId?: string; kinds?: CheckKind[]; modules?: string[]; maxPages?: number; maxDepth?: number;
}

export function useRuns(filter: { projectId?: string; suiteId?: string; state?: RunState; page?: number; limit?: number }) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: ['runs', workspace.id, filter],
    queryFn: () => get<Page<RunListItem>>(`/organizations/${workspace.id}/runs`, filter),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.items.some((run) => isActive(run.state)) ? 4_000 : false),
  });
}

export const useRun = (id: string) =>
  useQuery({
    queryKey: ['run', id],
    queryFn: () => get<Run>(`/runs/${id}`),
    // Keeps asking after a failed request, so the page recovers by itself.
    refetchInterval: (query) => (query.state.data && !isActive(query.state.data.state) ? false : 1_500),
  });

export const useResults = (run: Run, filter: { status?: CheckStatus; kind?: CheckKind; module?: string; page: number }) =>
  useQuery({
    queryKey: ['results', run.id, filter],
    queryFn: () => get<Page<CheckResult>>(`/runs/${run.id}/results`, filter),
    placeholderData: keepPreviousData,
    refetchInterval: isActive(run.state) ? 4_000 : false,
  });

export const useComparison = (id: string, base?: string) =>
  useQuery({
    queryKey: ['comparison', id, base],
    queryFn: () => get<{ base: { id: string; createdAt: string } | null; items: Change[] }>(`/runs/${id}/compare`, { with: base }),
  });

export const useStartRun = (onSuccess: (run: { id: string }) => void, inlineError = false) =>
  useSave(async (input: StartRun) => (await api.post<{ id: string }>('/runs', input)).data, { onSuccess, inlineError });

export const fileUrl = async (runId: string, path: string): Promise<string> =>
  (await get<{ url: string }>(`/runs/${runId}/files`, { path })).url;
