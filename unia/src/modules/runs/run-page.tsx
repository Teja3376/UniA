'use client';

import { ChevronDown, Download, ListChecks, RotateCcw, TriangleAlert, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { Choice } from '@/components/choice';
import { Confirm } from '@/components/confirm';
import { PageHeader, Panel } from '@/components/page';
import { Pager } from '@/components/pager';
import { EmptyState, ErrorState, Loading } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Segmented } from '@/components/segmented';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSave } from '@/hooks/use-save';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatDuration, plural } from '@/lib/format';
import { api } from '@/lib/http-client';
import { atLeast } from '@/modules/workspace/workspace';
import {
  canCancel, fileUrl, isActive, KINDS, useComparison, useResults, useRun, useRuns, useStartRun,
  type Change, type CheckKind, type CheckStatus, type Run,
} from './api';
import { PausePanel } from './pause-panel';
import { ResultSheet } from './result-sheet';
import { CheckStatusLabel, CheckStrip, Counts, moduleName, RunStateLabel } from './ui';

export default function RunPage({ id }: { id: string }) {
  const { data: run, error, refetch } = useRun(id);
  if (!run) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  return <RunView run={run} offline={Boolean(error)} />;
}

function RunView({ run, offline }: { run: Run; offline: boolean }) {
  const [module, setModule] = useState<string>();
  const active = isActive(run.state);
  const waiting = run.state.startsWith('waiting_for_');
  const editable = atLeast(run.role, 'editor');
  const checked = run.passed + run.failed + run.skipped;

  return (
    <>
      <PageHeader
        title={<span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">{run.projectName}<span className="text-lg"><RunStateLabel state={run.state} failed={run.failed} /></span></span>}
        parents={[{ href: '/projects', label: 'Projects' }, { href: `/projects/${run.projectId}`, label: run.projectName }]}
        current={`Run from ${formatDate(run.createdAt)}`}
        description={<>{run.environmentName}{run.suiteName && `, suite ${run.suiteName}`}. <span className="break-all">{run.startUrl}</span></>}
        actions={<Actions run={run} editable={editable} />}
      />
      <div className="grid gap-5">
        {offline && active && (
          <Alert><WifiOff aria-hidden /><AlertTitle>Connection lost</AlertTitle><AlertDescription>The run carries on. This page is trying to reconnect.</AlertDescription></Alert>
        )}
        {run.error && <Alert variant="destructive"><TriangleAlert aria-hidden /><AlertTitle>The run stopped early</AlertTitle><AlertDescription>{run.error}</AlertDescription></Alert>}
        {run.warning && <Alert><TriangleAlert aria-hidden /><AlertTitle>Finished with a problem</AlertTitle><AlertDescription>{run.warning}</AlertDescription></Alert>}
        <AnimatePresence initial={false}>
          {waiting && (
            <motion.div key={run.state} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              {editable ? <PausePanel run={run} /> : <p className="rounded-md bg-warning-soft p-4 text-warning">This run is waiting for an answer from an editor.</p>}
            </motion.div>
          )}
        </AnimatePresence>
        {active && !waiting && <Progress run={run} />}
        {checked > 0 && (
          <Panel title="Checks" actions={<span className="text-sm"><Counts {...run} /></span>}>
            <div className="px-2.5 py-3"><CheckStrip modules={run.moduleResults} selected={module} onSelect={setModule} /></div>
          </Panel>
        )}
        <Tabs defaultValue="results">
          <TabsList className="mb-3">
            <TabsTrigger value="results">Results</TabsTrigger>
            {run.state === 'finished' && <TabsTrigger value="changes">Changes</TabsTrigger>}
            <TabsTrigger value="setup">Setup</TabsTrigger>
          </TabsList>
          <TabsContent value="results"><Results run={run} module={module} onModule={setModule} /></TabsContent>
          <TabsContent value="changes"><Changes run={run} /></TabsContent>
          <TabsContent value="setup"><Setup run={run} /></TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function Actions({ run, editable }: { run: Run; editable: boolean }) {
  const router = useRouter();
  const cancel = useSave(() => api.post(`/runs/${run.id}/cancel`), { done: 'Cancelling the run' });
  const rerun = useStartRun((next) => router.push(`/runs/${next.id}`));
  async function download(path: string) {
    // Opened before the request, so the browser doesn't treat it as a pop-up.
    const tab = window.open('', '_blank');
    try {
      const url = await fileUrl(run.id, path);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      toast.error(getErrorMessage(error));
    }
  }
  if (isActive(run.state)) {
    return editable && canCancel(run.state) && (
      <Confirm trigger={<Button variant="destructive" loading={cancel.isPending}>Cancel run</Button>} title="Cancel this run?" action="Cancel run" onConfirm={() => cancel.mutate()}>
        Results so far are kept.
      </Confirm>
    );
  }
  const kinds = (run.config.kinds ?? []).filter((kind) => kind !== 'auth' && kind !== 'test');
  return (
    <>
      {run.finishedAt && !run.warning && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="secondary" leadingIcon={<Download aria-hidden />} trailingIcon={<ChevronDown aria-hidden />}>Report</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void download('summary.html')}>Open summary page</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void download('failures.xlsx')}>Download failures (Excel)</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void download('results.json')}>Open all results (JSON)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {editable && (
        <Button
          leadingIcon={<RotateCcw aria-hidden />}
          loading={rerun.isPending}
          onClick={() => rerun.mutate({
            environmentId: run.environmentId, maxPages: run.maxPages, maxDepth: run.maxDepth,
            ...(run.suiteId ? { suiteId: run.suiteId } : { kinds: kinds.length > 0 ? kinds : undefined, modules: run.selectedModules ?? undefined }),
          })}
        >
          Run again
        </Button>
      )}
    </>
  );
}

function Progress({ run }: { run: Run }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (run.state !== 'queued') return;
    const timer = setTimeout(() => setSlow(true), 20_000);
    return () => clearTimeout(timer);
  }, [run.state]);
  const share = run.pagesTotal > 0 ? run.pagesChecked / run.pagesTotal : 0;
  const text =
    run.state === 'queued' ? (run.queuedAhead > 0 ? `${plural(run.queuedAhead, 'run')} ahead of this one` : 'Waiting for a worker to pick this up')
    : run.state === 'cancelling' ? 'Closing the browser'
    : run.state === 'finalizing' ? 'Uploading screenshots and the report'
    : run.pagesTotal > 0 ? `${run.pagesChecked} of ${plural(run.pagesTotal, 'page')} checked` : 'Mapping the site';
  return (
    <div className="rounded-md border bg-card p-4">
      <p aria-live="polite" className="font-medium">{text}</p>
      <div role="progressbar" aria-label="Pages checked" aria-valuemin={0} aria-valuemax={run.pagesTotal || 1} aria-valuenow={run.pagesChecked} className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full origin-left bg-brand" initial={false} animate={{ scaleX: share }} />
      </div>
      {run.current && <p className="mt-2 truncate text-sm text-muted-foreground">{run.current.replace(' · ', ': ')}</p>}
      {slow && run.state === 'queued' && <p className="mt-2 text-sm text-warning">This is taking a while. All workers may be busy, or none is running.</p>}
    </div>
  );
}

