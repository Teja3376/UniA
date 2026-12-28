import { Button } from '@/components/ui/button';

export function Pager({ page, limit, total, onChange }: { page: number; limit: number; total: number; onChange: (page: number) => void }) {
  if (total <= limit) return null;
  return (
    <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground tabular-nums">{(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total.toLocaleString()}</span>
      <span className="flex gap-2">
        <Button size="sm" variant="outline" className="bg-card" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</Button>
        <Button size="sm" variant="outline" className="bg-card" disabled={page * limit >= total} onClick={() => onChange(page + 1)}>Next</Button>
      </span>
    </nav>
  );
}
