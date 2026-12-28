export const RUN_STATE = {
  QUEUED: 'queued',
  RUNNING: 'running',
  WAITING_FOR_CREDENTIALS: 'waiting_for_credentials',
  WAITING_FOR_OTP: 'waiting_for_otp',
  WAITING_FOR_MODULES: 'waiting_for_modules',
  FINALIZING: 'finalizing',
  CANCELLING: 'cancelling',
  CANCELLED: 'cancelled',
  FINISHED: 'finished',
  FAILED: 'failed',
} as const;

export type RunState = (typeof RUN_STATE)[keyof typeof RUN_STATE];

export const RUN_STATES = Object.values(RUN_STATE) as readonly RunState[];

// The crawl is under way and can still be cancelled.
export const WORKING_STATES: readonly RunState[] = [
  RUN_STATE.RUNNING,
  RUN_STATE.WAITING_FOR_CREDENTIALS,
  RUN_STATE.WAITING_FOR_OTP,
  RUN_STATE.WAITING_FOR_MODULES,
];

// A worker holds the run and must keep sending heartbeats.
export const HELD_STATES: readonly RunState[] = [...WORKING_STATES, RUN_STATE.FINALIZING, RUN_STATE.CANCELLING];
export const ACTIVE_RUN_STATES: readonly RunState[] = [RUN_STATE.QUEUED, ...HELD_STATES];
