import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useDeleteSuite = (id: string, onSuccess: () => void) => useSave(() => api.delete(`/suites/${id}`), { done: 'Suite deleted', onSuccess });
