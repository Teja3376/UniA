import { Skeleton } from '@/components/ui/skeleton';

export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-11 w-full bg-secondary" />)}
    </div>
  );
}
