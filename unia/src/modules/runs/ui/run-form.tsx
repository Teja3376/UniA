'use client';

import { useState, type FormEvent } from 'react';

import { fieldLabel, input, primaryButton } from '@/lib/ui';
import type { RunRequest } from '../types';

interface Props {
  initialUrl?: string;
  disabled: boolean;
  pending: boolean;
  onRun: (request: RunRequest) => void;
}

export function RunForm({ initialUrl = '', disabled, pending, onRun }: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [maxPages, setMaxPages] = useState(25);
  const [maxDepth, setMaxDepth] = useState(3);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error();
    } catch {
      setError('Enter an http or https address');
      return;
    }
    setError(null);
    onRun({ url: url.trim(), maxPages, maxDepth });
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid grid-cols-2 items-end gap-2.5 sm:grid-cols-[minmax(0,1fr)_110px_110px_auto]">
        <label className="col-span-2 sm:col-span-1">
          <span className={fieldLabel}>Website URL</span>
          <input className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" disabled={disabled} required />
        </label>
        <label>
          <span className={fieldLabel}>Max pages</span>
          <input className={input} type="number" min={1} max={500} value={maxPages} onChange={(e) => setMaxPages(Number(e.target.value) || 1)} disabled={disabled} />
        </label>
        <label>
          <span className={fieldLabel}>Max depth</span>
          <input className={input} type="number" min={0} max={10} value={maxDepth} onChange={(e) => setMaxDepth(Number(e.target.value) || 0)} disabled={disabled} />
        </label>
        <button type="submit" className={`${primaryButton} col-span-2 justify-center sm:col-span-1`} disabled={disabled || pending}>
          ▶ Run
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </form>
  );
}

export default RunForm;
