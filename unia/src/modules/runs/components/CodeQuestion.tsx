'use client';

import type { FormEvent } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { QuestionFrame } from '@/modules/runs/components/QuestionFrame';
import { useAnswerSignIn } from '@/modules/runs/hooks/useAnswerSignIn';
import type { Run } from '@/modules/runs/types';

export function CodeQuestion({ run }: { run: Run }) {
  const answer = useAnswerSignIn(run.id);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    answer.mutate({ otp: String(new FormData(event.currentTarget).get('otp')).trim() });
  }

  return (
    <QuestionFrame title="The site sent a one-time code">
      <form className="mt-3 flex items-end gap-3" onSubmit={handleSubmit}>
        <Field className="w-44"><FieldLabel htmlFor="otp">Code</FieldLabel><Input id="otp" name="otp" autoComplete="one-time-code" pattern="\s*[A-Za-z0-9]{3,12}\s*" title="3 to 12 letters or digits" className="bg-card text-lg tracking-widest" autoFocus required /></Field>
        <Button type="submit" loading={answer.isPending}>Continue</Button>
      </form>
      <FormError error={answer.error} />
    </QuestionFrame>
  );
}
