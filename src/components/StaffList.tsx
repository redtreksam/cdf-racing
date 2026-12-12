import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Download, FileText, Mail, Pencil, Phone, Plus, Search, Trash2, Upload, UserCog, X } from 'lucide-react';
import {
  AC_LICENCES_BUCKET,
  ACCEPTED_LICENCE_TYPES,
  MAX_LICENCE_FILES,
  supabase,
  type StaffMember,
  type StaffMemberLicence,
} from '@/lib/supabase';

type Props = {
  members: StaffMember[];
  loading: boolean;
  isAdmin: boolean;
  userEmail: string | null;
};

type StaffForm = {
  name: string;
  role: string;
  phone_number: string;
  email: string;
  ac_licence_number: string;
  uci_licence_number: string;
};

const EMPTY_FORM: StaffForm = { name: '', role: '', phone_number: '', email: '', ac_licence_number: '', uci_licence_number: '' };

export default function StaffList({ members, loading, isAdmin, userEmail }: Props) {
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<StaffForm>(EMPTY_FORM);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<StaffForm>(EMPTY_FORM);
  const [ownEditingId, setOwnEditingId] = useState<string | null>(null);
  const [ownForm, setOwnForm] = useState({ ac_licence_number: '', uci_licence_number: '' });

  const normalizedUserEmail = userEmail?.trim().toLowerCase() ?? null;
  const isOwnRecord = (member: StaffMember) =>
    normalizedUserEmail !== null && member.email.trim().toLowerCase() === normalizedUserEmail;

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
        m.email.toLowerCase().includes(q) ||
        (m.ac_licence_number ?? '').toLowerCase().includes(q) ||
        (m.uci_licence_number ?? '').toLowerCase().includes(q)
    );
  }, [members, query]);

  useEffect(() => {
    setActionError(null);
  }, [showForm]);

  const inputClass =
    'w-full rounded-lg border border-primary-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100';
  const formInputClass =
    'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100';
  const labelClass = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400';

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
        ac_licence_number: form.ac_licence_number.trim() || null,
        uci_licence_number: form.uci_licence_number.trim() || null,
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

  function startEdit(member: StaffMember) {
    setEditingId(member.id);
    setEditForm({
      name: member.name,
      role: member.role,
      phone_number: member.phone_number,
      email: member.email,
      ac_licence_number: member.ac_licence_number ?? '',
      uci_licence_number: member.uci_licence_number ?? '',
    });
    setActionError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(EMPTY_FORM);
  }

  async function saveEdit(member: StaffMember) {
    if (!editForm.name.trim() || !editForm.role.trim() || !editForm.phone_number.trim() || !editForm.email.trim()) {
      setActionError('All fields are required.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const { error } = await supabase
        .from('staff_members')
        .update({
          name: editForm.name.trim(),
          role: editForm.role.trim(),
          phone_number: editForm.phone_number.trim(),
          email: editForm.email.trim(),
          ac_licence_number: editForm.ac_licence_number.trim() || null,
          uci_licence_number: editForm.uci_licence_number.trim() || null,
        })
        .eq('id', member.id);
      if (error) throw error;
      cancelEdit();
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not save the staff details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function startOwnEdit(member: StaffMember) {
    setOwnEditingId(member.id);
    setOwnForm({
      ac_licence_number: member.ac_licence_number ?? '',
      uci_licence_number: member.uci_licence_number ?? '',
    });
    setActionError(null);
  }

  function cancelOwnEdit() {
    setOwnEditingId(null);
    setOwnForm({ ac_licence_number: '', uci_licence_number: '' });
  }

  async function saveOwnLicenceNumbers() {
    setSubmitting(true);
    setActionError(null);
    try {
      const { error } = await supabase.rpc('update_own_staff_licence_numbers', {
        p_ac_licence_number: ownForm.ac_licence_number.trim(),
        p_uci_licence_number: ownForm.uci_licence_number.trim(),
      });
      if (error) throw error;
      cancelOwnEdit();
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not save your licence numbers. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMember(member: StaffMember) {
    if (!window.confirm(`Remove ${member.name} from the staff list? Their licence files are removed too.`)) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const paths = (member.staff_member_licences ?? []).map((l) => l.storage_path);
      if (paths.length > 0) {
        await supabase.storage.from(AC_LICENCES_BUCKET).remove(paths);
      }
      const { error } = await supabase.from('staff_members').delete().eq('id', member.id);
      if (error) throw error;
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not remove staff member. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpload(member: StaffMember, files: FileList) {
    const existing = member.staff_member_licences ?? [];
    const room = MAX_LICENCE_FILES - existing.length;
    if (room <= 0) {
      setActionError(`Each staff member can have a maximum of ${MAX_LICENCE_FILES} licence files.`);
      return;
    }

    const selected = Array.from(files).slice(0, room);
    if (selected.length === 0) return;

    setActionError(null);
    try {
      for (const file of selected) {
        if (!ACCEPTED_LICENCE_TYPES.includes(file.type)) {
          throw new Error('Only PDF or image files are accepted.');
        }
        const ext = file.name.split('.').pop() ?? 'file';
        const path = `${member.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from(AC_LICENCES_BUCKET)
          .upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) throw upErr;
        const { error: rowErr } = await supabase
          .from('staff_member_licences')
          .insert({ staff_member_id: member.id, storage_path: path, file_name: file.name });
        if (rowErr) {
          await supabase.storage.from(AC_LICENCES_BUCKET).remove([path]);
          throw rowErr;
        }
      }
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not upload the file. Please try again.');
    }
  }

  async function handleDeleteLicence(licence: StaffMemberLicence) {
    setActionError(null);
    try {
      const { error: rowErr } = await supabase
        .from('staff_member_licences')
        .delete()
        .eq('id', licence.id);
      if (rowErr) throw rowErr;
      const { error: fileErr } = await supabase.storage
        .from(AC_LICENCES_BUCKET)
        .remove([licence.storage_path]);
      if (fileErr) throw fileErr;
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not remove the file. Please try again.');
    }
  }

  async function handleDownload(licence: StaffMemberLicence) {
    setActionError(null);
    try {
      const { data, error } = await supabase.storage
        .from(AC_LICENCES_BUCKET)
        .createSignedUrl(licence.storage_path, 60);
      if (error || !data?.signedUrl) throw error ?? new Error('Could not generate a download link.');
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not download the file. Please try again.');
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
            placeholder="Search by name, role, phone, email, or licence no."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setShowForm((v) => !v);
              setActionError(null);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors ${
              showForm
                ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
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
            <label className={labelClass}>Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Jane Smith"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Role</label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              placeholder="Head Coach"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone number</label>
            <input
              type="tel"
              value={form.phone_number}
              onChange={(e) => setForm((f) => ({ ...f, phone_number: e.target.value }))}
              placeholder="+61 400 000 000"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="jane@cdf.org"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>AC Licence no. (optional)</label>
            <input
              type="text"
              value={form.ac_licence_number}
              onChange={(e) => setForm((f) => ({ ...f, ac_licence_number: e.target.value }))}
              placeholder="e.g. 12345678"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>UCI Licence no. (optional)</label>
            <input
              type="text"
              value={form.uci_licence_number}
              onChange={(e) => setForm((f) => ({ ...f, uci_licence_number: e.target.value }))}
              placeholder="e.g. 100 666 12345 001"
              className={formInputClass}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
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
            {isAdmin
              ? 'Click "Add staff member" above to add the first staff member.'
              : 'Add coaching, management, and support staff to build the staff directory.'}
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
            <table className="w-full min-w-[1180px] text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Name</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Role</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">AC Licence no.</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">UCI Licence no.</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">AC Licence</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Phone number</th>
                  <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Email</th>
                  {(isAdmin || members.some(isOwnRecord)) && (
                    <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => {
                  const licences = member.staff_member_licences ?? [];
                  const canAdd = licences.length < MAX_LICENCE_FILES;
                  const isEditing = editingId === member.id;
                  const isOwnEditing = ownEditingId === member.id;
                  return (
                    <tr key={member.id} className="align-top transition-colors hover:bg-primary-50/40">
                      <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.name}
                            disabled={submitting}
                            onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                            className={inputClass}
                            aria-label={`Name for ${member.name}`}
                          />
                        ) : (
                          member.name
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.role}
                            disabled={submitting}
                            onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                            className={inputClass}
                            aria-label={`Role for ${member.name}`}
                          />
                        ) : (
                          member.role
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {isEditing || isOwnEditing ? (
                          <input
                            type="text"
                            value={isEditing ? editForm.ac_licence_number : ownForm.ac_licence_number}
                            disabled={submitting}
                            onChange={(e) => (isEditing ? setEditForm((f) => ({ ...f, ac_licence_number: e.target.value })) : setOwnForm((f) => ({ ...f, ac_licence_number: e.target.value })))}
                            className={inputClass}
                            aria-label={`AC licence number for ${member.name}`}
                          />
                        ) : (
                          member.ac_licence_number ?? <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {isEditing || isOwnEditing ? (
                          <input
                            type="text"
                            value={isEditing ? editForm.uci_licence_number : ownForm.uci_licence_number}
                            disabled={submitting}
                            onChange={(e) => (isEditing ? setEditForm((f) => ({ ...f, uci_licence_number: e.target.value })) : setOwnForm((f) => ({ ...f, uci_licence_number: e.target.value })))}
                            className={inputClass}
                            aria-label={`UCI licence number for ${member.name}`}
                          />
                        ) : (
                          member.uci_licence_number ?? <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1.5">
                          {licences.map((licence) => (
                            <div
                              key={licence.id}
                              className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs"
                            >
                              <FileText className="h-4 w-4 shrink-0 text-primary-500" />
                              <span className="max-w-[12rem] truncate font-medium text-slate-700" title={licence.file_name}>
                                {licence.file_name}
                              </span>
                              <button
                                onClick={() => handleDownload(licence)}
                                className="ml-auto rounded p-1 text-slate-400 transition-colors hover:bg-primary-100 hover:text-primary-700"
                                title="Download"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </button>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeleteLicence(licence)}
                                  className="rounded p-1 text-slate-400 transition-colors hover:bg-error-100 hover:text-error-600"
                                  title="Remove"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                          {(isAdmin || isOwnRecord(member)) && canAdd && (
                            <label className={`inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              licences.length === 0
                                ? 'border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100'
                                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                            }`}>
                              <Upload className="h-3.5 w-3.5" />
                              {licences.length === 0 ? 'Upload AC Licence' : 'Add another'}
                              <input
                                type="file"
                                accept={ACCEPTED_LICENCE_TYPES.join(',')}
                                multiple
                                className="hidden"
                                onChange={(event) => {
                                  if (event.target.files && event.target.files.length > 0) {
                                    handleUpload(member, event.target.files);
                                    event.target.value = '';
                                  }
                                }}
                              />
                            </label>
                          )}
                          {!canAdd && licences.length === 0 && (
                            <span className="text-xs text-slate-400">Max files reached</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {isEditing ? (
                          <input
                            type="tel"
                            value={editForm.phone_number}
                            disabled={submitting}
                            onChange={(e) => setEditForm((f) => ({ ...f, phone_number: e.target.value }))}
                            className={inputClass}
                            aria-label={`Phone number for ${member.name}`}
                          />
                        ) : (
                          <a className="inline-flex items-center gap-2 hover:text-primary-700" href={`tel:${member.phone_number}`}>
                            <Phone className="h-4 w-4 text-primary-500" />
                            {member.phone_number}
                          </a>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {isEditing ? (
                          <input
                            type="email"
                            value={editForm.email}
                            disabled={submitting}
                            onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                            className={inputClass}
                            aria-label={`Email for ${member.name}`}
                          />
                        ) : (
                          <a className="inline-flex items-center gap-2 hover:text-primary-700" href={`mailto:${member.email}`}>
                            <Mail className="h-4 w-4 text-primary-500" />
                            {member.email}
                          </a>
                        )}
                      </td>
                      {(isAdmin || isOwnRecord(member)) && (
                        <td className="px-5 py-4 text-right text-sm whitespace-nowrap">
                          {isEditing ? (
                            <span className="inline-flex justify-end gap-2">
                              <button
                                onClick={() => saveEdit(member)}
                                disabled={submitting}
                                className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
                              >
                                Save
                              </button>
                              <button
                                onClick={cancelEdit}
                                disabled={submitting}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : isOwnEditing ? (
                            <span className="inline-flex justify-end gap-2">
                              <button
                                onClick={saveOwnLicenceNumbers}
                                disabled={submitting}
                                className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
                              >
                                Save
                              </button>
                              <button
                                onClick={cancelOwnEdit}
                                disabled={submitting}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <span className="inline-flex justify-end gap-2">
                              {isAdmin && (
                                <button
                                  onClick={() => startEdit(member)}
                                  disabled={submitting}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                              )}
                              {!isAdmin && isOwnRecord(member) && (
                                <button
                                  onClick={() => startOwnEdit(member)}
                                  disabled={submitting}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit my details
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeleteMember(member)}
                                  disabled={submitting}
                                  className="inline-flex items-center gap-1 rounded-lg border border-error-200 px-3 py-1.5 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Remove
                                </button>
                              )}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
