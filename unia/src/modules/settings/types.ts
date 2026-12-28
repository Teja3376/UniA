import type { Role } from '@/modules/workspace/types';

export interface Member { userId: string; email: string | null; role: Role; createdAt: string }

export interface AuditEvent { id: string; actor: string; action: string; detail: string; createdAt: string }
