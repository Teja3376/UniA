'use client';

import {
  ArrowRight, Ban, Check, CircleCheck, CircleX, Clock, Download, Loader, Minus, MoreHorizontal, Pencil, Play, Plus, RotateCcw,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState, type ReactNode } from 'react';

import { Confirm } from '@/components/common/Confirm';
import { IconButton } from '@/components/common/IconButton';
import { StatusChip } from '@/components/common/StatusChip';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/layout/Panel';
import { ShellFrame } from '@/components/layout/ShellFrame';
import { NavigationTabs } from '@/components/navigation/NavigationTabs';
import { ProfileMenu } from '@/components/navigation/ProfileMenu';
import { Button } from '@/components/ui/button';

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'destructive', 'success', 'warning', 'link'] as const;
const SIZES = ['lg', 'md', 'sm', 'xs'] as const;
const TABS = ['buttons', 'icons', 'status'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1), href: `/dev/ui?tab=${value}` }));

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 p-4">{children}</div>;
}

export function ShowcasePage() {
  return (
    <Suspense>
      <ShellFrame canRun context={<span className="truncate text-sm">Sample workspace</span>} profile={<ProfileMenu email="sample@example.test" onSignOut={() => undefined} />}>
        <Content />
      </ShellFrame>
    </Suspense>
  );
}

function Content() {
  const wanted = useSearchParams().get('tab');
  const [presses, setPresses] = useState(0);
  const [busy, setBusy] = useState(false);
  const press = () => setPresses((n) => n + 1);
  return (
    <>
      <PageHeader
        title="Buttons and navigation" description="Development only. Nothing here changes data."
        parents={[{ href: '/projects', label: 'Projects' }, { href: '/dev/ui', label: 'A project with a rather long name that has to be cut short' }]}
        actions={<><Button variant="secondary" leadingIcon={<Download aria-hidden />}>Download report</Button><Button leadingIcon={<Play aria-hidden />}>New run</Button></>}
      />
      <NavigationTabs label="Showcase sections" items={TABS} active={TABS.some((t) => t.value === wanted) ? wanted! : 'buttons'} />
      <div className="grid gap-5">
        <Panel title="Variants, loading and disabled">
          {VARIANTS.map((variant) => (
            <Row key={variant}>
              <Button variant={variant}>{variant}</Button>
              <Button variant={variant} leadingIcon={<Plus aria-hidden />}>With icon</Button>
              <Button variant={variant} trailingIcon={<ArrowRight aria-hidden />}>Trailing icon</Button>
              <Button variant={variant} loading>Loading</Button>
              <Button variant={variant} disabled>Disabled</Button>
            </Row>
          ))}
        </Panel>
        <Panel title="Sizes">
          <Row>{SIZES.map((size) => <Button key={size} size={size}>Size {size}</Button>)}</Row>
          <Row><Button fullWidth>Full width</Button></Row>
          <Row><Button asChild variant="secondary"><Link href="/dev/ui?tab=icons">A link that looks like a button</Link></Button></Row>
        </Panel>
        <Panel title="Busy button">
          <Row>
            <Button loading={busy} leadingIcon={<Play aria-hidden />} onClick={() => { press(); setBusy(true); }}>{busy ? 'Running...' : 'Run checks'}</Button>
            <Button variant="ghost" onClick={() => setBusy(false)}>Finish</Button>
            <output>Pressed {presses} times</output>
          </Row>
          <form onSubmit={(event) => { event.preventDefault(); press(); }}><Row><input aria-label="Sample field" className="h-10 rounded-md border border-input px-2" /><Button type="submit" loading={busy}>Save</Button></Row></form>
        </Panel>
        <Panel title="Icon buttons">
          {(['primary', 'secondary', 'outline', 'ghost', 'destructive'] as const).map((variant) => (
            <Row key={variant}>
              <IconButton variant={variant} size="lg" label={`Edit, ${variant}`} icon={<Pencil aria-hidden />} />
              <IconButton variant={variant} label={`More, ${variant}`} icon={<MoreHorizontal aria-hidden />} />
              <IconButton variant={variant} size="sm" label={`Delete, ${variant}`} icon={<Trash2 aria-hidden />} />
              <IconButton variant={variant} loading label={`Loading, ${variant}`} icon={<Pencil aria-hidden />} />
              <IconButton variant={variant} disabled label={`Disabled, ${variant}`} icon={<Pencil aria-hidden />} />
            </Row>
          ))}
        </Panel>
        <Panel title="Status chips">
          <Row>
            <StatusChip tone="pass" icon={Check}>Passed</StatusChip><StatusChip tone="fail" icon={CircleX}>Failed</StatusChip><StatusChip tone="warning" icon={Minus}>Skipped</StatusChip>
            <StatusChip tone="running" icon={Loader} spin>Running</StatusChip><StatusChip tone="neutral" icon={Clock}>Pending</StatusChip><StatusChip tone="muted" icon={Ban}>Cancelled</StatusChip>
          </Row>
        </Panel>
        <Panel title="In use">
          <Row><Button>Continue</Button><Button variant="secondary">Select all</Button><Button variant="ghost">Clear all</Button></Row>
          <Row><Button variant="warning" leadingIcon={<RotateCcw aria-hidden />}>Try again</Button><Button variant="success" leadingIcon={<CircleCheck aria-hidden />}>Approve</Button>
            <Confirm trigger={<Button variant="destructive">Cancel run</Button>} title="Cancel this run?" action="Cancel run" onConfirm={press}>Results so far are kept.</Confirm></Row>
        </Panel>
      </div>
    </>
  );
}
