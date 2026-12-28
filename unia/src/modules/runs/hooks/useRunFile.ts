import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage } from '@/lib/errors';
import { get } from '@/lib/http-client';

const fileUrl = async (runId: string, path: string): Promise<string> =>
  (await get<{ url: string }>(`/runs/${runId}/files`, { path })).url;

// Links last 5 minutes, so an old one is fetched again.
export const useScreenshot = (runId: string, file: string) =>
  useQuery({ queryKey: ['shot', runId, file], queryFn: () => fileUrl(runId, file), staleTime: 240_000, gcTime: 240_000 });

export function useOpenReport(runId: string) {
  return async (path: string) => {
    // Opened before the request, so the browser doesn't treat it as a pop-up.
    const tab = window.open('', '_blank');
    try {
      const url = await fileUrl(runId, path);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      toast.error(getErrorMessage(error));
    }
  };
}
