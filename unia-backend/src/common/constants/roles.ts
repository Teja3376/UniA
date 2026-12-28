export const ROLES = ['viewer', 'editor', 'admin', 'owner'] as const;
export type Role = (typeof ROLES)[number];
export const INVITE_ROLES = ['viewer', 'editor', 'admin'] as const;
