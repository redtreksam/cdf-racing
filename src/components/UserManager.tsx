import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Loader2, Plus, Trash2, UserRound, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export const MANAGE_USERS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-users`;

async function callManageUsers(token: string, body: Record<string, unknown>) {
  const response = await fetch(MANAGE_USERS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(json?.error ?? 'Request failed.');
  }
  return json;
}

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

type ManagedUser = {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  isAdmin?: boolean;
};

type Props = {
  currentUserId: string | null;
};

export default function UserManager({ currentUserId }: Props) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [email, setEmail] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = await getAccessToken();
    if (!token) {
      setError('Your session expired. Sign in again.');
      setLoading(false);
      return;
    }
    try {
      const body = await callManageUsers(token, { action: 'list' });
      if (!body || !Array.isArray(body.users)) {
        setError('Unexpected response loading users.');
      } else {
        setUsers(body.users as ManagedUser[]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const token = await getAccessToken();
    if (!token) {
      setError('Your session expired. Sign in again.');
      setBusy(false);
      return;
    }
    try {
      await callManageUsers(token, { action: 'create', email });
      setEmail('');
      setShowAdd(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  const removeUser = async (user: ManagedUser) => {
    if (!window.confirm(`Remove ${user.email}'s access? They will no longer be able to sign in.`)) return;
    setBusy(true);
    setError(null);
    const token = await getAccessToken();
    if (!token) {
      setError('Your session expired. Sign in again.');
      setBusy(false);
      return;
    }
    try {
      await callManageUsers(token, { action: 'delete', userId: user.id });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the account.');
    } finally {
      setBusy(false);
    }
  };

  const setAdmin = async (user: ManagedUser, makeAdmin: boolean) => {
    if (
      !makeAdmin &&
      !window.confirm(
        `Remove administrator access from ${user.email}? They will keep their sign-in access but lose admin features.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    const token = await getAccessToken();
    if (!token) {
      setError('Your session expired. Sign in again.');
      setBusy(false);
      return;
    }
    try {
      await callManageUsers(token, {
        action: makeAdmin ? 'grant-admin' : 'revoke-admin',
        userId: user.id,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update administrator access.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Users
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            People with access to the app. Administrators can manage races, teams and other users.
          </p>
        </div>
        <button
          onClick={() => {
            setShowAdd((v) => !v);
            setError(null);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAdd ? 'Cancel' : 'Add user'}
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-sm font-medium text-error-700">
          {error}
        </p>
      )}

      {showAdd && (
        <form
          onSubmit={addUser}
          className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h3 className="font-display text-base font-bold text-slate-900">Add a user</h3>
          <p className="mt-1 text-sm text-slate-500">
            They'll sign in using a code emailed to this address — no password needed.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="user-email" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Email
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rider@example.com"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </button>
        </form>
      )}

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">User</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Role</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Last signed in</th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary-500" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-400">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="transition-colors hover:bg-primary-50/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                          <UserRound className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{user.email}</p>
                          {user.id === currentUserId && (
                            <p className="text-xs font-medium text-primary-600">You</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {user.isAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700 ring-1 ring-inset ring-primary-200">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Admin
                        </span>
                      ) : (
                        <span className="text-sm text-slate-400">Member</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {user.last_sign_in_at
                        ? new Date(user.last_sign_in_at).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-right text-sm whitespace-nowrap">
                      {user.id === currentUserId ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setAdmin(user, !user.isAdmin)}
                            disabled={busy}
                            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              user.isAdmin
                                ? 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                : 'border-primary-200 text-primary-700 hover:bg-primary-50'
                            }`}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {user.isAdmin ? 'Remove admin' : 'Make admin'}
                          </button>
                          <button
                            onClick={() => removeUser(user)}
                            disabled={busy}
                            className="inline-flex items-center gap-1 rounded-lg border border-error-200 px-3 py-1.5 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
