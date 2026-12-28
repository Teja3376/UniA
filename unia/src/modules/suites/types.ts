import type { LastRunInfo } from '@/modules/projects/types';
import type { CheckKind } from '@/modules/runs/types';
import { STEP_ACTIONS } from '@/modules/suites/constants';

export type StepAction = (typeof STEP_ACTIONS)[number]['value'];

export interface Step { action: StepAction; target?: string; value?: string }

export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface TestCase { id: string; name: string; description: string; priority: Priority; enabled: boolean; steps: Step[] }

export interface Suite { id: string; name: string; description: string; kinds: CheckKind[]; modules: string[]; cases: number; lastRun: LastRunInfo | null }

export interface SuiteDetail extends Omit<Suite, 'cases' | 'lastRun'> { projectId: string; cases: TestCase[] }
