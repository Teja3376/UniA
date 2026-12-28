'use client';

import { ChevronDown, Download, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Confirm } from '@/components/common/Confirm';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { canCancel, isActive } from '@/modules/runs/constants';
import { useCancelRun } from '@/modules/runs/hooks/useCancelRun';
import { useOpenReport } from '@/modules/runs/hooks/useRunFile';
import { useStartRun } from '@/modules/runs/hooks/useStartRun';
import type { Run } from '@/modules/runs/types';

export function RunActions({ run, editable }: { run: Run; editable: boolean }) {
  const router = useRouter();
  const kinds = (run.config.kinds ?? []).filter((kind) => kind !== 'auth' && kind !== 'test');
  const cancel = useCancelRun(run.id);
  const rerun = useStartRun((next) => router.push(`/runs/${next.id}`));
  const openReport = useOpenReport(run.id);

  const handleRunAgain = () => rerun.mutate({
    environmentId: run.environmentId, maxPages: run.maxPages, maxDepth: run.maxDepth,
    ...(run.suiteId ? { suiteId: run.suiteId } : { kinds: kinds.length > 0 ? kinds : undefined, modules: run.selectedModules ?? undefined }),
  });

  if (isActive(run.state)) {
    return editable && canCancel(run.state) && (
      <Confirm trigger={<Button variant="destructive" loading={cancel.isPending}>Cancel run</Button>} title="Cancel this run?" action="Cancel run" onConfirm={() => cancel.mutate()}>
        Results so far are kept.
      </Confirm>
    );
  }

  return (
    <>
      {run.finishedAt && !run.warning && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="secondary" leadingIcon={<Download aria-hidden />} trailingIcon={<ChevronDown aria-hidden />}>Report</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void openReport('summary.html')}>Open summary page</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void openReport('failures.xlsx')}>Download failures (Excel)</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void openReport('results.json')}>Open all results (JSON)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {editable && (
        <Button leadingIcon={<RotateCcw aria-hidden />} loading={rerun.isPending} onClick={handleRunAgain}>Run again</Button>
      )}
    </>
  );
}
