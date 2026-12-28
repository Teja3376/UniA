import { useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import type { LastRunInfo } from '@/modules/projects/api';
import type { CheckKind } from '@/modules/runs/api';

export const STEP_ACTIONS = [
  { value: 'goto', label: 'Open a page', example: '/orders', needs: 'value' },
  { value: 'click', label: 'Click', example: 'Name of a button or link', needs: 'target' },
  { value: 'fill', label: 'Fill a field', example: 'Label of the field', needs: 'both' },
  { value: 'expect_text', label: 'See the text', example: 'Order saved', needs: 'value' },
  { value: 'expect_visible', label: 'See the element', example: 'Name or label', needs: 'target' },
  { value: 'expect_url', label: 'Address contains', example: '/orders/', needs: 'value' },
] as const;
export type StepAction = (typeof STEP_ACTIONS)[number]['value'];
export interface Step { action: StepAction; target?: string; value?: string }
export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface TestCase { id: string; name: string; description: string; priority: Priority; enabled: boolean; steps: Step[] }
export interface Suite { id: string; name: string; description: string; kinds: CheckKind[]; modules: string[]; cases: number; lastRun: LastRunInfo | null }
export interface SuiteDetail extends Omit<Suite, 'cases' | 'lastRun'> { projectId: string; cases: TestCase[] }

export const useSuites = (projectId: string | undefined) =>
  useQuery({ queryKey: ['suites', projectId], queryFn: () => get<Suite[]>(`/projects/${projectId}/suites`), enabled: Boolean(projectId) });
export const useSuite = (id: string) => useQuery({ queryKey: ['suite', id], queryFn: () => get<SuiteDetail>(`/suites/${id}`) });
