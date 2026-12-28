'use client';

import { useState } from 'react';

import { Confirm } from '@/components/common/Confirm';
import { CopyButton } from '@/components/common/CopyButton';
import { ErrorState } from '@/components/common/ErrorState';
import { FormError } from '@/components/common/FormError';
import { Loading } from '@/components/common/Loading';
import { Panel } from '@/components/layout/Panel';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/format';
import { useApiKeys } from '@/modules/integrations/hooks/useApiKeys';
import { useCreateApiKey } from '@/modules/integrations/hooks/useCreateApiKey';
import { useRevokeApiKey } from '@/modules/integrations/hooks/useRevokeApiKey';

export function ApiKeysPanel() {
  const [name, setName] = useState('');
  const { data, error, refetch } = useApiKeys();
  const create = useCreateApiKey(() => setName(''));
  const revoke = useRevokeApiKey();

  return (
    <Panel title="API keys">
      <form className="flex items-end gap-3 p-4" onSubmit={(event) => { event.preventDefault(); create.mutate(name); }}>
        <Field><FieldLabel htmlFor="key-name">What the key is for</FieldLabel><Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="GitHub Actions" maxLength={100} required /></Field>
        <Button type="submit" loading={create.isPending}>Create key</Button>
      </form>
      <div className="px-4"><FormError error={create.error} /></div>
      {create.data && (
        <div role="status" className="mx-4 mb-4 grid gap-2 rounded-md border border-warning bg-warning-soft p-3 text-sm">
          <p className="font-semibold text-warning">Copy this key now. It won’t be shown again.</p>
          <p className="break-all select-all">{create.data.key}</p>
          <div className="flex gap-2"><CopyButton text={create.data.key} label="Copy key" /><Button size="sm" variant="ghost" onClick={() => create.reset()}>I saved it</Button></div>
        </div>
      )}
      {!data ? <div className="p-4 pt-0">{error ? <ErrorState error={error} retry={() => void refetch()} /> : <Loading rows={2} />}</div> : data.length > 0 && (
        <ul className="divide-y border-t text-sm">
          {data.map((key) => (
            <li key={key.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{key.name} <span className="font-normal text-muted-foreground">{key.prefix}…</span></p>
                <p className="text-muted-foreground">{key.revokedAt ? `Revoked ${formatDate(key.revokedAt)}` : key.lastUsedAt ? `Last used ${formatDate(key.lastUsedAt)}` : `Created ${formatDate(key.createdAt)}, not used yet`}</p>
              </div>
              {!key.revokedAt && (
                <Confirm trigger={<Button size="sm" variant="destructive">Revoke</Button>} title={`Revoke ${key.name}?`} action="Revoke key" onConfirm={() => revoke.mutate(key.id)}>Pipelines that use it stop working right away.</Confirm>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