const STATUS_TABS: { value: CheckStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' }, { value: 'fail', label: 'Failed' }, { value: 'pass', label: 'Passed' }, { value: 'skip', label: 'Skipped' },
];

function Results({ run, module, onModule }: { run: Run; module?: string; onModule: (module?: string) => void }) {
  const wanted = useSearchParams().get('status');
  const [status, setStatus] = useState<CheckStatus | 'all'>(wanted === 'fail' || (!isActive(run.state) && run.failed > 0) ? 'fail' : 'all');
  const [kind, setKind] = useState<CheckKind | 'all'>('all');
  const [position, setPosition] = useState({ page: 1, module });
  const [openId, setOpenId] = useState<string>();
  // Choosing a module in the strip starts again at the first page.
  const page = position.module === module ? position.page : 1;
  const { data, error, refetch } = useResults(run, { status: status === 'all' ? undefined : status, kind: kind === 'all' ? undefined : kind, module, page });
  const reset = () => setPosition({ page: 1, module });
  const counts = { all: run.passed + run.failed + run.skipped, fail: run.failed, pass: run.passed, skip: run.skipped };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Segmented label="Result" value={status} onChange={(v) => { setStatus(v); reset(); }}
          options={STATUS_TABS.map((t) => ({ value: t.value, label: <>{t.label} <span className="tabular-nums">{counts[t.value]}</span></> }))} />
        <Choice label="Kind of check" className="w-44 bg-card" value={kind} onChange={(v) => { setKind(v); reset(); }}
          options={[{ value: 'all', label: 'All checks' }, ...Object.entries(KINDS).map(([value, k]) => ({ value: value as CheckKind, label: k.label }))]} />
        {module && <Button size="sm" variant="secondary" onClick={() => onModule(undefined)}>{moduleName(module)}: show all modules</Button>}
      </div>
      {error && !data ? <ErrorState error={error} retry={() => void refetch()} /> : !data ? <Loading /> : data.items.length === 0 ? (
        <EmptyState icon={ListChecks} title={counts.all === 0 ? 'No results yet' : 'Nothing here'}>
          {counts.all === 0 ? (isActive(run.state) ? 'Results appear as each check finishes.' : 'The run ended before any check finished.') : status === 'fail' && run.failed === 0 ? 'No check failed in this run.' : 'No check matches these filters.'}
        </EmptyState>
      ) : (
        <>
          <Panel>
            <Table>
              <TableHeader><TableRow><TableHead className="pl-4">Result</TableHead><TableHead>Check</TableHead><TableHead className="hidden md:table-cell">Page</TableHead><TableHead className="hidden pr-4 lg:table-cell">What happened</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.items.map((check) => (
                  <TableRow key={check.id} className="relative">
                    <TableCell className="pl-4 align-top"><CheckStatusLabel status={check.status} /></TableCell>
                    <TableCell className="max-w-72 align-top whitespace-normal">
                      <button type="button" onClick={() => setOpenId(check.id)} className="rounded-sm text-left font-medium break-words after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">{check.name}</button>
                      <div className="text-muted-foreground">{KINDS[check.kind].label}{check.viewport !== 'n/a' && ` at ${check.viewport}px`}</div>
                      <div className="break-all text-muted-foreground md:hidden">{check.url}</div>
                    </TableCell>
                    <TableCell className="hidden max-w-72 align-top break-all whitespace-normal md:table-cell">{check.url}</TableCell>
                    <TableCell className="hidden max-w-md pr-4 align-top whitespace-normal lg:table-cell"><span className="line-clamp-2 break-words">{check.actual}</span></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
          <Pager {...data} page={page} onChange={(next) => setPosition({ page: next, module })} />
        </>
      )}
      <ResultSheet runId={run.id} check={data?.items.find((c) => c.id === openId)} onClose={() => setOpenId(undefined)} />
    </>
  );
}

const CHANGES: Record<Change['change'], { title: string; tone: string }> = {
  broken: { title: 'Broke since then', tone: 'text-fail' },
  new_check_failing: { title: 'New and failing', tone: 'text-fail' },
  still_failing: { title: 'Still failing', tone: 'text-warning' },
  fixed: { title: 'Fixed since then', tone: 'text-pass' },
};

function Changes({ run }: { run: Run }) {
  const [base, setBase] = useState<string>();
  const { data, error, refetch } = useComparison(run.id, base);
  const { data: others } = useRuns({ projectId: run.projectId, state: 'finished', limit: 50 });
  if (!data) return error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading />;
  const options = (others?.items ?? []).filter((r) => r.id !== run.id).map((r) => ({ value: r.id, label: `${r.environmentName}, ${formatDate(r.createdAt)}` }));
  return (
    <div className="grid gap-4">
      {options.length > 0 && <Choice label="Compare with" className="w-full bg-card sm:w-80" placeholder="Choose a run to compare with" value={base ?? data.base?.id} onChange={setBase} options={options} />}
      {!data.base ? (
        <EmptyState icon={ListChecks} title="Nothing to compare with yet">Run the same checks again to see what broke and what was fixed.</EmptyState>
      ) : data.items.length === 0 ? (
        <EmptyState icon={ListChecks} title="No difference">Nothing broke, and nothing was failing before.</EmptyState>
      ) : (
        (Object.keys(CHANGES) as Change['change'][]).map((change) => {
          const items = data.items.filter((item) => item.change === change);
          return items.length > 0 && (
            <Panel key={change} title={<span className={CHANGES[change].tone}>{CHANGES[change].title} ({items.length})</span>}>
              <ul className="divide-y text-sm">
                {items.map((item) => (
                  <li key={`${item.kind}|${item.url}|${item.name}|${item.viewport}`} className="grid gap-x-6 px-4 py-2.5 md:grid-cols-[2fr_1fr_2fr]">
                    <span className="font-medium break-words">{item.name} <span className="font-normal text-muted-foreground">{KINDS[item.kind].label}{item.viewport !== 'n/a' && ` at ${item.viewport}px`}</span></span>
                    <span className="break-all">{item.url}</span>
                    <span className="break-words text-muted-foreground">{item.actual}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })
      )}
    </div>
  );
}

function Setup({ run }: { run: Run }) {
  const took = run.startedAt && run.finishedAt ? formatDuration((Date.parse(run.finishedAt) - Date.parse(run.startedAt)) / 1000) : null;
  const rows: [string, ReactNode][] = [
    ['Started by', run.trigger === 'ci' ? `Pipeline key “${run.createdBy}”` : run.trigger === 'schedule' ? `Schedule “${run.createdBy}”` : (run.createdBy ?? 'Unknown')],
    ['Created', formatDate(run.createdAt)],
    ['Took', took ?? 'Not finished'],
    ['Checks', (run.config.kinds ?? []).map((k) => KINDS[k].label).join(', ') || 'Only saved test cases'],
    ['Allowed to', run.config.safety === 'interactive' ? 'Look, type and click' : 'Only look (safe inspection)'],
    ['Modules', run.selectedModules?.map(moduleName).join(', ') || 'All'],
    ['Left out', run.config.excludedPaths?.join(', ') || 'Nothing'],
    ['Limits', `${plural(run.maxPages, 'page')}, ${plural(run.maxDepth, 'click')} deep`],
    ...(run.commitSha ? [['Commit', run.commitSha] as [string, ReactNode]] : []),
  ];
  return (
    <Panel>
      <dl className="divide-y text-sm">
        {rows.map(([label, value]) => <div key={label} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[12rem_1fr]"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}
      </dl>
      <p className="border-t px-4 py-3 text-sm"><Link className="text-brand underline-offset-4 hover:underline" href={`/projects/${run.projectId}?tab=map`}>See the site map</Link></p>
    </Panel>
  );
}
