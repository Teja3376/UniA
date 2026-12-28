'use client';

import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { formatDate } from '@/lib/format';
import { useAuditEvents } from '@/modules/settings/hooks/useAuditEvents';

const readable = (action: string) => action.replace('api_key', 'API key').replaceAll('_', ' ').replace('.', ' ').replace(/^./, (c) => c.toUpperCase());

export function ActivityPanel() {
  const { data, error, refetch } = useAuditEvents();

  return (
    <Panel title="Activity" actions={<span className="text-sm text-muted-foreground">Last 200 events</span>}>
      {!data ? <div className="p-4">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading rows={3} />}</div> : data.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nothing yet.</p> : (
        <ul tabIndex={0} aria-label="Recent activity" className="max-h-[32rem] divide-y overflow-y-auto text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset">
          {data.map((event) => (
            <li key={event.id} className="grid gap-x-4 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto]">
              <span className="break-words"><span className="font-medium">{readable(event.action)}</span>{event.detail && `: ${event.detail}`}</span>
              <span className="text-muted-foreground">{event.actor}, {formatDate(event.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
