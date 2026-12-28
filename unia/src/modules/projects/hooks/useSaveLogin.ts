import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useSaveLogin = (environmentId: string, onSuccess: () => void) =>
  useSave((login: { email: string; password: string }) => api.put(`/environments/${environmentId}/login`, login), { done: 'Sign-in saved', inlineError: true, onSuccess });
