'use client';

import { useState } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import { plural } from '@/lib/format';
import { QuestionFrame } from '@/modules/runs/components/QuestionFrame';
import { moduleName } from '@/modules/runs/constants';
import { useSelectModules } from '@/modules/runs/hooks/useSelectModules';
import type { ModuleInfo } from '@/modules/runs/types';

export function ModulesQuestion({ runId, modules }: { runId: string; modules: ModuleInfo[] }) {
  const [chosen, setChosen] = useState(() => modules.map((m) => m.name));
  const pages = modules.filter((m) => chosen.includes(m.name)).reduce((sum, m) => sum + m.pages, 0);
  const all = chosen.length === modules.length;
  const answer = useSelectModules(runId);

  return (
    <QuestionFrame title="The site is mapped. Which parts should be tested?">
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
    </QuestionFrame>
  );
}
