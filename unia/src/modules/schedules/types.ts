import type { RunState } from '@/modules/runs/types';

export interface Schedule {
  id: string; name: string; projectId: string; environmentId: string; suiteId: string | null; frequency: 'daily' | 'weekly'; weekday: number;
  timeOfDay: string; timezone: string; enabled: boolean; nextRunAt: string | null; lastError: string | null;
  projectName: string; environmentName: string; suiteName: string | null; lastRun: { id: string; state: RunState; createdAt: string } | null;
}
