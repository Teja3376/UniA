import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useToggleCase = () => useSave(({ id, enabled }: { id: string; enabled: boolean }) => api.patch(`/cases/${id}`, { enabled }));
