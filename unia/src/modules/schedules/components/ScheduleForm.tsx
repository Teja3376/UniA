'use client';

import { useState, type FormEvent } from 'react';

import { Choice } from '@/components/common/Choice';
import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useProjects } from '@/modules/projects/hooks/useProjects';
import { DAYS, FREQUENCIES } from '@/modules/schedules/constants';
import { useSaveSchedule } from '@/modules/schedules/hooks/useSaveSchedule';
import type { Schedule } from '@/modules/schedules/types';
import { useSuites } from '@/modules/suites/hooks/useSuites';

export function ScheduleForm({ schedule, onDone }: { schedule?: Schedule; onDone: () => void }) {
  const [environmentId, setEnvironmentId] = useState(schedule?.environmentId);
  const [suiteId, setSuiteId] = useState(schedule?.suiteId ?? 'none');
  const [frequency, setFrequency] = useState(schedule?.frequency ?? 'daily');
  const [weekday, setWeekday] = useState(String(schedule?.weekday ?? 1));
  const { data: projects } = useProjects();
  // An existing schedule stays in its project.
  const options = (projects ?? []).filter((p) => !schedule || p.id === schedule.projectId).flatMap((p) => p.environments.map((e) => ({ value: e.id, label: `${p.name}: ${e.name}`, projectId: p.id })));
  const chosen = options.find((o) => o.value === environmentId) ?? options[0];
  const { data: suites } = useSuites(chosen?.projectId);
  const save = useSaveSchedule(schedule, onDone);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({
      name: form.get('name'), environmentId: chosen?.value, suiteId: suites?.some((s) => s.id === suiteId) ? suiteId : null,
      frequency, weekday: Number(weekday), timeOfDay: form.get('timeOfDay'), timezone: form.get('timezone'),
    });
  }

  if (projects && !chosen) return <p className="text-sm">Create a project first. A schedule needs something to test.</p>;
  return (
    <form className="grid gap-6" onSubmit={handleSubmit}>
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
