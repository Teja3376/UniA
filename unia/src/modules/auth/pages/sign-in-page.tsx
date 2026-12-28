'use client';

import { useState, type FormEvent } from 'react';

import { authClient } from '@/lib/auth-client';
import { button, card, fieldLabel, input, primaryButton } from '@/lib/ui';

// Sign in (or create an account) with Neon Auth before using UniA.
export function SignInPage() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email || password.length < 8 || (mode === 'sign-up' && !name)) {
      setError(mode === 'sign-up' ? 'Enter your name, email and a password of 8+ characters' : 'Enter your email and password');
      return;
    }
    setPending(true);
    setError(null);
    const result =
      mode === 'sign-in'
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name });
    setPending(false);
    if (result.error) setError(result.error.message ?? 'Sign-in failed. Try again.');
    else setPassword('');
  }

  return (
    <section className={`${card} mx-auto mt-10 max-w-sm`}>
      <h1 className="mb-1 text-lg font-medium">{mode === 'sign-in' ? 'Sign in to UniA' : 'Create your UniA account'}</h1>
      <p className="mb-4 text-sm text-ink-2">Signed in with Neon Auth.</p>
      <form onSubmit={submit} className="grid gap-3" noValidate>
        {mode === 'sign-up' && (
          <label>
            <span className={fieldLabel}>Name</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
        )}
        <label>
          <span className={fieldLabel}>Email</span>
          <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@company.com" />
        </label>
        <label>
          <span className={fieldLabel}>Password</span>
          <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} />
        </label>
        {error && <p className="m-0 text-sm text-danger">{error}</p>}
        <button type="submit" className={`${primaryButton} justify-center`} disabled={pending}>
          {mode === 'sign-in' ? 'Sign in' : 'Create account'}
        </button>
        <button type="button" className={`${button} justify-center`} onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(null); }}>
          {mode === 'sign-in' ? 'Create an account' : 'I have an account'}
        </button>
      </form>
    </section>
  );
}

export default SignInPage;
