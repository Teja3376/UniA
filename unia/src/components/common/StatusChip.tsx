import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const TONES = {
  pass: 'border-pass/40 bg-pass-soft text-pass',
  fail: 'border-fail/40 bg-fail-soft text-fail',
  warning: 'border-warning/40 bg-warning-soft text-warning',
  running: 'border-brand/40 bg-brand-soft text-brand',
  neutral: 'border-border bg-muted text-foreground',
  muted: 'border-dashed border-border bg-transparent text-muted-foreground',
} as const;

export type StatusTone = keyof typeof TONES;

// Says what state something is in. It is never a button: the words and icon carry the meaning, not only the colour.
export function StatusChip({ tone, icon: Icon, spin, children }: { tone: StatusTone; icon: LucideIcon; spin?: boolean; children: ReactNode }) {
  return (
    <span data-slot="status-chip" data-tone={tone} className={cn('inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium tracking-normal whitespace-nowrap', TONES[tone])}>
      <Icon aria-hidden className={cn('size-3.5 shrink-0', spin && 'animate-spin motion-reduce:animate-none')} />{children}
    </span>
  );
}
