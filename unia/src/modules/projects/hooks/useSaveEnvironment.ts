import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { Environment } from '@/modules/projects/types';

// Changes an environment, or adds one to the project when there is none yet.
export const useSaveEnvironment = (projectId: string, environment: Environment | undefined, onSuccess: () => void) =>
  useSave(
    (input: object) => (environment ? api.patch(`/environments/${environment.id}`, input) : api.post(`/projects/${projectId}/environments`, input)),
    { done: environment ? 'Environment saved' : 'Environment added', inlineError: true, onSuccess },
  );
