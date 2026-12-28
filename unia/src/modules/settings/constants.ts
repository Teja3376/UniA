import type { Role } from '@/modules/workspace/types';

export const ROLE_OPTIONS = [
  { value: 'viewer', label: 'Viewer: reads results' }, { value: 'editor', label: 'Editor: also runs and edits tests' },
  { value: 'admin', label: 'Admin: also invites and manages keys' }, { value: 'owner', label: 'Owner: also manages people' },
] as const satisfies readonly { value: Role; label: string }[];
