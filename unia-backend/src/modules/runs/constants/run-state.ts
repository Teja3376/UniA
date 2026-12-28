export const RUN_STATE = {
  IDLE: 'idle',
  RUNNING: 'running',
  WAITING_FOR_CREDENTIALS: 'waiting_for_credentials',
  WAITING_FOR_OTP: 'waiting_for_otp',
  WAITING_FOR_MODULES: 'waiting_for_modules',
  FINISHED: 'finished',
  FAILED: 'failed',
} as const;

export type RunState = (typeof RUN_STATE)[keyof typeof RUN_STATE];

export const RUN_STATES = Object.values(RUN_STATE) as readonly RunState[];

// States in which a run still holds the browser and blocks a new run.
export const ACTIVE_RUN_STATES: readonly RunState[] = [
  RUN_STATE.RUNNING,
  RUN_STATE.WAITING_FOR_CREDENTIALS,
  RUN_STATE.WAITING_FOR_OTP,
  RUN_STATE.WAITING_FOR_MODULES,
];
