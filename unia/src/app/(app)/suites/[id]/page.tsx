import type { Metadata } from 'next';

import { SuitePage } from '@/modules/suites/pages/SuitePage';

export const metadata: Metadata = { title: 'Test suite' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SuitePage key={id} id={id} />;
}
