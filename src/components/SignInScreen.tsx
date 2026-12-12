import { useState } from 'react';
import { Loader2, Lock, MailCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Props = {
  onSuccess: () => void;
};

type Step = 'email' | 'sent';

export default function SignInScreen({ onSuccess }: Props) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Requests a magic link. The emailed link carries the session tokens, so the
  // client picks the session up automatically when the user clicks it
  // (detectSessionInUrl) — no code entry required.
  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: linkError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (linkError) {
      console.error('sign-in link request failed', linkError);
    }
    // Never reveal whether an account exists for this address: always show the
    // "check your email" step and keep the detail out of the interface.
    setStep('sent');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-lg">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          {step === 'email' ? <Lock className="h-5 w-5" /> : <MailCheck className="h-5 w-5" />}
        </span>
        <h1 className="mt-4 font-display text-xl font-bold text-slate-900">CDF Race Hub</h1>

        {step === 'email' ? (
          <>
            <p className="mt-1 text-sm text-slate-500">
              Enter your email and we'll send you a sign-in link.
            </p>
            <form onSubmit={sendLink} className="mt-6 space-y-4">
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
                Send sign-in link
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-500">
              If <span className="font-semibold text-slate-700">{email}</span> has an
              account, a sign-in link is on its way. Click the link in the email to
              sign in — no code needed.
            </p>
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
              The link expires after a short time. Didn't get it? Check your spam
              folder or send it again.
            </p>
            <button
              onClick={() => {
                setStep('email');
                setError(null);
              }}
              className="mt-4 text-xs text-slate-300 transition-colors hover:text-slate-500"
            >
              Use a different email
            </button>
          </>
        )}

        <p className="mt-6 text-center text-xs text-slate-400">
          Access is limited to accounts created by a team administrator.
        </p>
      </div>
    </div>
  );
}
