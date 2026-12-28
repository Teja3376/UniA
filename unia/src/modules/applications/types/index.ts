import type { RunState } from '@/modules/runs/types';

// Mirrors unia-backend/src/modules/applications/dto.
export interface LastRun {
  id: string;
  startedAt: string;
  state: RunState;
  passed: number;
  failed: number;
  skipped: number;
}

export interface ApplicationRow {
  id: string;
  origin: string;
  runs: number;
  lastRun: LastRun | null;
  passRate: number | null;
}

export interface ApplicationsOverview {
  totals: { applications: number; runs: number; checks: number; openFailures: number };
  items: ApplicationRow[];
}

export interface ApplicationRun extends LastRun {
  selectedModules: string[] | null;
  pagesChecked: number;
  finishedAt: string | null;
  error: string | null;
}

export interface ApplicationDetail {
  id: string;
  origin: string;
  runs: number;
  modules: number;
  pagesChecked: number;
  failuresNow: number;
  runHistory: ApplicationRun[];
}
