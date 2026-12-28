'use client';

import { useState, type FormEvent } from 'react';

import { Choice } from '@/components/choice';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { ENVIRONMENT_TYPES, type Environment, type EnvironmentType, type Safety } from './api';

// Reads the fields below back out of the submitted form.
export function readEnvironment(event: FormEvent<HTMLFormElement>, editing: boolean) {
  const form = new FormData(event.currentTarget);
  const text = (name: string) => String(form.get(name) ?? '').trim();
  return {
    name: text('environmentName'),
    safety: (text('safety') || 'inspect') as Safety,
    excludedPaths: text('excludedPaths').split('\n').map((line) => line.trim()).filter(Boolean),
    maxPages: Number(text('maxPages')),
    maxDepth: Number(text('maxDepth')),
    ...(editing ? {} : { type: text('type') as EnvironmentType, baseUrl: text('baseUrl'), authorized: form.get('authorized') === 'on' }),
  };
}

export function EnvironmentFields({ environment }: { environment?: Environment }) {
  const [type, setType] = useState<EnvironmentType>(environment?.type ?? 'staging');
  const [safety, setSafety] = useState<Safety>(environment?.safety ?? 'inspect');
  const production = type === 'production';
  return (
    <FieldGroup>
      {!environment && (
        <Field>
          <FieldLabel htmlFor="baseUrl">Website address</FieldLabel>
          <Input id="baseUrl" name="baseUrl" type="url" placeholder="https://staging.example.com" maxLength={2000} required />
          <FieldDescription>Runs start here and stay on this site. It can’t be changed later: add another environment instead.</FieldDescription>
        </Field>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="environmentName">Environment name</FieldLabel>
          <Input id="environmentName" name="environmentName" defaultValue={environment?.name ?? 'Staging'} maxLength={60} required />
        </Field>
        {!environment && (
          <Field>
            <FieldLabel htmlFor="type">Kind of environment</FieldLabel>
            <Choice id="type" value={type} onChange={setType} options={ENVIRONMENT_TYPES} />
            <input type="hidden" name="type" value={type} />
          </Field>
        )}
      </div>
      <FieldSet>
        <FieldLegend variant="label">What UniA may do there</FieldLegend>
        <RadioGroup value={production ? 'inspect' : safety} onValueChange={(value) => setSafety(value as Safety)}>
          <Field orientation="horizontal">
            <RadioGroupItem value="inspect" id="inspect" />
            <FieldContent>
              <FieldLabel htmlFor="inspect">Safe inspection</FieldLabel>
              <FieldDescription>Opens pages and looks. Types and clicks only to sign in.</FieldDescription>
            </FieldContent>
          </Field>
          <Field orientation="horizontal" data-disabled={production}>
            <RadioGroupItem value="interactive" id="interactive" disabled={production} />
            <FieldContent>
              <FieldLabel htmlFor="interactive">Allow interaction</FieldLabel>
              <FieldDescription>
                {production ? 'Not available for production.' : 'Also types into fields and clicks buttons, which can change data. Buttons named like delete, pay or send are always left alone.'}
              </FieldDescription>
            </FieldContent>
          </Field>
        </RadioGroup>
        <input type="hidden" name="safety" value={production ? 'inspect' : safety} />
      </FieldSet>
      <Field>
        <FieldLabel htmlFor="excludedPaths">Paths to leave out</FieldLabel>
        <Textarea id="excludedPaths" name="excludedPaths" rows={2} placeholder={'/admin\n/billing'} defaultValue={environment?.excludedPaths.join('\n')} />
        <FieldDescription>One per line. Everything under a path is left out too.</FieldDescription>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="maxPages">Most pages per run</FieldLabel>
          <Input id="maxPages" name="maxPages" type="number" min={1} max={500} defaultValue={environment?.maxPages ?? 25} required />
        </Field>
        <Field>
          <FieldLabel htmlFor="maxDepth">Clicks away from the start</FieldLabel>
          <Input id="maxDepth" name="maxDepth" type="number" min={0} max={10} defaultValue={environment?.maxDepth ?? 3} required />
        </Field>
      </div>
      {!environment && (
        <Field orientation="horizontal">
          <Checkbox id="authorized" name="authorized" required />
          <FieldContent>
            <FieldLabel htmlFor="authorized">I own this site or have permission to test it</FieldLabel>
            <FieldDescription>Your name and the time are recorded with this.</FieldDescription>
          </FieldContent>
        </Field>
      )}
    </FieldGroup>
  );
}
