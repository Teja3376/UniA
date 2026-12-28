import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useDeleteSchedule = () => useSave((id: string) => api.delete(`/schedules/${id}`), { done: 'Schedule deleted' });
