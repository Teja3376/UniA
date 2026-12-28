'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { Choice } from '@/components/common/Choice';
import { FormError } from '@/components/common/FormError';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { plural } from '@/lib/format';
import type { Environment } from '@/modules/projects/types';
import { KindPicker } from '@/modules/runs/components/KindPicker';
import { AUTOMATIC_KINDS, INTERACTIVE_KINDS, KINDS } from '@/modules/runs/constants';
import { useStartRun } from '@/modules/runs/hooks/useStartRun';
import type { CheckKind } from '@/modules/runs/types';
import type { Suite } from '@/modules/suites/types';

export function RunSetupForm({ environment, suites, initialSuite }: { environment: Environment; suites: Suite[]; initialSuite: string | null }) {
  const router = useRouter();
  const interactive = environment.safety === 'interactive' && environment.type !== 'production';
  const [suiteId, setSuiteId] = useState(suites.some((s) => s.id === initialSuite) ? initialSuite! : 'none');
  const [kinds, setKinds] = useState<CheckKind[]>([...AUTOMATIC_KINDS]);
  const [everything, setEverything] = useState(false);
  const [maxPages, setMaxPages] = useState(environment.maxPages);
  const suite = suites.find((s) => s.id === suiteId);
  const planned = suite ? suite.kinds : kinds;
  const willType = interactive && (suite ? true : INTERACTIVE_KINDS.some((k) => kinds.includes(k)));
  const start = useStartRun((run) => router.push(`/runs/${run.id}`), true);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    start.mutate({
      environmentId: environment.id, maxPages,
      ...(suite ? { suiteId: suite.id } : { kinds, modules: everything ? [] : undefined }),
    });
  }

  return (
    <form
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
      onSubmit={handleSubmit}
    >
      <Panel className="p-5">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="suite">What to run</FieldLabel>
            <Choice id="suite" value={suiteId} onChange={setSuiteId} options={[{ value: 'none', label: 'Choose checks for this run' }, ...suites.map((s) => ({ value: s.id, label: `Suite: ${s.name}` }))]} />
          </Field>
          {!suite && (
            <>
              <FieldSet>
                <FieldLegend variant="label">Checks</FieldLegend>
                <KindPicker value={kinds} onChange={setKinds} interactive={interactive} />
              </FieldSet>
              <FieldSet>
                <FieldLegend variant="label">Which parts of the site</FieldLegend>
                <RadioGroup value={everything ? 'all' : 'ask'} onValueChange={(v) => setEverything(v === 'all')}>
                  <Field orientation="horizontal">
                    <RadioGroupItem value="ask" id="ask" />
                    <FieldContent><FieldLabel htmlFor="ask">Let me choose after the site is mapped</FieldLabel><FieldDescription>The run pauses for up to 15 minutes.</FieldDescription></FieldContent>
                  </Field>
                  <Field orientation="horizontal"><RadioGroupItem value="all" id="all" /><FieldLabel htmlFor="all">Test everything it finds</FieldLabel></Field>
                </RadioGroup>
              </FieldSet>
            </>
          )}
          <Field className="max-w-48">
            <FieldLabel htmlFor="maxPages">Most pages</FieldLabel>
            <Input id="maxPages" type="number" min={1} max={500} value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value))} required />
          </Field>
        </FieldGroup>
      </Panel>

      <Panel title="Before you start" className="lg:sticky lg:top-6">
        <div className="grid gap-4 p-4 text-sm">
          <p className="break-all"><span className="font-semibold">{environment.name}</span><br />{environment.baseUrl}</p>
          <ul className="grid list-disc gap-1.5 pl-4">
            <li>Opens up to {plural(maxPages || 0, 'page')}, {plural(environment.maxDepth, 'click')} from the start.</li>
            {suite && <li>{plural(suite.cases, 'saved test case')}.</li>}
            {planned.length > 0 && <li>Checks: {planned.map((k) => KINDS[k].label).join(', ')}.</li>}
            {environment.excludedPaths.length > 0 && <li>Leaves out {environment.excludedPaths.join(', ')}.</li>}
            <li>{environment.hasLogin ? 'Signs in with the saved details if asked.' : 'Asks you if the site needs a sign-in.'}</li>
          </ul>
          <p className={willType ? 'rounded-md bg-warning-soft p-3 text-warning' : 'text-muted-foreground'}>
            {willType ? 'This run may type and click, which can change data on the site.' : 'Nothing is typed or clicked except to sign in.'}
          </p>
          <FormError error={start.error} />
          <Button type="submit" loading={start.isPending} disabled={!suite && kinds.length === 0}>Start run</Button>
        </div>
      </Panel>
    </form>
  );
}
