import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useDeleteEnvironment = () => useSave((id: string) => api.delete(`/environments/${id}`), { done: 'Environment deleted' });
