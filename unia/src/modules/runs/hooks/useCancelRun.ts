import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useCancelRun = (id: string) => useSave(() => api.post(`/runs/${id}/cancel`), { done: 'Cancelling the run' });
