'use client';

import { Input } from '@/components/ui/input';
import type { PageEntry } from '@/modules/projects/types';

export function ModuleInput({ page, disabled, onSave }: { page: PageEntry; disabled: boolean; onSave: (module: string) => void }) {
  return (
    <Input
      aria-label={`Module of ${page.path}`} list="module-names" defaultValue={page.module} maxLength={200} disabled={disabled} className="h-8 w-36"
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      onBlur={(e) => {
        const next = e.currentTarget.value.trim();
        if (next && next !== page.module) onSave(next);
        else e.currentTarget.value = page.module;
      }}
    />
  );
}
