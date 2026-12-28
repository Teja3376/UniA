'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import { AUTOMATIC_KINDS, INTERACTIVE_KINDS, KINDS } from '@/modules/runs/constants';
import type { CheckKind } from '@/modules/runs/types';

// Used by "New run" and by suites, so both explain interactive checks the same way.
export function KindPicker({ value, onChange, interactive }: { value: CheckKind[]; onChange: (kinds: CheckKind[]) => void; interactive: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[...AUTOMATIC_KINDS, ...INTERACTIVE_KINDS].map((kind) => {
        const disabled = !interactive && (INTERACTIVE_KINDS as readonly CheckKind[]).includes(kind);
        return (
          <Field key={kind} orientation="horizontal" data-disabled={disabled}>
            <Checkbox
              id={`kind-${kind}`}
              checked={value.includes(kind) && !disabled}
              disabled={disabled}
              onCheckedChange={(on) => onChange(on === true ? [...value, kind] : value.filter((k) => k !== kind))}
            />
            <FieldContent>
              <FieldLabel htmlFor={`kind-${kind}`}>{KINDS[kind].label}</FieldLabel>
              <FieldDescription>{disabled ? 'Off: this environment uses safe inspection' : KINDS[kind].about}</FieldDescription>
            </FieldContent>
          </Field>
        );
      })}
    </div>
  );
}
