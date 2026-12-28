'use client';

import { useEffect, useState } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { useAcceptInvitation } from '@/modules/workspace/hooks/useAcceptInvitation';
import { rememberWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function AcceptInvitation() {
  const [token, setToken] = useState<string | null>(null);
  const accept = useAcceptInvitation(({ id }) => {
    rememberWorkspace(id);
    window.location.replace('/');
  });

  useEffect(() => setToken(window.location.hash.slice(1)), []);

  if (token === null) return null;

  return (
    <main className="grid min-h-svh place-items-center p-4">
      <div className="grid w-full max-w-sm gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{token ? 'Join a UniA workspace' : 'This invitation link is incomplete'}</h1>
        <p>{token ? 'Someone invited you to see and work on their website tests.' : 'Copy the whole link from the message you received and open it again.'}</p>
        <FormError error={accept.error} />
        {token && <Button loading={accept.isPending} onClick={() => accept.mutate(token)}>Join workspace</Button>}
      </div>
    </main>
  );
}
