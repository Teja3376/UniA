'use client';

import { useState, type FormEvent, type ReactNode } from 'react';

import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSave } from '@/hooks/use-save';
import { plural } from '@/lib/format';
import { api } from '@/lib/http-client';
import type { ModuleInfo, Run } from './api';
import { moduleName } from './ui';

// What the run is waiting for. It stops by itself if nobody answers within 15 minutes.
export function PausePanel({ run }: { run: Run }) {
  if (run.state === 'waiting_for_credentials') return <SignIn run={run} />;
  if (run.state === 'waiting_for_otp') return <Code run={run} />;
  return <Modules runId={run.id} modules={run.modules ?? []} />;
}

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-live="polite" className="rounded-md border border-warning bg-warning-soft p-4">
      <h2 className="font-semibold text-warning">{title}</h2>
      {children}
      <p className="mt-3 text-sm">The run stops if nobody answers within 15 minutes.</p>
    </section>
  );
}

function SignIn({ run }: { run: Run }) {
  const answer = useSave((login: object) => api.post(`/runs/${run.id}/auth`, login), { inlineError: true });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    answer.mutate({ email: form.get('login'), password: form.get('site-password') });
  }
  return (
    <Frame title={`${run.authPage ?? 'This site'} asks for a sign-in`}>
      <form onSubmit={submit} className="mt-3 grid max-w-2xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field><FieldLabel htmlFor="login">Email or username</FieldLabel><Input id="login" name="login" autoComplete="off" className="bg-card" required /></Field>
        <Field><FieldLabel htmlFor="site-password">Password</FieldLabel><Input id="site-password" name="site-password" type="password" autoComplete="off" className="bg-card" required /></Field>
        <Button type="submit" loading={answer.isPending}>Sign in</Button>
      </form>
      <p className="mt-2 text-sm">Used once for this run, then deleted. Use a test account.</p>
      <FormError error={answer.error} />
    </Frame>
  );
}

function Code({ run }: { run: Run }) {
  const answer = useSave((otp: string) => api.post(`/runs/${run.id}/auth`, { otp }), { inlineError: true });
  return (
    <Frame title="The site sent a one-time code">
      <form className="mt-3 flex items-end gap-3" onSubmit={(event) => { event.preventDefault(); answer.mutate(String(new FormData(event.currentTarget).get('otp')).trim()); }}>
        <Field className="w-44"><FieldLabel htmlFor="otp">Code</FieldLabel><Input id="otp" name="otp" autoComplete="one-time-code" pattern="\s*[A-Za-z0-9]{3,12}\s*" title="3 to 12 letters or digits" className="bg-card text-lg tracking-widest" autoFocus required /></Field>
        <Button type="submit" loading={answer.isPending}>Continue</Button>
      </form>
      <FormError error={answer.error} />
    </Frame>
  );
}

function Modules({ runId, modules }: { runId: string; modules: ModuleInfo[] }) {
  const [chosen, setChosen] = useState(() => modules.map((m) => m.name));
  const answer = useSave((names: string[]) => api.post(`/runs/${runId}/modules`, { modules: names }), { inlineError: true });
  const pages = modules.filter((m) => chosen.includes(m.name)).reduce((sum, m) => sum + m.pages, 0);
  const all = chosen.length === modules.length;
  return (
    <Frame title="The site is mapped. Which parts should be tested?">
      <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
        {modules.map((m) => (
          <Field key={m.name} orientation="horizontal">
            <Checkbox id={`module-${m.name}`} className="bg-card" checked={chosen.includes(m.name)} onCheckedChange={(on) => setChosen(on === true ? [...chosen, m.name] : chosen.filter((n) => n !== m.name))} />
            <FieldContent className="min-w-0">
              <FieldLabel htmlFor={`module-${m.name}`}>{moduleName(m.name)} ({plural(m.pages, 'page')})</FieldLabel>
              <FieldDescription className="truncate">{m.examples.join(', ')}</FieldDescription>
            </FieldContent>
          </Field>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button loading={answer.isPending} disabled={chosen.length === 0} onClick={() => answer.mutate(chosen)}>Test {plural(pages, 'page')}</Button>
        <Button variant={all ? 'ghost' : 'secondary'} onClick={() => setChosen(all ? [] : modules.map((m) => m.name))}>{all ? 'Clear all' : 'Select all'}</Button>
      </div>
      <FormError error={answer.error} />
    </Frame>
  );
}
