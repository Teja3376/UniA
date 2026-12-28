'use client';

import { ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { plural } from '@/lib/format';
import type { Project } from '@/modules/projects/types';
import { LastRun } from '@/modules/runs/components/LastRun';
import { KINDS } from '@/modules/runs/constants';
import { SuiteDialog } from '@/modules/suites/components/SuiteDialog';
import { useSuites } from '@/modules/suites/hooks/useSuites';

export function SuitesTab({ project, editable }: { project: Project; editable: boolean }) {
  const router = useRouter();
  const { data: suites, error, refetch } = useSuites(project.id);

  if (!suites) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;

  const create = editable && <SuiteDialog projectId={project.id} trigger={<Button variant="secondary">New test suite</Button>} onSaved={(id) => router.push(`/suites/${id}`)} />;
  if (suites.length === 0) return <EmptyState icon={ClipboardList} title="No test suites yet" action={create}>Save a set of checks and steps to repeat them by hand, on a schedule or from a pipeline.</EmptyState>;

  return (
    <div className="grid gap-4">
      {create && <div>{create}</div>}
      <Panel>
        <Table>
          <TableHeader><TableRow><TableHead className="pl-4">Suite</TableHead><TableHead className="hidden md:table-cell">Runs</TableHead><TableHead className="pr-4">Last run</TableHead></TableRow></TableHeader>
          <TableBody>
            {suites.map((suite) => (
              <TableRow key={suite.id}>
                <TableCell className="max-w-72 pl-4 whitespace-normal"><Link href={`/suites/${suite.id}`} className="font-semibold underline-offset-4 hover:underline">{suite.name}</Link><p className="text-muted-foreground">{suite.description}</p></TableCell>
                <TableCell className="hidden max-w-96 whitespace-normal md:table-cell">{[plural(suite.cases, 'test case'), ...suite.kinds.map((k) => KINDS[k].label)].join(', ')}</TableCell>
                <TableCell className="pr-4"><LastRun run={suite.lastRun} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </div>
  );
}
