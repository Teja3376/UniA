import type { Metadata } from 'next';
import { Atkinson_Hyperlegible_Next } from 'next/font/google';
import type { ReactNode } from 'react';

import Providers from '@/providers/providers';
import './globals.css';

// Drawn to keep 0/O and 1/l/I apart, which matters in paths, codes and selectors.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--font-atkinson', adjustFontFallback: false });

export const metadata: Metadata = {
  title: { default: 'UniA', template: '%s | UniA' },
  description: 'Website testing: map a site, check it and see what changed.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={atkinson.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
