import type { RunState } from '@/modules/runs/types';

const TONES = {
  neutral: 'bg-muted text-ink-2',
  accent: 'bg-accent-soft text-accent',
  warning: 'bg-warning-soft text-warning',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
};

const LABELS: Record<RunState, { text: string; tone: keyof typeof TONES }> = {
  idle: { text: 'Idle', tone: 'neutral' },
  running: { text: 'Running', tone: 'accent' },
  waiting_for_credentials: { text: 'Waiting for sign-in', tone: 'warning' },
  waiting_for_otp: { text: 'Waiting for code', tone: 'warning' },
  waiting_for_modules: { text: 'Waiting for module choice', tone: 'warning' },
  finished: { text: 'Finished', tone: 'success' },
  failed: { text: 'Failed', tone: 'danger' },
};

export function StatusPill({ state, detail }: { state: RunState; detail?: string }) {
  const { text, tone } = LABELS[state];
  return (
    <span className={`whitespace-nowrap rounded-lg px-2.5 py-0.5 text-xs ${TONES[tone]}`}>
      {detail ? `${text} · ${detail}` : text}
    </span>
  );
}

export default StatusPill;
