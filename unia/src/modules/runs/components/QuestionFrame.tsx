import type { ReactNode } from 'react';

export function QuestionFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-live="polite" className="rounded-md border border-warning bg-warning-soft p-4">
      <h2 className="font-semibold text-warning">{title}</h2>
      {children}
      <p className="mt-3 text-sm">The run stops if nobody answers within 15 minutes.</p>
    </section>
  );
}
