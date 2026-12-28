import { CircleAlert } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/errors';

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden />
      <AlertTitle>This didn’t load</AlertTitle>
      <AlertDescription>
        <p>{getErrorMessage(error)}</p>
        {retry && <Button size="sm" variant="warning" className="mt-2" onClick={retry}>Try again</Button>}
      </AlertDescription>
    </Alert>
  );
}
