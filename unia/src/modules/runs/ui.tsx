'use client';

import {
  Ban, Check, CircleCheck, CircleDashed, CircleX, Clock, Hand, Loader, Minus, X, type LucideIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';

import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDate, formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  AUTOMATIC_KINDS, INTERACTIVE_KINDS, KINDS, isActive, type CheckKind, type CheckStatus, type ModuleCounts, type RunListItem, type RunState,
} from './api';

const STATES: Record<RunState, { label: string; icon: LucideIcon; tone: string }> = {
  queued: { label: 'Waiting to start', icon: Clock, tone: 'text-muted-foreground' },
  running: { label: 'Running', icon: Loader, tone: 'text-primary' },
  waiting_for_credentials: { label: 'Needs sign-in', icon: Hand, tone: 'text-warning' },
  waiting_for_otp: { label: 'Needs a code', icon: Hand, tone: 'text-warning' },
  waiting_for_modules: { label: 'Needs your choice', icon: Hand, tone: 'text-warning' },
  finalizing: { label: 'Saving report', icon: Loader, tone: 'text-primary' },
  cancelling: { label: 'Cancelling', icon: Loader, tone: 'text-muted-foreground' },
  cancelled: { label: 'Cancelled', icon: Ban, tone: 'text-muted-foreground' },
  finished: { label: 'Finished', icon: CircleCheck, tone: 'text-pass' },
  failed: { label: 'Stopped', icon: CircleX, tone: 'text-fail' },
};

// "Finished" alone would read as "all good", so a finished run says whether checks failed.
export function RunStateLabel({ state, failed = 0 }: { state: RunState; failed?: number }) {
  const { label, icon: Icon, tone } =
    state === 'finished' && failed > 0 ? { label: `${failed.toLocaleString()} failed`, icon: CircleX, tone: 'text-fail' }
    : state === 'finished' ? { ...STATES.finished, label: 'Passed' } : STATES[state];
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-medium whitespace-nowrap', tone)}>
      <Icon aria-hidden className={cn('size-4', Icon === Loader && 'animate-spin motion-reduce:animate-none')} />{label}
    </span>
  );
}

const STATUS: Record<CheckStatus, { label: string; icon: LucideIcon; tone: string }> = {
  pass: { label: 'Passed', icon: Check, tone: 'text-pass' },
  fail: { label: 'Failed', icon: X, tone: 'text-fail' },
  skip: { label: 'Skipped', icon: Minus, tone: 'text-muted-foreground' },
};

export function CheckStatusLabel({ status }: { status: CheckStatus }) {
  const { label, icon: Icon, tone } = STATUS[status];
  return <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', tone)}><Icon aria-hidden className="size-4" />{label}</span>;
}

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

export const moduleName = (module: string): string => (module === '/' ? 'Home' : module);

export function Counts({ passed, failed, skipped }: { passed: number; failed: number; skipped: number }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      <span className={failed > 0 ? 'font-semibold text-fail' : undefined}>{failed} failed</span>, {passed} passed{skipped > 0 && `, ${skipped} skipped`}
    </span>
  );
}

const TRIGGERS = { manual: 'By hand', schedule: 'Schedule', ci: 'Pipeline' } as const;

export function RunsTable({ runs, showProject = true }: { runs: RunListItem[]; showProject?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Result</TableHead>
          <TableHead>{showProject ? 'Project' : 'Environment'}</TableHead>
          <TableHead className="hidden sm:table-cell">Checks</TableHead>
          <TableHead className="hidden lg:table-cell">Started by</TableHead>
          <TableHead className="hidden md:table-cell">Took</TableHead>
          <TableHead className="pr-4">Created</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((run) => (
          <TableRow key={run.id} className="relative">
            <TableCell className="pl-4">
              <Link href={`/runs/${run.id}`} className="rounded-sm after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <RunStateLabel state={run.state} failed={run.failed} />
              </Link>
            </TableCell>
            <TableCell>
              {showProject && <div className="font-medium">{run.projectName}</div>}
              <div className={showProject ? 'text-muted-foreground' : undefined}>{run.environmentName}{run.suiteName && `, ${run.suiteName}`}</div>
            </TableCell>
            <TableCell className="hidden sm:table-cell"><Counts {...run} /></TableCell>
            <TableCell className="hidden max-w-52 truncate lg:table-cell">{run.trigger === 'manual' ? run.createdBy : `${TRIGGERS[run.trigger]}: ${run.createdBy ?? ''}`}</TableCell>
            <TableCell className="hidden tabular-nums md:table-cell">
              {run.startedAt && run.finishedAt ? formatDuration((Date.parse(run.finishedAt) - Date.parse(run.startedAt)) / 1000) : isActive(run.state) ? 'In progress' : 'Didn’t start'}
            </TableCell>
            <TableCell className="pr-4 whitespace-nowrap">{formatDate(run.createdAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Used by "New run" and by suites, so both explain interactive checks the same way.
export function KindPicker({ value, onChange, interactive }: { value: CheckKind[]; onChange: (kinds: CheckKind[]) => void; interactive: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[...AUTOMATIC_KINDS, ...INTERACTIVE_KINDS].map((kind) => {
        const disabled = !interactive && (INTERACTIVE_KINDS as readonly CheckKind[]).includes(kind);
        return (
          <Field key={kind} orientation="horizontal" data-disabled={disabled}>
            <Checkbox
              id={`kind-${kind}`}
              checked={value.includes(kind) && !disabled}
              disabled={disabled}
              onCheckedChange={(on) => onChange(on === true ? [...value, kind] : value.filter((k) => k !== kind))}
            />
            <FieldContent>
              <FieldLabel htmlFor={`kind-${kind}`}>{KINDS[kind].label}</FieldLabel>
              <FieldDescription>{disabled ? 'Off: this environment uses safe inspection' : KINDS[kind].about}</FieldDescription>
            </FieldContent>
          </Field>
        );
      })}
    </div>
  );
}

export function LastRun({ run }: { run: { id: string; state: RunState; failed?: number; createdAt: string } | null }) {
  if (!run) return <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CircleDashed aria-hidden className="size-4" />Not run yet</span>;
  return (
    <Link href={`/runs/${run.id}`} className="inline-flex flex-wrap items-center gap-x-2 underline-offset-4 hover:underline">
      <RunStateLabel state={run.state} failed={run.failed} /><span className="text-sm text-muted-foreground">{formatDate(run.createdAt)}</span>
    </Link>
  );
}

