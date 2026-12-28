import { CodeQuestion } from '@/modules/runs/components/CodeQuestion';
import { ModulesQuestion } from '@/modules/runs/components/ModulesQuestion';
import { SignInQuestion } from '@/modules/runs/components/SignInQuestion';
import type { Run } from '@/modules/runs/types';

// What the run is waiting for. It stops by itself if nobody answers within 15 minutes.
export function PausePanel({ run }: { run: Run }) {
  if (run.state === 'waiting_for_credentials') return <SignInQuestion run={run} />;
  if (run.state === 'waiting_for_otp') return <CodeQuestion run={run} />;
  return <ModulesQuestion runId={run.id} modules={run.modules ?? []} />;
}
