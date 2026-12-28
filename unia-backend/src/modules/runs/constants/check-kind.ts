export const CHECK_KIND = {
  PAGE: 'page',
  API: 'api',
  BUTTON: 'button',
  FIELD: 'field',
  LAYOUT: 'layout',
  AUTH: 'auth',
} as const;

export type CheckKind = (typeof CHECK_KIND)[keyof typeof CHECK_KIND];

export const CHECK_KINDS = Object.values(CHECK_KIND) as readonly CheckKind[];
