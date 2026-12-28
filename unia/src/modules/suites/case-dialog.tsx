'use client';

import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';

import { Choice } from '@/components/choice';
import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSave } from '@/hooks/use-save';
import { api } from '@/lib/http-client';
import { STEP_ACTIONS, type Priority, type Step, type TestCase } from './api';

type Draft = Step & { key: number };
const PRIORITIES = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'critical', label: 'Critical' }] as const;

export function CaseDialog({ suiteId, testCase, trigger }: { suiteId: string; testCase?: TestCase; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{testCase ? 'Edit test case' : 'New test case'}</DialogTitle>
          <DialogDescription>Starts on the environment’s first page. Clicking and filling need an environment that allows interaction.</DialogDescription>
        </DialogHeader>
        <CaseForm suiteId={suiteId} testCase={testCase} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CaseForm({ suiteId, testCase, onDone }: { suiteId: string; testCase?: TestCase; onDone: () => void }) {
  const [steps, setSteps] = useState<Draft[]>(() => (testCase?.steps ?? [{ action: 'goto', value: '/' }]).map((step, key) => ({ ...step, key })));
  const [priority, setPriority] = useState<Priority>(testCase?.priority ?? 'medium');
  const save = useSave((input: object) => (testCase ? api.patch(`/cases/${testCase.id}`, input) : api.post(`/suites/${suiteId}/cases`, input)), {
    done: testCase ? 'Test case saved' : 'Test case added', inlineError: true, onSuccess: onDone,
  });
  const change = (key: number, changes: Partial<Step>) => setSteps(steps.map((s) => (s.key === key ? { ...s, ...changes } : s)));
  const move = (from: number, to: number) => {
    const next = [...steps];
    next.splice(to, 0, ...next.splice(from, 1));
    setSteps(next);
  };
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        save.mutate({
          name: form.get('name'), description: form.get('description'), priority,
          // Only what the action uses, so a value typed for another action is not kept.
          steps: steps.map(({ action, target, value }) => {
            const { needs } = STEP_ACTIONS.find((a) => a.value === action)!;
            return { action, ...(needs !== 'value' && { target }), ...(needs !== 'target' && { value }) };
          }),
        });
      }}
    >
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
          <Field><FieldLabel htmlFor="case-name">Name</FieldLabel><Input id="case-name" name="name" defaultValue={testCase?.name} placeholder="Create an order" maxLength={200} required /></Field>
          <Field><FieldLabel htmlFor="case-priority">Priority</FieldLabel><Choice id="case-priority" value={priority} onChange={setPriority} options={PRIORITIES} /></Field>
        </div>
        <Field><FieldLabel htmlFor="case-description">Notes</FieldLabel><Input id="case-description" name="description" defaultValue={testCase?.description} maxLength={2000} /></Field>
        <FieldSet>
          <FieldLegend variant="label">Steps</FieldLegend>
          <ol className="grid">
            <AnimatePresence initial={false}>
              {steps.map((step, index) => {
                const spec = STEP_ACTIONS.find((a) => a.value === step.action)!;
                return (
                  <motion.li key={step.key} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    <div className="flex flex-wrap items-center gap-2 py-1.5">
                      <span className="w-5 text-right text-sm text-muted-foreground tabular-nums">{index + 1}</span>
                      <Choice label={`Step ${index + 1} action`} className="w-40" value={step.action} onChange={(action) => change(step.key, { action })} options={STEP_ACTIONS} />
                      {spec.needs !== 'value' && <Input aria-label={`Step ${index + 1} target`} className="min-w-32 flex-1" placeholder={spec.example} value={step.target ?? ''} maxLength={200} required onChange={(e) => change(step.key, { target: e.target.value })} />}
                      {spec.needs !== 'target' && <Input aria-label={`Step ${index + 1} value`} className="min-w-32 flex-1" placeholder={spec.needs === 'both' ? 'Text to type' : spec.example} value={step.value ?? ''} maxLength={1000} required={spec.needs !== 'both'} onChange={(e) => change(step.key, { value: e.target.value })} />}
                      <span className="ml-auto flex">
                        <Button type="button" size="icon" variant="ghost" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp aria-hidden /></Button>
                        <Button type="button" size="icon" variant="ghost" aria-label={`Move step ${index + 1} down`} disabled={index === steps.length - 1} onClick={() => move(index, index + 1)}><ArrowDown aria-hidden /></Button>
                        <Button type="button" size="icon" variant="ghost" aria-label={`Remove step ${index + 1}`} disabled={steps.length === 1} onClick={() => setSteps(steps.filter((s) => s.key !== step.key))}><X aria-hidden /></Button>
                      </span>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
          <div><Button type="button" size="sm" variant="outline" disabled={steps.length >= 50} onClick={() => setSteps([...steps, { action: 'click', key: Math.max(...steps.map((s) => s.key)) + 1 }])}>Add step</Button></div>
          <p className="text-sm text-warning">Don’t type passwords here: everyone in the workspace can read steps. Save a sign-in on the environment instead.</p>
        </FieldSet>
      </FieldGroup>
      <FormError error={save.error} />
      <DialogFooter><Button type="submit" disabled={save.isPending}>{testCase ? 'Save changes' : 'Add test case'}</Button></DialogFooter>
    </form>
  );
}
