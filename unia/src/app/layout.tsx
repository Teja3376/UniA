import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import AppHeader from '@/components/app-header';
import AuthGate from '@/modules/auth/ui/auth-gate';
import QueryProvider from '@/providers/query-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'UniA',
  description: 'Universal web testing: crawl any site and record what passed and failed.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-page text-[15px] text-ink antialiased">
        <QueryProvider>
          <div className="mx-auto max-w-[1040px] p-4">
            <AppHeader />
            <AuthGate>{children}</AuthGate>
          </div>
        </QueryProvider>
      </body>
    </html>
  );
}
