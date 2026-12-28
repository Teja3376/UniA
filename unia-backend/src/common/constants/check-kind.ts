export const CHECK_KIND = {
  PAGE: 'page',
  API: 'api',
  BUTTON: 'button',
  FIELD: 'field',
  LAYOUT: 'layout',
  AUTH: 'auth',
  A11Y: 'a11y',
  TEST: 'test',
} as const;

export type CheckKind = (typeof CHECK_KIND)[keyof typeof CHECK_KIND];

export const CHECK_KINDS = Object.values(CHECK_KIND) as readonly CheckKind[];

// What someone can switch on for a run. 'auth' and 'test' happen by themselves.
export const SELECTABLE_KINDS = ['page', 'api', 'layout', 'a11y', 'field', 'button'] as const;

// These type into or click the tested site, so they can change its data.
export const INTERACTIVE_KINDS: readonly CheckKind[] = ['field', 'button'];
