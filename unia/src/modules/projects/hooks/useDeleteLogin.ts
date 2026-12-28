import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useDeleteLogin = (environmentId: string, onSuccess: () => void) =>
  useSave(() => api.delete(`/environments/${environmentId}/login`), { done: 'Sign-in removed', inlineError: true, onSuccess });
