import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Props = {
  onSuccess: () => void;
};

export default function SignInScreen({ onSuccess }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setBusy(false);
    onSuccess();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-xl font-bold text-slate-900">CDF Race Hub</h1>
        <p className="mt-1 text-sm text-slate-500">
          Sign in to view the race calendar, team list, and staff details.
        </p>

        <form onSubmit={signIn} className="mt-6 space-y-4">
          <div>
            <label htmlFor="signin-email" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Email
            </label>
            <input
              id="signin-email"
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
            <label htmlFor="signin-password" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-sm font-medium text-error-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign in
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Accounts are created by a team administrator.
        </p>
      </div>
    </div>
  );
}
