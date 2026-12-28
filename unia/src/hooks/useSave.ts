import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage } from '@/lib/errors';

interface Options<R> {
  done?: string;
  // Forms show the error next to the fields instead of in a toast.
  inlineError?: boolean;
  onSuccess?: (result: R) => void;
}

// Every change goes through here: save, refresh what is on screen, say what happened.
export function useSave<V = void, R = unknown>(save: (input: V) => Promise<R>, { done, inlineError, onSuccess }: Options<R> = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: save,
    onSuccess: (result) => {
      void client.invalidateQueries();
      if (done) toast.success(done);
      onSuccess?.(result);
    },
    onError: (error) => {
      if (!inlineError) toast.error(getErrorMessage(error));
    },
  });
}
