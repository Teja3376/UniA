'use client';

import { motion } from 'motion/react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { moduleName } from '@/modules/runs/constants';
import type { CheckStatus, ModuleCounts } from '@/modules/runs/types';

const MAX_TICKS = 240;

// One mark per check, grouped by module. Failed marks are tall, passed ones short, skipped ones hollow,
// so the strip still reads without colour.
export function CheckStrip({ modules, selected, onSelect }: { modules: ModuleCounts[]; selected?: string; onSelect: (module?: string) => void }) {
  const total = modules.reduce((sum, m) => sum + m.passed + m.failed + m.skipped, 0);
  const perTick = Math.max(1, Math.ceil(total / MAX_TICKS));
  const ticks = (count: number) => Math.ceil(count / perTick);
  return (
    <div>
      <div className="flex flex-wrap gap-x-2 gap-y-3">
        {modules.map((m) => {
          const marks: CheckStatus[] = [
            ...Array<CheckStatus>(ticks(m.failed)).fill('fail'), ...Array<CheckStatus>(ticks(m.passed)).fill('pass'), ...Array<CheckStatus>(ticks(m.skipped)).fill('skip'),
          ];
          const summary = `${m.failed} failed, ${m.passed} passed, ${m.skipped} skipped`;
          return (
            <Tooltip key={m.module}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-pressed={selected === m.module}
                  aria-label={`${moduleName(m.module)}: ${summary}`}
                  onClick={() => onSelect(selected === m.module ? undefined : m.module)}
                  className={cn('max-w-full rounded-sm border border-transparent p-1.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', selected === m.module && 'border-primary bg-muted')}
                >
                  <span className="flex min-h-7 flex-wrap items-end gap-[3px]">
                    {marks.map((status, i) => (
                      <motion.span
                        key={i}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.25, delay: Math.min(i * 0.006, 0.5) }}
                        className={cn('w-[5px] origin-bottom rounded-[1.5px]', status === 'fail' ? 'h-7 bg-fail' : status === 'pass' ? 'h-4 bg-pass' : 'h-4 border border-muted-foreground')}
                      />
                    ))}
                  </span>
                  <span className="mt-1 block max-w-48 truncate text-sm">{moduleName(m.module)}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>{summary}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
      <p className="mt-2 px-1.5 text-sm text-muted-foreground">
        {perTick === 1 ? 'Each mark is one check.' : `Each mark is up to ${perTick} checks.`} Tall red marks failed, short green ones passed, hollow ones were skipped.
      </p>
    </div>
  );
}
