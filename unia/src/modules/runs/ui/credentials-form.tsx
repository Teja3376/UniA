'use client';

import { useState, type FormEvent } from 'react';

import { button, fieldLabel, input } from '@/lib/ui';

interface Props {
  page: string | null;
  pending: boolean;
  error: string | null;
  onSubmit: (email: string, password: string) => void;
}

export function CredentialsForm({ page, pending, error, onSubmit }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!email || !password) return;
    onSubmit(email, password);
    // Don't keep the values around after sending them.
    setPassword('');
  }

  return (
    <div className="my-3.5 rounded-lg border border-warning-line bg-warning-soft px-3.5 py-3 text-warning">
      <p className="m-0 mb-1 text-sm font-medium">Sign-in needed{page ? ` on ${page}` : ''}</p>
      <p className="m-0 mb-2.5 text-xs">Used for this run only. Never saved to disk or the report.</p>
      <form onSubmit={submit} className="grid items-end gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label>
          <span className={fieldLabel}>Email</span>
          <input className={input} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" autoComplete="off" required />
        </label>
        <label>
          <span className={fieldLabel}>Password</span>
          <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </label>
        <button type="submit" className={`${button} bg-surface`} disabled={pending || !email || !password}>Continue</button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export default CredentialsForm;
