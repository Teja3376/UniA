'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type PropsWithChildren } from 'react';

import { createQueryClient } from '@/lib/query-client';

export function QueryProvider({ children }: PropsWithChildren) {
  // One client per browser tab, created once.
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export default QueryProvider;
