export const CHECK_STATUS = {
  PASS: 'pass',
  FAIL: 'fail',
  SKIP: 'skip',
} as const;

export type CheckStatus = (typeof CHECK_STATUS)[keyof typeof CHECK_STATUS];

export const CHECK_STATUSES = Object.values(CHECK_STATUS) as readonly CheckStatus[];
