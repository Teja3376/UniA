import { createAuthClient } from '@neondatabase/auth';
import { BetterAuthReactAdapter } from '@neondatabase/auth/react/adapters';

// Neon Auth: signs the operator in and issues the JWT the UniA API checks.
export const authClient = createAuthClient(process.env.NEXT_PUBLIC_NEON_AUTH_URL ?? '', {
  adapter: BetterAuthReactAdapter(),
});

export default authClient;
