'use client';

import { AuthGate } from '@/modules/auth/components/AuthGate';
import { AcceptInvitation } from '@/modules/workspace/components/AcceptInvitation';

export function InvitePage() {
  return <AuthGate><AcceptInvitation /></AuthGate>;
}
