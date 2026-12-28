'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { authClient } from '@/lib/auth-client';

export function AppHeader() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const onRuns = pathname.startsWith('/runs/new');
  const tab = (active: boolean) => (active ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink');
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Link href="/" className="text-xl font-medium text-ink">UniA</Link>
      {session && (
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/" className={tab(!onRuns)}>Applications</Link>
          <Link href="/runs/new" className={tab(onRuns)}>New run</Link>
          <span className="text-ink-3">{session.user.email}</span>
          <button type="button" className="cursor-pointer text-ink-2 hover:text-ink" onClick={() => void authClient.signOut()}>
            Sign out
          </button>
        </nav>
      )}
    </header>
  );
}

export default AppHeader;
