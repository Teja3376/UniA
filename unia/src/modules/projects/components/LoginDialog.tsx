'use client';

import { useState, type FormEvent } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useDeleteLogin } from '@/modules/projects/hooks/useDeleteLogin';
import { useSaveLogin } from '@/modules/projects/hooks/useSaveLogin';
import type { Environment } from '@/modules/projects/types';

export function LoginDialog({ environment }: { environment: Environment }) {
  const [open, setOpen] = useState(false);
  const save = useSaveLogin(environment.id, () => setOpen(false));
  const remove = useDeleteLogin(environment.id, () => setOpen(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({ email: String(form.get('login')), password: String(form.get('site-password')) });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="secondary">{environment.hasLogin ? 'Change sign-in' : 'Save sign-in'}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign-in for {environment.name}</DialogTitle>
          <DialogDescription>Schedules and pipelines need this to get past a login page. Use a test account. It is stored encrypted and never shown again.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field><FieldLabel htmlFor="login">Email or username</FieldLabel><Input id="login" name="login" autoComplete="off" maxLength={320} required /></Field>
            <Field><FieldLabel htmlFor="site-password">Password</FieldLabel><Input id="site-password" name="site-password" type="password" autoComplete="new-password" maxLength={512} required /></Field>
          </FieldGroup>
          <FormError error={save.error ?? remove.error} />
          <DialogFooter>
            {environment.hasLogin && <Button type="button" variant="ghost" loading={remove.isPending} onClick={() => remove.mutate()}>Remove saved sign-in</Button>}
            <Button type="submit" loading={save.isPending}>Save sign-in</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
