import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

// Answers a run that waits for a sign-in or a one-time code.
export const useAnswerSignIn = (runId: string) =>
  useSave((answer: { email: string; password: string } | { otp: string }) => api.post(`/runs/${runId}/auth`, answer), { inlineError: true });
