import type { ReactNode } from 'react';

import { Breadcrumbs, type Crumb } from '@/components/breadcrumbs';
import { cn } from '@/lib/utils';

interface HeaderProps {
  title: ReactNode;
  // The pages above this one. `current` names this page when the title is not plain text.
  parents?: Crumb[];
  current?: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, parents, current, description, actions }: HeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {parents && <Breadcrumbs parents={parents} current={current ?? String(title)} />}
        <h1 className="text-2xl font-semibold tracking-tight text-balance break-words">{title}</h1>
        {description && <div className="mt-1 max-w-[75ch] text-sm break-words text-muted-foreground">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

// A sheet on the bench. Used for tables and forms, not around every piece of text.
export function Panel({ title, actions, className, children }: { title?: ReactNode; actions?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn('min-w-0 rounded-md border bg-card text-card-foreground', className)}>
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
