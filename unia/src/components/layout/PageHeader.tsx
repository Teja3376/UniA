import type { ReactNode } from 'react';

import { Breadcrumbs, type Crumb } from '@/components/navigation/Breadcrumbs';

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
