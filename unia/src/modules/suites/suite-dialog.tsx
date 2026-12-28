'use client';

import { useState, type ReactNode } from 'react';

import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSave } from '@/hooks/use-save';
import { api } from '@/lib/http-client';
import type { CheckKind } from '@/modules/runs/api';
import { KindPicker } from '@/modules/runs/ui';
import type { SuiteDetail } from './api';

export function SuiteDialog({ projectId, suite, trigger, onSaved }: {
  projectId: string; suite?: SuiteDetail; trigger: ReactNode; onSaved?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [kinds, setKinds] = useState<CheckKind[]>(suite?.kinds ?? []);
  const save = useSave(
    async (input: object) => (suite ? await api.patch<{ id: string }>(`/suites/${suite.id}`, input) : await api.post<{ id: string }>(`/projects/${projectId}/suites`, input)).data,
    { done: suite ? 'Suite saved' : 'Suite created', inlineError: true, onSuccess: ({ id }) => { setOpen(false); onSaved?.(id); } },
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{suite ? 'Edit suite' : 'New test suite'}</DialogTitle>
          <DialogDescription>A suite is a set of checks you run together, with your own test cases if you add them.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const list = (name: string) => String(form.get(name)).split(',').map((v) => v.trim()).filter(Boolean);
            save.mutate({ name: form.get('name'), description: form.get('description'), kinds, modules: list('modules') });
          }}
        >
          <FieldGroup>
            <Field><FieldLabel htmlFor="suite-name">Name</FieldLabel><Input id="suite-name" name="name" defaultValue={suite?.name} maxLength={100} required /></Field>
            <Field><FieldLabel htmlFor="suite-description">Description</FieldLabel><Input id="suite-description" name="description" defaultValue={suite?.description} maxLength={1000} /></Field>
            <FieldSet>
              <FieldLegend variant="label">Automatic checks</FieldLegend>
              <FieldDescription>Leave all of them off to run only your test cases. Form fields and buttons need an environment that allows interaction.</FieldDescription>
              <KindPicker value={kinds} onChange={setKinds} interactive />
            </FieldSet>
            <Field>
              <FieldLabel htmlFor="suite-modules">Modules</FieldLabel>
              <Input id="suite-modules" name="modules" defaultValue={suite?.modules.join(', ')} placeholder="orders, settings" />
              <FieldDescription>Separate names with commas, as they appear in the site map. Empty means the whole site.</FieldDescription>
            </Field>
          </FieldGroup>
          <FormError error={save.error} />
          <DialogFooter><Button type="submit" disabled={save.isPending}>{suite ? 'Save changes' : 'Create suite'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
