import RunResultsPage from '@/modules/runs/pages/run-results-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RunResultsPage id={(await params).id} />;
}
