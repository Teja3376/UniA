import type { Role } from '@/modules/workspace/types';

export type RunState =
  | 'queued' | 'running' | 'waiting_for_credentials' | 'waiting_for_otp' | 'waiting_for_modules'
  | 'finalizing' | 'cancelling' | 'cancelled' | 'finished' | 'failed';

export type CheckStatus = 'pass' | 'fail' | 'skip';

export type CheckKind = 'page' | 'api' | 'layout' | 'a11y' | 'field' | 'button' | 'auth' | 'test';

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
