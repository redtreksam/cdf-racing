import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Mail, Phone, Plus, Search, Trash2, UserCog, X } from 'lucide-react';
import { supabase, type StaffMember } from '@/lib/supabase';

type Props = {
  members: StaffMember[];
  loading: boolean;
  isAdmin: boolean;
};

type AddForm = {
  name: string;
  role: string;
  phone_number: string;
  email: string;
};

const EMPTY_FORM: AddForm = { name: '', role: '', phone_number: '', email: '' };

export default function StaffList({ members, loading, isAdmin }: Props) {
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<AddForm>(EMPTY_FORM);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(() => {
    window.dispatchEvent(new Event('staff-members-changed'));
  }, []);

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.phone_number.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
    );
  }, [members, query]);

  useEffect(() => {
    setActionError(null);
  }, [showForm]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.role.trim() || !form.phone_number.trim() || !form.email.trim()) {
      setActionError('All fields are required.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const { error } = await supabase.from('staff_members').insert({
        name: form.name.trim(),
        role: form.role.trim(),
        phone_number: form.phone_number.trim(),
        email: form.email.trim(),
      });
      if (error) throw error;
      setForm(EMPTY_FORM);
      setShowForm(false);
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not add staff member. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(member: StaffMember) {
    setActionError(null);
    try {
      const { error } = await supabase.from('staff_members').delete().eq('id', member.id);
      if (error) throw error;
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not remove staff member. Please try again.');
    }
  }

  if (loading) {
    return (
      <section className="animate-fade-in">
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm font-medium text-slate-400">
          Loading the staff list…
        </div>
      </section>
    );
  }

  return (
    <section className="animate-fade-in">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600">CDF Racing Team</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Staff
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Contact details for the coaching, management, and support staff behind the team.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-sm font-semibold text-primary-700">
          <UserCog className="h-4 w-4" />
          {filteredMembers.length} {filteredMembers.length === 1 ? 'member' : 'members'}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, role, phone, or email"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? 'Cancel' : 'Add staff member'}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Jane Smith"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Role</label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              placeholder="Head Coach"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Phone number</label>
            <input
              type="tel"
              value={form.phone_number}
              onChange={(e) => setForm((f) => ({ ...f, phone_number: e.target.value }))}
              placeholder="+61 400 000 000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="jane@cdf.org"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              {submitting ? 'Saving…' : 'Save staff member'}
            </button>
            {actionError && (
              <span className="flex items-center gap-1.5 text-sm text-error-600">
                <AlertCircle className="h-4 w-4" />
                {actionError}
              </span>
            )}
          </div>
        </form>
      )}

      {actionError && !showForm && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {members.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-500">
            <UserCog className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-800">No staff members yet</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            Add coaching, management, and support staff to build the staff directory.
          </p>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-300" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-800">No staff found</h2>
          <p className="mt-1 text-sm text-slate-500">Try a different search.</p>
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Name</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Role</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Phone number</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Email</th>
                  {isAdmin && (
                    <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400"></th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="align-middle transition-colors hover:bg-primary-50/40">
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">{member.name}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{member.role}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      <a className="inline-flex items-center gap-2 hover:text-primary-700" href={`tel:${member.phone_number}`}>
                        <Phone className="h-4 w-4 text-primary-500" />
                        {member.phone_number}
                      </a>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      <a className="inline-flex items-center gap-2 hover:text-primary-700" href={`mailto:${member.email}`}>
                        <Mail className="h-4 w-4 text-primary-500" />
                        {member.email}
                      </a>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {isAdmin ? (
                        <button
                          onClick={() => handleDelete(member)}
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-error-100 hover:text-error-600"
                          title={`Remove ${member.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
