'use client';

import { CalendarClock } from 'lucide-react';

import { Confirm } from '@/components/common/Confirm';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { formatDate } from '@/lib/format';
import { LastRun } from '@/modules/runs/components/LastRun';
import { ScheduleDialog } from '@/modules/schedules/components/ScheduleDialog';
import { DAYS } from '@/modules/schedules/constants';
import { useDeleteSchedule } from '@/modules/schedules/hooks/useDeleteSchedule';
import { useSchedules } from '@/modules/schedules/hooks/useSchedules';
import { useToggleSchedule } from '@/modules/schedules/hooks/useToggleSchedule';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function SchedulesPage() {
  const { can } = useWorkspace();
  const editable = can('editor');
  const { data, error, refetch } = useSchedules();
  const update = useToggleSchedule();
  const remove = useDeleteSchedule();
  const create = editable && <ScheduleDialog trigger={<Button>New schedule</Button>} />;

  return (
    <>
      <PageHeader title="Schedules" description="Repeat a run by itself. It tests everything it finds, so nobody has to choose modules." actions={create} />
      {!data ? (error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />) : data.length === 0 ? (
        <EmptyState icon={CalendarClock} title="Nothing scheduled">Run a suite every night, and a broken page is waiting for you in the morning instead of for your customers.</EmptyState>
      ) : (
        <Panel>
          <ul className="divide-y">
            {data.map((s) => (
              <li key={s.id} className="grid gap-3 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_auto] md:items-center">
                <div className="min-w-0">
                  <h2 className="font-semibold">{s.name}</h2>
                  <p className="text-sm text-muted-foreground">{s.projectName}, {s.environmentName}: {s.suiteName ?? 'standard checks'}</p>
                </div>
                <div className="min-w-0 text-sm">
                  <p>{s.frequency === 'daily' ? 'Every day' : `Every ${DAYS[s.weekday].label}`} at {s.timeOfDay} ({s.timezone})</p>
                  {s.enabled && s.nextRunAt && <p className="text-muted-foreground">Next: {formatDate(s.nextRunAt)} your time</p>}
                  {s.lastError ? <p className="text-fail">Last time: {s.lastError}</p> : s.lastRun && <LastRun run={s.lastRun} />}
                </div>
                <div className="flex items-center gap-2">
                  <label className="mr-1 flex items-center gap-2 text-sm"><Switch checked={s.enabled} disabled={!editable || update.isPending} onCheckedChange={(enabled) => update.mutate({ id: s.id, enabled })} />{s.enabled ? 'On' : 'Off'}</label>
                  {editable && (
                    <>
                      <ScheduleDialog schedule={s} trigger={<Button size="sm" variant="secondary">Edit</Button>} />
                      <Confirm trigger={<Button size="sm" variant="destructive">Delete</Button>} title={`Delete ${s.name}?`} action="Delete schedule" onConfirm={() => remove.mutate(s.id)}>Runs it already started stay.</Confirm>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
