'use client';

import { useState } from 'react';

import { Choice } from '@/components/common/Choice';
import { CopyButton } from '@/components/common/CopyButton';
import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { formatDate } from '@/lib/format';
import { ROLE_OPTIONS } from '@/modules/settings/constants';
import { useCreateInvitation } from '@/modules/settings/hooks/useCreateInvitation';
import { useWorkspace } from '@/modules/workspace/hooks/useWorkspace';
import type { Role } from '@/modules/workspace/types';

export function InviteForm() {
  const { can } = useWorkspace();
  const [role, setRole] = useState<Role>('editor');
  const invite = useCreateInvitation();
  // After # so the secret part never reaches a server log.
  const link = invite.data && `${window.location.origin}/invite#${invite.data.token}`;

  return (
    <div className="grid gap-3 border-b p-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field className="w-80 max-w-full">
          <FieldLabel htmlFor="invite-role">Invite someone as</FieldLabel>
          <Choice id="invite-role" value={role} onChange={setRole} options={ROLE_OPTIONS.filter((r) => r.value !== 'owner' && (r.value !== 'admin' || can('owner')))} />
        </Field>
        <Button loading={invite.isPending} onClick={() => invite.mutate(role)}>Create invitation link</Button>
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
