import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/http-client';

export type RunFilePath = 'failures.xlsx' | 'summary.html' | 'results.json' | `shots/${string}.png`;

// Asks the API for a 5-minute storage link, then opens it.
export default function useRunFile(runId: string) {
  return useMutation({
    mutationFn: async (path: RunFilePath) => {
      // Open the tab before the request, so the browser doesn't treat it as a popup.
      const tab = path === 'failures.xlsx' ? null : window.open('', '_blank');
      try {
        const { data } = await api.get<{ url: string }>(`/runs/${runId}/files`, { params: { path } });
        if (tab) tab.location.href = data.url;
        else window.location.href = data.url;
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
}

export { useRunFile };
