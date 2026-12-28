import type { Metadata } from 'next';

import { ProjectPage } from '@/modules/projects/pages/ProjectPage';

export const metadata: Metadata = { title: 'Project' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProjectPage key={id} id={id} />;
}
