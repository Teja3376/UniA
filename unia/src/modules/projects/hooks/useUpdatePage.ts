import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';

export const useUpdatePage = () =>
  useSave(({ id, ...changes }: { id: string; excluded?: boolean; module?: string }) => api.patch(`/pages/${id}`, changes));
