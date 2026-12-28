import type { Metadata } from 'next';

import { RunPage } from '@/modules/runs/pages/RunPage';

export const metadata: Metadata = { title: 'Run' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RunPage key={id} id={id} />;
}
