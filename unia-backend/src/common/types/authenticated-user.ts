import type { Request } from 'express';

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };
