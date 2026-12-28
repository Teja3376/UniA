import type { CheckKind } from '@/modules/runs/types';

export interface Overview {
  totals: { projects: number; runs: number; passed: number; failed: number; averageSeconds: number | null; openFailures: number };
  trend: { day: string; passed: number; failed: number }[];
  openFailures: { id: string; runId: string; kind: CheckKind; name: string; url: string; viewport: string; projectName: string; environmentName: string }[];
  modules: { projectName: string; module: string; failed: number }[];
}
