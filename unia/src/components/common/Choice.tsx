import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Props<T extends string> {
  value: T | undefined;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  placeholder?: string;
  id?: string;
  label?: string;
  className?: string;
  disabled?: boolean;
}

// shadcn Select for the usual case: one value from a list. Pass `label` when there is no visible one.
export function Choice<T extends string>({ value, onChange, options, placeholder, id, label, className, disabled }: Props<T>) {
  return (
    <Select value={value ?? ''} onValueChange={(next) => next && onChange(next as T)} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} className={className ?? 'w-full'}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        {options.map((option) => <SelectItem key={option.value} value={option.value} disabled={option.disabled}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
