'use client';

import { useState, type FormEvent } from 'react';

import { button, fieldLabel, input } from '@/lib/ui';

interface Props {
  pending: boolean;
  error: string | null;
  onSubmit: (otp: string) => void;
}

export function OtpForm({ pending, error, onSubmit }: Props) {
  const [otp, setOtp] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!/^[A-Za-z0-9]{3,12}$/.test(otp)) return;
    onSubmit(otp);
    setOtp('');
  }

  return (
    <div className="my-3.5 rounded-lg border border-warning-line bg-warning-soft px-3.5 py-3 text-warning">
      <p className="m-0 mb-2.5 text-sm font-medium">Enter the code the site sent you</p>
      <form onSubmit={submit} className="grid items-end justify-start gap-2.5 sm:grid-cols-[200px_auto]">
        <label>
          <span className={fieldLabel}>Code</span>
          <input className={`${input} tracking-[4px]`} value={otp} onChange={(e) => setOtp(e.target.value.trim())} placeholder="123456" inputMode="numeric" autoComplete="one-time-code" required />
        </label>
        <button type="submit" className={`${button} bg-surface`} disabled={pending || otp.length < 3}>Continue</button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export default OtpForm;
