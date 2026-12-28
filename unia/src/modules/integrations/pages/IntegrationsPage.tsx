'use client';

import { KeyRound } from 'lucide-react';

import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/layout/PageHeader';
import { ApiKeysPanel } from '@/modules/integrations/components/ApiKeysPanel';
import { PipelinePanel } from '@/modules/integrations/components/PipelinePanel';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function IntegrationsPage() {
  const { can } = useWorkspace();
  return (
    <>
      <PageHeader title="Integrations" description="Run UniA from your pipeline and stop a release when a check fails." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        {can('admin') ? <ApiKeysPanel /> : <EmptyState icon={KeyRound} title="Keys are for admins">Ask an admin of this workspace to create an API key for your pipeline.</EmptyState>}
        <PipelinePanel />
      </div>
    </>
  );
}
