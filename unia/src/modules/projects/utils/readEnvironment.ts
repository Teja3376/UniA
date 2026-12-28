import type { FormEvent } from 'react';

import type { EnvironmentType, Safety } from '@/modules/projects/types';

// Reads the fields below back out of the submitted form.
export function readEnvironment(event: FormEvent<HTMLFormElement>, editing: boolean) {
  const form = new FormData(event.currentTarget);
  const text = (name: string) => String(form.get(name) ?? '').trim();
  return {
    name: text('environmentName'),
    safety: (text('safety') || 'inspect') as Safety,
    excludedPaths: text('excludedPaths').split('\n').map((line) => line.trim()).filter(Boolean),
    maxPages: Number(text('maxPages')),
    maxDepth: Number(text('maxDepth')),
    ...(editing ? {} : { type: text('type') as EnvironmentType, baseUrl: text('baseUrl'), authorized: form.get('authorized') === 'on' }),
  };
}
