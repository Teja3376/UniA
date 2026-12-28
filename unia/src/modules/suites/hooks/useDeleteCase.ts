import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useDeleteCase = () => useSave((id: string) => api.delete(`/cases/${id}`), { done: 'Test case deleted' });
