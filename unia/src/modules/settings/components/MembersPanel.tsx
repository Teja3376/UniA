'use client';

import { Choice } from '@/components/common/Choice';
import { Confirm } from '@/components/common/Confirm';
import { ErrorState } from '@/components/common/ErrorState';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { formatDate } from '@/lib/format';
import { InviteForm } from '@/modules/settings/components/InviteForm';
import { ROLE_OPTIONS } from '@/modules/settings/constants';
import { useChangeRole } from '@/modules/settings/hooks/useChangeRole';
import { useMembers } from '@/modules/settings/hooks/useMembers';
import { useRemoveMember } from '@/modules/settings/hooks/useRemoveMember';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';

export function MembersPanel() {
  const { workspace, can } = useWorkspace();
  const { data: session } = authClient.useSession();
  const { data, error, refetch } = useMembers();
  const changeRole = useChangeRole();
  const remove = useRemoveMember();

  return (
    <Panel title="People">
      {can('admin') && <InviteForm />}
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
