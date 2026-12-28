import { ROLES } from '@/modules/workspace/constants';

export type Role = (typeof ROLES)[number];

export interface Workspace {
  id: string;
  name: string;
  role: Role;
}
