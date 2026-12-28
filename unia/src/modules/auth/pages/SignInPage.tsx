'use client';

import { useState, type FormEvent } from 'react';

import { Mark } from '@/components/brand/Mark';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { authClient } from '@/lib/auth-client';

export function SignInPage() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isNew = mode === 'sign-up';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    setPending(true);
    setError(null);
    try {
      const result = isNew
        ? await authClient.signUp.email({ email, password, name: String(form.get('name')) })
        : await authClient.signIn.email({ email, password });
      if (result.error) setError(result.error.message ?? 'That didn’t work. Check your details and try again.');
    } catch {
      setError('Can’t reach the sign-in service. Check your connection and try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-svh place-items-center p-4">
      <div className="w-full max-w-sm">
        <Mark />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{isNew ? 'Create your UniA account' : 'Sign in to UniA'}</h1>
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6">
          <FieldGroup>
            {isNew && (
              <Field><FieldLabel htmlFor="name">Name</FieldLabel><Input id="name" name="name" autoComplete="name" required /></Field>
            )}
            <Field><FieldLabel htmlFor="email">Email</FieldLabel><Input id="email" name="email" type="email" autoComplete="email" required /></Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input id="password" name="password" type="password" minLength={isNew ? 8 : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} required />
              {isNew && <FieldDescription>At least 8 characters.</FieldDescription>}
            </Field>
            {error && <p role="alert" className="text-sm text-fail">{error}</p>}
            <Button type="submit" loading={pending}>{isNew ? 'Create account' : 'Sign in'}</Button>
            <Button type="button" variant="link" onClick={() => { setMode(isNew ? 'sign-in' : 'sign-up'); setError(null); }}>
              {isNew ? 'I already have an account' : 'Create an account'}
            </Button>
          </FieldGroup>
        </form>
      </div>
    </main>
  );
}
