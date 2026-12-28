'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import CountCards from '@/components/count-cards';
import FailuresTable from '@/components/failures-table';
import StatusPill from '@/components/status-pill';
import { getErrorMessage } from '@/lib/errors';
import { card, hint } from '@/lib/ui';
import useRunStatus from '../hooks/useRunStatus';
import useSelectModules from '../hooks/useSelectModules';
import useStartRun from '../hooks/useStartRun';
import useSubmitAuth from '../hooks/useSubmitAuth';
import CredentialsForm from '../ui/credentials-form';
import ModulePicker from '../ui/module-picker';
import OtpForm from '../ui/otp-form';
import RunForm from '../ui/run-form';
import { ACTIVE_STATES } from '../types';

// Screens: Start, Sign in, Code, Pick modules, Running. Finished goes to /runs/<id>.
export function NewRunPage() {
  const router = useRouter();
  const initialUrl = useSearchParams().get('url') ?? '';
  const { data: status, error: statusError } = useRunStatus();
  const startRun = useStartRun();
  const submitAuth = useSubmitAuth();
  const selectModules = useSelectModules();
  const [startedId, setStartedId] = useState<string | null>(null);

  const state = status?.state ?? 'idle';
  const active = ACTIVE_STATES.includes(state);

  useEffect(() => {
    if (startedId && status?.runId === startedId && (state === 'finished' || state === 'failed')) {
      router.push(`/runs/${startedId}`);
    }
  }, [startedId, status?.runId, state, router]);

  const progress = state === 'running' && status && status.pagesTotal > 0 ? `page ${status.pagesChecked} of ${status.pagesTotal}` : undefined;
  const authError = submitAuth.error ? getErrorMessage(submitAuth.error) : null;

  return (
    <>
      <section className={card}>
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-medium">{active && status?.origin ? status.origin : 'New run'}</h1>
          <StatusPill state={state} detail={progress} />
        </div>

        <RunForm
          key={active ? 'active' : initialUrl}
          initialUrl={active ? status?.origin ?? '' : initialUrl}
          disabled={active}
          pending={startRun.isPending}
          onRun={(request) => startRun.mutate(request, { onSuccess: (s) => setStartedId(s.runId) })}
        />
        {startRun.error && <p className="mt-2 text-sm text-danger">{getErrorMessage(startRun.error)}</p>}
        {statusError && <p className="mt-2 text-sm text-danger">{getErrorMessage(statusError)}</p>}

        {state === 'waiting_for_credentials' && (
          <CredentialsForm
            page={status?.authPage ?? null}
            pending={submitAuth.isPending}
            error={authError}
            onSubmit={(email, password) => submitAuth.mutate({ email, password })}
          />
        )}
        {state === 'waiting_for_otp' && (
          <OtpForm pending={submitAuth.isPending} error={authError} onSubmit={(otp) => submitAuth.mutate({ otp })} />
        )}

        <div className="mt-3.5">
          <CountCards
            cards={[
              { label: 'Passed', value: status?.passed ?? 0, tone: 'pass' },
              { label: 'Failed', value: status?.failed ?? 0, tone: 'fail' },
              { label: 'Skipped', value: status?.skipped ?? 0 },
            ]}
          />
        </div>
        {state === 'running' && status?.current && <p className="mb-2.5 text-sm text-ink-2">Now: {status.current}</p>}
        {!active && !startedId && status?.runId && (
          <p className={hint}>
            Last run {state}. <Link href={`/runs/${status.runId}`}>View its results</Link>
          </p>
        )}
        {state === 'idle' && <p className={hint}>Paste a site URL and press Run. Failures show up here as they happen.</p>}
      </section>

      {state === 'waiting_for_modules' && status?.modules && (
        <section className={card}>
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-medium">
              {status.modules.length} modules, {status.modules.reduce((n, m) => n + m.pages, 0)} pages found
            </h2>
            <StatusPill state={state} />
          </div>
          <ModulePicker
            modules={status.modules}
            pending={selectModules.isPending}
            error={selectModules.error ? getErrorMessage(selectModules.error) : null}
            onSubmit={(modules) => selectModules.mutate(modules)}
          />
        </section>
      )}

      {(active || (status?.failures.length ?? 0) > 0) && (
        <section className={card}>
          <h2 className="mb-2 text-base font-medium">Failures</h2>
          <FailuresTable rows={status?.failures ?? []} />
        </section>
      )}
    </>
  );
}

export default NewRunPage;
