import type { CheckKind, RunState } from '@/modules/runs/types';

const ENDED: readonly RunState[] = ['finished', 'failed', 'cancelled'];

export const isActive = (state: RunState): boolean => !ENDED.includes(state);

export const canCancel = (state: RunState): boolean => isActive(state) && state !== 'finalizing' && state !== 'cancelling';

export const KINDS: Record<CheckKind, { label: string; about: string }> = {
  page: { label: 'Page loads', about: 'Each page opens without an error status or script crash' },
  api: { label: 'API calls', about: 'Requests a page makes come back with a good status' },
  layout: { label: 'Layout', about: 'Nothing overflows or breaks on phone, tablet and desktop widths' },
  a11y: { label: 'Accessibility', about: 'Automated WCAG 2.2 A and AA rules' },
  field: { label: 'Form fields', about: 'Types into fields to test their validation' },
  button: { label: 'Buttons', about: 'Clicks buttons and watches for errors' },
  auth: { label: 'Sign-in', about: 'Signing in to the tested site' },
  test: { label: 'Test cases', about: 'Your saved steps' },
};

export const AUTOMATIC_KINDS = ['page', 'api', 'layout', 'a11y'] as const satisfies readonly CheckKind[];

export const INTERACTIVE_KINDS = ['field', 'button'] as const satisfies readonly CheckKind[];

export const moduleName = (module: string): string => (module === '/' ? 'Home' : module);
