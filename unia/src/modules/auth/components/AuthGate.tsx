'use client';

import type { ReactNode } from 'react';

import { Spinner } from '@/components/ui/spinner';
import { authClient } from '@/lib/auth-client';
import { SignInPage } from '@/modules/auth/pages/SignInPage';

// Shows the sign-in screen until there is a session.
export function AuthGate({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <div className="grid min-h-svh place-items-center"><Spinner className="size-6" /></div>;
  return session ? <>{children}</> : <SignInPage />;
}
