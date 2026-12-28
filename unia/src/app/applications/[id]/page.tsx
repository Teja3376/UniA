import ApplicationPage from '@/modules/applications/pages/application-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ApplicationPage id={(await params).id} />;
}
