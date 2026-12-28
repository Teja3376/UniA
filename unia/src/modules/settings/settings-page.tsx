'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Choice } from '@/components/choice';
import { Confirm } from '@/components/confirm';
import { CopyButton } from '@/components/copy-button';
import { PageHeader, Panel } from '@/components/page';
import { ErrorState, FormError, Loading } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useSave } from '@/hooks/use-save';
import { authClient } from '@/lib/auth-client';
import { formatDate } from '@/lib/format';
import { api, get } from '@/lib/http-client';
import { useWorkspace, type Role } from '@/modules/workspace/workspace';

interface Member { userId: string; email: string | null; role: Role; createdAt: string }
interface AuditEvent { id: string; actor: string; action: string; detail: string; createdAt: string }

const ROLE_OPTIONS = [
  { value: 'viewer', label: 'Viewer: reads results' }, { value: 'editor', label: 'Editor: also runs and edits tests' },
  { value: 'admin', label: 'Admin: also invites and manages keys' }, { value: 'owner', label: 'Owner: also manages people' },
] as const satisfies readonly { value: Role; label: string }[];

export default function SettingsPage() {
  const { workspace, can } = useWorkspace();
  const rename = useSave((name: string) => api.patch(`/organizations/${workspace.id}`, { name }), { done: 'Workspace saved', inlineError: true });
  return (
    <>
      <PageHeader title="Workspace settings" />
      <div className="grid max-w-4xl gap-6">
        {can('admin') && (
          <Panel title="Name">
            <form className="flex flex-wrap items-end gap-3 p-4" onSubmit={(event) => { event.preventDefault(); rename.mutate(String(new FormData(event.currentTarget).get('name'))); }}>
              <Field className="max-w-sm"><FieldLabel htmlFor="name">Workspace name</FieldLabel><Input id="name" name="name" defaultValue={workspace.name} maxLength={100} required /></Field>
              <Button type="submit" loading={rename.isPending}>Save changes</Button>
              <FormError error={rename.error} />
            </form>
          </Panel>
        )}
        <Members />
        {can('admin') && <Activity />}
      </div>
    </>
  );
}

function Members() {
  const { workspace, can } = useWorkspace();
  const { data: session } = authClient.useSession();
  const { data, error, refetch } = useQuery({ queryKey: ['members', workspace.id], queryFn: () => get<Member[]>(`/organizations/${workspace.id}/members`) });
  const path = (userId: string) => `/organizations/${workspace.id}/members/${encodeURIComponent(userId)}`;
  const changeRole = useSave(({ userId, role }: { userId: string; role: Role }) => api.patch(path(userId), { role }), { done: 'Role changed' });
  const remove = useSave((userId: string) => api.delete(path(userId)), { done: 'Member removed' });
  return (
    <Panel title="People">
      {can('admin') && <Invite />}
      {!data ? <div className="p-4">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading rows={2} />}</div> : (
        <ul className="divide-y text-sm">
          {data.map((member) => {
            const self = member.userId === session?.user.id;
            const name = member.email ?? 'Unknown email';
            return (
              <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="truncate font-medium">{name}{self && ' (you)'}</p><p className="text-muted-foreground">Joined {formatDate(member.createdAt)}</p></div>
                <div className="flex max-w-full flex-wrap items-center gap-2">
                  {can('owner')
                    ? <Choice label={`Role of ${name}`} className="w-72 max-w-full" value={member.role} onChange={(role) => changeRole.mutate({ userId: member.userId, role })} options={ROLE_OPTIONS} />
                    : <span>{ROLE_OPTIONS.find((r) => r.value === member.role)?.label}</span>}
                  {(can('owner') || self) && (
                    <Confirm trigger={<Button size="sm" variant="destructive">{self ? 'Leave' : 'Remove'}</Button>} title={self ? `Leave ${workspace.name}?` : `Remove ${name}?`} action={self ? 'Leave workspace' : 'Remove member'} onConfirm={() => remove.mutate(member.userId)}>
                      {self ? 'You lose access right away and need a new invitation to come back.' : 'They lose access right away. What they made stays.'}
                    </Confirm>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function Invite() {
  const { workspace, can } = useWorkspace();
  const [role, setRole] = useState<Role>('editor');
  const invite = useSave(async () => (await api.post<{ token: string; expiresAt: string }>(`/organizations/${workspace.id}/invitations`, { role })).data, { inlineError: true });
  // After # so the secret part never reaches a server log.
  const link = invite.data && `${window.location.origin}/invite#${invite.data.token}`;
  return (
    <div className="grid gap-3 border-b p-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field className="w-80 max-w-full">
          <FieldLabel htmlFor="invite-role">Invite someone as</FieldLabel>
          <Choice id="invite-role" value={role} onChange={setRole} options={ROLE_OPTIONS.filter((r) => r.value !== 'owner' && (r.value !== 'admin' || can('owner')))} />
        </Field>
        <Button loading={invite.isPending} onClick={() => invite.mutate()}>Create invitation link</Button>
      </div>
      <FormError error={invite.error} />
      {link && invite.data && (
        <div role="status" className="grid gap-2 rounded-md bg-muted p-3 text-sm">
          <p>Send this link to one person. It works once and expires {formatDate(invite.data.expiresAt)}.</p>
          <p className="break-all select-all">{link}</p>
          <div><CopyButton text={link} label="Copy link" /></div>
        </div>
      )}
    </div>
  );
}

const readable = (action: string) => action.replace('api_key', 'API key').replaceAll('_', ' ').replace('.', ' ').replace(/^./, (c) => c.toUpperCase());

function Activity() {
  const { workspace } = useWorkspace();
  const { data, error, refetch } = useQuery({ queryKey: ['audit', workspace.id], queryFn: () => get<AuditEvent[]>(`/organizations/${workspace.id}/audit`) });
  return (
    <Panel title="Activity" actions={<span className="text-sm text-muted-foreground">Last 200 events</span>}>
      {!data ? <div className="p-4">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading rows={3} />}</div> : data.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nothing yet.</p> : (
        <ul tabIndex={0} aria-label="Recent activity" className="max-h-[32rem] divide-y overflow-y-auto text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset">
          {data.map((event) => (
            <li key={event.id} className="grid gap-x-4 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto]">
              <span className="break-words"><span className="font-medium">{readable(event.action)}</span>{event.detail && `: ${event.detail}`}</span>
              <span className="text-muted-foreground">{event.actor}, {formatDate(event.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
