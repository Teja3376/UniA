import type { EnvironmentType } from '@/modules/projects/types';

export const ENVIRONMENT_TYPES = [
  { value: 'development', label: 'Development' }, { value: 'staging', label: 'Staging' }, { value: 'production', label: 'Production' },
] as const satisfies readonly { value: EnvironmentType; label: string }[];
