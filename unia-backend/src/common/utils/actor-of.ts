import type { AuthenticatedUser } from '@/common/types/authenticated-user';

// The name written next to an action in the activity log.
export const actorOf = (user: AuthenticatedUser): string => user.email ?? user.userId;
