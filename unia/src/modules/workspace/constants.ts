import type { Role } from '@/modules/workspace/types';

export const ROLES = ['viewer', 'editor', 'admin', 'owner'] as const;

export const atLeast = (role: Role, needed: Role): boolean => ROLES.indexOf(role) >= ROLES.indexOf(needed);
