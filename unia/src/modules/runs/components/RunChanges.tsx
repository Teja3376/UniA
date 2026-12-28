'use client';

import { ListChecks } from 'lucide-react';
import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { formatDate } from '@/lib/format';
import { KINDS } from '@/modules/runs/constants';
import { useComparison } from '@/modules/runs/hooks/useComparison';
import { useRuns } from '@/modules/runs/hooks/useRuns';
import type { Change, Run } from '@/modules/runs/types';

const CHANGES: Record<Change['change'], { title: string; tone: string }> = {
  broken: { title: 'Broke since then', tone: 'text-fail' },
  new_check_failing: { title: 'New and failing', tone: 'text-fail' },
  still_failing: { title: 'Still failing', tone: 'text-warning' },
  fixed: { title: 'Fixed since then', tone: 'text-pass' },
};

export function RunChanges({ run }: { run: Run }) {
  const [base, setBase] = useState<string>();
  const { data, error, refetch } = useComparison(run.id, base);
  const { data: others } = useRuns({ projectId: run.projectId, state: 'finished', limit: 50 });
  if (!data) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  const options = (others?.items ?? []).filter((r) => r.id !== run.id).map((r) => ({ value: r.id, label: `${r.environmentName}, ${formatDate(r.createdAt)}` }));
  return (
    <div className="grid gap-4">
      {options.length > 0 && <Choice label="Compare with" className="w-full bg-card sm:w-80" placeholder="Choose a run to compare with" value={base ?? data.base?.id} onChange={setBase} options={options} />}
      {!data.base ? (
        <EmptyState icon={ListChecks} title="Nothing to compare with yet">Run the same checks again to see what broke and what was fixed.</EmptyState>
      ) : data.items.length === 0 ? (
        <EmptyState icon={ListChecks} title="No difference">Nothing broke, and nothing was failing before.</EmptyState>
      ) : (
        (Object.keys(CHANGES) as Change['change'][]).map((change) => {
          const items = data.items.filter((item) => item.change === change);
          return items.length > 0 && (
            <Panel key={change} title={<span className={CHANGES[change].tone}>{CHANGES[change].title} ({items.length})</span>}>
              <ul className="divide-y text-sm">
                {items.map((item) => (
                  <li key={`${item.kind}|${item.url}|${item.name}|${item.viewport}`} className="grid gap-x-6 px-4 py-2.5 md:grid-cols-[2fr_1fr_2fr]">
                    <span className="font-medium break-words">{item.name} <span className="font-normal text-muted-foreground">{KINDS[item.kind].label}{item.viewport !== 'n/a' && ` at ${item.viewport}px`}</span></span>
                    <span className="break-all">{item.url}</span>
                    <span className="break-words text-muted-foreground">{item.actual}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })
      )}
    </div>
  );
}
