import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { TestCase } from '@/modules/suites/types';

// Changes a test case, or adds one to the suite when there is none yet.
export const useSaveCase = (suiteId: string, testCase: TestCase | undefined, onSuccess: () => void) =>
  useSave((input: object) => (testCase ? api.patch(`/cases/${testCase.id}`, input) : api.post(`/suites/${suiteId}/cases`, input)), {
    done: testCase ? 'Test case saved' : 'Test case added', inlineError: true, onSuccess,
  });
