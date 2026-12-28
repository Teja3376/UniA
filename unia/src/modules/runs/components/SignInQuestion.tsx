'use client';

import type { FormEvent } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { QuestionFrame } from '@/modules/runs/components/QuestionFrame';
import { useAnswerSignIn } from '@/modules/runs/hooks/useAnswerSignIn';
import type { Run } from '@/modules/runs/types';

export function SignInQuestion({ run }: { run: Run }) {
  const answer = useAnswerSignIn(run.id);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    answer.mutate({ email: String(form.get('login')), password: String(form.get('site-password')) });
  }

  return (
    <QuestionFrame title={`${run.authPage ?? 'This site'} asks for a sign-in`}>
      <form onSubmit={handleSubmit} className="mt-3 grid max-w-2xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field><FieldLabel htmlFor="login">Email or username</FieldLabel><Input id="login" name="login" autoComplete="off" className="bg-card" required /></Field>
        <Field><FieldLabel htmlFor="site-password">Password</FieldLabel><Input id="site-password" name="site-password" type="password" autoComplete="off" className="bg-card" required /></Field>
        <Button type="submit" loading={answer.isPending}>Sign in</Button>
      </form>
      <p className="mt-2 text-sm">Used once for this run, then deleted. Use a test account.</p>
      <FormError error={answer.error} />
    </QuestionFrame>
  );
}
