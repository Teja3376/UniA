import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { SuiteDetail } from '@/modules/suites/types';

// Changes a suite, or adds one to the project when there is none yet.
export const useSaveSuite = (projectId: string, suite: SuiteDetail | undefined, onSuccess: (saved: { id: string }) => void) =>
  useSave(
    async (input: object) => (suite ? await api.patch<{ id: string }>(`/suites/${suite.id}`, input) : await api.post<{ id: string }>(`/projects/${projectId}/suites`, input)).data,
    { done: suite ? 'Suite saved' : 'Suite created', inlineError: true, onSuccess },
  );
