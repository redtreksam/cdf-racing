import { useState } from 'react';
import { Loader2, Lock, MailCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Props = {
  onSuccess: () => void;
};

type Step = 'email' | 'code';

export default function SignInScreen({ onSuccess }: Props) {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (otpError) {
      // Never reveal whether an account exists for this address: always move to
      // the code step and keep the detail out of the interface.
      console.error('sign-in code request failed', otpError);
    }
    setStep('code');
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.replace(/\s/g, ''),
      type: 'email',
    });
    if (verifyError) {
      setBusy(false);
      console.error('sign-in code verification failed', verifyError);
      setError('That code is not valid or has expired. Request a new code and try again.');
      return;
    }
    setBusy(false);
    onSuccess();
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
            <form onSubmit={sendCode} className="mt-6 space-y-4">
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
              account, a 6-digit code is on its way. Enter it below to sign in.
            </p>
            <form onSubmit={verifyCode} className="mt-6 space-y-4">
              <div>
                <label htmlFor="signin-code" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Sign-in code
                </label>
                <input
                  id="signin-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-center font-display text-2xl font-bold tracking-[0.4em] text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                  placeholder="000000"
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
                Verify and sign in
              </button>
            </form>
            <button
              onClick={() => {
                setStep('email');
                setCode('');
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
