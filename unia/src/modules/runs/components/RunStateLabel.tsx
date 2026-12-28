import { Ban, CircleCheck, CircleX, Clock, Hand, Loader, type LucideIcon } from 'lucide-react';

import { StatusChip, type StatusTone } from '@/components/common/StatusChip';
import type { RunState } from '@/modules/runs/types';

const STATES: Record<RunState, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  queued: { label: 'Waiting to start', icon: Clock, tone: 'neutral' },
  running: { label: 'Running', icon: Loader, tone: 'running' },
  waiting_for_credentials: { label: 'Needs sign-in', icon: Hand, tone: 'warning' },
  waiting_for_otp: { label: 'Needs a code', icon: Hand, tone: 'warning' },
  waiting_for_modules: { label: 'Needs your choice', icon: Hand, tone: 'warning' },
  finalizing: { label: 'Saving report', icon: Loader, tone: 'running' },
  cancelling: { label: 'Cancelling', icon: Loader, tone: 'muted' },
  cancelled: { label: 'Cancelled', icon: Ban, tone: 'muted' },
  finished: { label: 'Finished', icon: CircleCheck, tone: 'pass' },
  failed: { label: 'Stopped', icon: CircleX, tone: 'fail' },
};

// "Finished" alone would read as "all good", so a finished run says whether checks failed.
export function RunStateLabel({ state, failed = 0 }: { state: RunState; failed?: number }) {
  const { label, icon: Icon, tone }: (typeof STATES)[RunState] =
    state === 'finished' && failed > 0 ? { label: `${failed.toLocaleString()} failed`, icon: CircleX, tone: 'fail' }
    : state === 'finished' ? { ...STATES.finished, label: 'Passed' } : STATES[state];
  return <StatusChip tone={tone} icon={Icon} spin={Icon === Loader}>{label}</StatusChip>;
}
