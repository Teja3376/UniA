// Mirrors unia-backend/src/modules/runs/dto.
export type CheckKind = 'page' | 'api' | 'button' | 'field' | 'layout' | 'auth';
export type Viewport = '390' | '768' | '1440' | 'n/a';
export type CheckStatus = 'pass' | 'fail' | 'skip';

export type RunState =
  | 'idle'
  | 'running'
  | 'waiting_for_credentials'
  | 'waiting_for_otp'
  | 'waiting_for_modules'
  | 'finished'
  | 'failed';

export const ACTIVE_STATES: RunState[] = ['running', 'waiting_for_credentials', 'waiting_for_otp', 'waiting_for_modules'];

export interface CheckResult {
  id: string;
  module: string;
  url: string;
  kind: CheckKind;
  name: string;
  viewport: Viewport;
  status: CheckStatus;
  expected: string;
  actual: string;
  screenshot?: string;
}

export interface ModuleInfo {
  name: string;
  pages: number;
  examples: string[];
}

export interface RunStatus {
  runId: string | null;
  applicationId: string | null;
  origin: string | null;
  state: RunState;
  current: string | null;
  passed: number;
  failed: number;
  skipped: number;
  pagesChecked: number;
  pagesTotal: number;
  modules: ModuleInfo[] | null;
  authPage: string | null;
  error: string | null;
  failures: CheckResult[];
}

export interface RunRequest {
  url: string;
  maxPages: number;
  maxDepth: number;
}

export type AuthRequest = { email: string; password: string } | { otp: string };

export interface ModuleSummary {
  module: string;
  passed: number;
  failed: number;
  skipped: number;
}

export interface RunSummary {
  id: string;
  applicationId: string;
  origin: string;
  startUrl: string;
  state: RunState;
  maxPages: number;
  maxDepth: number;
  selectedModules: string[] | null;
  pagesChecked: number;
  passed: number;
  failed: number;
  skipped: number;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
  modules: ModuleSummary[];
}

export interface ResultPage {
  items: CheckResult[];
  page: number;
  limit: number;
  total: number;
}

export function moduleLabel(name: string): string {
  return name === '/' ? '/ (home)' : name;
}
