import { useEffect, useState } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Props = {
  onClose: () => void;
  onSuccess: () => void;
};

export default function AdminLogin({ onClose, onSuccess }: Props) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setBusy(false);
      setError(signInError.message);
      return;
    }
    const { data: isAdmin, error: claimError } = await supabase.rpc('claim_admin');
    if (claimError || !isAdmin) {
      await supabase.auth.signOut();
      setBusy(false);
      setError('This account does not have administrator access.');
      return;
    }
    setBusy(false);
    onSuccess();
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (signUpError) {
      setBusy(false);
      setError(signUpError.message);
      return;
    }
    if (!data.session) {
      setBusy(false);
      setNotice('Account created. Please sign in.');
      setMode('signin');
      return;
    }
    const { data: isAdmin, error: claimError } = await supabase.rpc('claim_admin');
    if (claimError || !isAdmin) {
      await supabase.auth.signOut();
      setBusy(false);
      setError('An administrator already exists. Ask them to sign in and add you.');
      return;
    }
    setBusy(false);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm animate-slide-up rounded-3xl bg-white p-7 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
          {mode === 'signin' ? 'Administrator sign in' : 'Create admin account'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'signin'
            ? 'Only team administrators can manage race details.'
            : 'The first account created becomes the administrator.'}
        </p>

        <form onSubmit={mode === 'signin' ? signIn : signUp} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              placeholder={mode === 'signin' ? '••••••••' : 'At least 6 characters'}
            />
          </div>

          {error && (
            <p className="rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-sm font-medium text-error-700">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-sm font-medium text-primary-700">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <button
          onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError(null);
            setNotice(null);
          }}
          className="mt-4 text-xs text-slate-300 transition-colors hover:text-slate-500"
        >
          {mode === 'signin' ? 'Create admin account' : 'Back to sign in'}
        </button>
      </div>
    </div>
  );
}
