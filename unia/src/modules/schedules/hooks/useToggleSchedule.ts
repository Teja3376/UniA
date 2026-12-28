import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useToggleSchedule = () => useSave(({ id, enabled }: { id: string; enabled: boolean }) => api.patch(`/schedules/${id}`, { enabled }));
