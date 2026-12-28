'use client';

import { useQuery } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Choice } from '@/components/choice';
import { Confirm } from '@/components/confirm';
import { PageHeader, Panel } from '@/components/page';
import { EmptyState, ErrorState, FormError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useSave } from '@/hooks/use-save';
import { formatDate } from '@/lib/format';
import { api, get } from '@/lib/http-client';
import { useProjects } from '@/modules/projects/api';
import type { RunState } from '@/modules/runs/api';
import { LastRun } from '@/modules/runs/ui';
import { useSuites } from '@/modules/suites/api';
import { useWorkspace } from '@/modules/workspace/workspace';

interface Schedule {
  id: string; name: string; projectId: string; environmentId: string; suiteId: string | null; frequency: 'daily' | 'weekly'; weekday: number;
  timeOfDay: string; timezone: string; enabled: boolean; nextRunAt: string | null; lastError: string | null;
  projectName: string; environmentName: string; suiteName: string | null; lastRun: { id: string; state: RunState; createdAt: string } | null;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, i) => ({ value: String(i), label }));
const FREQUENCIES = [{ value: 'daily', label: 'Every day' }, { value: 'weekly', label: 'Every week' }] as const;

export default function SchedulesPage() {
  const { workspace, can } = useWorkspace();
  const editable = can('editor');
  const { data, error, refetch } = useQuery({ queryKey: ['schedules', workspace.id], queryFn: () => get<Schedule[]>(`/organizations/${workspace.id}/schedules`) });
  const update = useSave(({ id, enabled }: { id: string; enabled: boolean }) => api.patch(`/schedules/${id}`, { enabled }));
  const remove = useSave((id: string) => api.delete(`/schedules/${id}`), { done: 'Schedule deleted' });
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

function ScheduleDialog({ schedule, trigger }: { schedule?: Schedule; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader><DialogTitle>{schedule ? 'Edit schedule' : 'New schedule'}</DialogTitle><DialogDescription>If the site needs a sign-in, save it on the environment first.</DialogDescription></DialogHeader>
        <ScheduleForm schedule={schedule} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ScheduleForm({ schedule, onDone }: { schedule?: Schedule; onDone: () => void }) {
  const { data: projects } = useProjects();
  // An existing schedule stays in its project.
  const options = (projects ?? []).filter((p) => !schedule || p.id === schedule.projectId).flatMap((p) => p.environments.map((e) => ({ value: e.id, label: `${p.name}: ${e.name}`, projectId: p.id })));
  const [environmentId, setEnvironmentId] = useState(schedule?.environmentId);
  const chosen = options.find((o) => o.value === environmentId) ?? options[0];
  const { data: suites } = useSuites(chosen?.projectId);
  const [suiteId, setSuiteId] = useState(schedule?.suiteId ?? 'none');
  const [frequency, setFrequency] = useState(schedule?.frequency ?? 'daily');
  const [weekday, setWeekday] = useState(String(schedule?.weekday ?? 1));
  const save = useSave((input: object) => (schedule ? api.patch(`/schedules/${schedule.id}`, input) : api.post('/schedules', input)), {
    done: schedule ? 'Schedule saved' : 'Schedule created', inlineError: true, onSuccess: onDone,
  });
  if (projects && !chosen) return <p className="text-sm">Create a project first. A schedule needs something to test.</p>;
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        save.mutate({
          name: form.get('name'), environmentId: chosen?.value, suiteId: suites?.some((s) => s.id === suiteId) ? suiteId : null,
          frequency, weekday: Number(weekday), timeOfDay: form.get('timeOfDay'), timezone: form.get('timezone'),
        });
      }}
    >
      <FieldGroup>
        <Field><FieldLabel htmlFor="schedule-name">Name</FieldLabel><Input id="schedule-name" name="name" defaultValue={schedule?.name} placeholder="Nightly check" maxLength={100} required /></Field>
        <Field><FieldLabel htmlFor="schedule-environment">Where to run</FieldLabel><Choice id="schedule-environment" value={chosen?.value} onChange={setEnvironmentId} options={options} /></Field>
        <Field><FieldLabel htmlFor="schedule-suite">What to run</FieldLabel><Choice id="schedule-suite" value={suites?.some((s) => s.id === suiteId) ? suiteId : 'none'} onChange={setSuiteId} options={[{ value: 'none', label: 'Standard checks' }, ...(suites ?? []).map((s) => ({ value: s.id, label: s.name }))]} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field><FieldLabel htmlFor="schedule-frequency">How often</FieldLabel><Choice id="schedule-frequency" value={frequency} onChange={setFrequency} options={FREQUENCIES} /></Field>
          {frequency === 'weekly' && <Field><FieldLabel htmlFor="schedule-day">Day</FieldLabel><Choice id="schedule-day" value={weekday} onChange={setWeekday} options={DAYS} /></Field>}
          <Field><FieldLabel htmlFor="schedule-time">Time</FieldLabel><Input id="schedule-time" name="timeOfDay" type="time" defaultValue={schedule?.timeOfDay ?? '02:00'} required /></Field>
          <Field>
            <FieldLabel htmlFor="schedule-zone">Time zone</FieldLabel>
            <Input id="schedule-zone" name="timezone" list="zones" defaultValue={schedule?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone} required />
            <datalist id="zones">{Intl.supportedValuesOf('timeZone').map((zone) => <option key={zone} value={zone} />)}</datalist>
          </Field>
        </div>
      </FieldGroup>
      <FormError error={save.error} />
      <DialogFooter><Button type="submit" loading={save.isPending} disabled={!chosen}>{schedule ? 'Save changes' : 'Create schedule'}</Button></DialogFooter>
    </form>
  );
}
