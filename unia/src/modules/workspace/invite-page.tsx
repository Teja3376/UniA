'use client';

import { useEffect, useState } from 'react';

import AuthGate from '@/components/auth-gate';
import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useSave } from '@/hooks/use-save';
import { api } from '@/lib/http-client';
import { rememberWorkspace, type Workspace } from './workspace';

export default function InvitePage() {
  return <AuthGate><Accept /></AuthGate>;
}

function Accept() {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(window.location.hash.slice(1)), []);
  const accept = useSave(async () => (await api.post<Workspace>('/invitations/accept', { token })).data, {
    inlineError: true,
    onSuccess: ({ id }) => {
      rememberWorkspace(id);
      window.location.replace('/');
    },
  });
  if (token === null) return null;
  return (
    <main className="grid min-h-svh place-items-center p-4">
      <div className="grid w-full max-w-sm gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{token ? 'Join a UniA workspace' : 'This invitation link is incomplete'}</h1>
        <p>{token ? 'Someone invited you to see and work on their website tests.' : 'Copy the whole link from the message you received and open it again.'}</p>
        <FormError error={accept.error} />
        {token && <Button disabled={accept.isPending} onClick={() => accept.mutate()}>Join workspace</Button>}
      </div>
    </main>
  );
}
