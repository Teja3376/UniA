import type { ReactNode } from 'react';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

interface Props<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  label: string;
}

// A short filter. Tabs would promise a panel per option, which a filter doesn't have.
export function Segmented<T extends string>({ value, onChange, options, label }: Props<T>) {
  return (
    <ToggleGroup type="single" spacing={0} aria-label={label} value={value} onValueChange={(next) => next && onChange(next as T)} className="max-w-full overflow-x-auto rounded-lg border bg-card">
      {options.map((option) => <ToggleGroupItem key={option.value} value={option.value} className="text-muted-foreground data-[state=on]:bg-selected data-[state=on]:text-selected-foreground">{option.label}</ToggleGroupItem>)}
    </ToggleGroup>
  );
}
