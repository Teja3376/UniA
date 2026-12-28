import type { ReactNode } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type Props = Omit<ButtonProps, 'size' | 'variant' | 'children' | 'asChild' | 'fullWidth' | 'leadingIcon' | 'trailingIcon' | 'aria-label'> & {
  label: string;
  icon: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
};

// A button with only an icon. `label` is its name for screen readers and its tooltip.
export function IconButton({ label, icon, size = 'md', variant = 'ghost', ...props }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" size={`icon-${size}`} variant={variant} aria-label={label} {...props}>{icon}</Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
