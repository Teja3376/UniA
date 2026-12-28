import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// A sheet on the bench. Used for tables and forms, not around every piece of text.
export function Panel({ title, actions, className, children }: { title?: ReactNode; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn('min-w-0 overflow-hidden rounded-md border bg-card text-card-foreground', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
