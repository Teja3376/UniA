'use client';

import type { ReactNode } from 'react';

import { authClient } from '@/lib/auth-client';
import { hint } from '@/lib/ui';
import SignInPage from '../pages/sign-in-page';

// Shows the sign-in screen until Neon Auth has a session.
export function AuthGate({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <p className={hint}>Loading…</p>;
  if (!session) return <SignInPage />;
  return <>{children}</>;
}

export default AuthGate;
