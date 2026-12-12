import { useMemo, useState } from 'react';
import { AlertCircle, Download, FileText, Mail, Pencil, Phone, Plus, Search, Trash2, Upload, UsersRound, X } from 'lucide-react';
import {
  AC_LICENCES_BUCKET,
  ACCEPTED_LICENCE_TYPES,
  AGE_CATEGORIES,
  GENDERS,
  MAX_LICENCE_FILES,
  supabase,
  type AgeCategory,
  type Gender,
  type TeamMember,
  type TeamMemberLicence,
} from '@/lib/supabase';

type Props = {
  members: TeamMember[];
  loading: boolean;
  isAdmin: boolean;
  userEmail: string | null;
};

type MemberForm = {
  first_name: string;
  surname: string;
  contact_number: string;
  email: string;
  ac_licence_number: string;
  uci_licence_number: string;
  age_category: AgeCategory;
  gender: Gender;
};

const emptyForm: MemberForm = {
  first_name: '',
  surname: '',
  contact_number: '',
  email: '',
  ac_licence_number: '',
  uci_licence_number: '',
  age_category: 'Elite',
  gender: 'Male',
};

export default function TeamList({ members, loading, isAdmin, userEmail }: Props) {
  const [query, setQuery] = useState('');
  const [ageCategory, setAgeCategory] = useState('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<MemberForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ first_name: '', surname: '', contact_number: '', email: '', ac_licence_number: '', uci_licence_number: '', gender: 'Male' as Gender });
  const [ownEditingId, setOwnEditingId] = useState<string | null>(null);
  const [ownForm, setOwnForm] = useState({ contact_number: '', email: '', ac_licence_number: '', uci_licence_number: '' });

  const normalizedUserEmail = userEmail?.trim().toLowerCase() ?? null;
  const isOwnRecord = (member: TeamMember) =>
    normalizedUserEmail !== null && member.email.trim().toLowerCase() === normalizedUserEmail;

  const ageCategories = useMemo(
    () => [...AGE_CATEGORIES],
    []
  );

  const filteredMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return members.filter((member) => {
      const matchesCategory = ageCategory === 'all' || member.age_category === ageCategory;
      const fullName = `${member.first_name} ${member.surname}`.toLowerCase();
      const matchesQuery =
        !normalizedQuery ||
        fullName.includes(normalizedQuery) ||
        member.email.toLowerCase().includes(normalizedQuery) ||
        member.contact_number.toLowerCase().includes(normalizedQuery) ||
        (member.ac_licence_number ?? '').toLowerCase().includes(normalizedQuery) ||
        (member.uci_licence_number ?? '').toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [ageCategory, members, query]);

  const refresh = () => window.dispatchEvent(new Event('team-members-changed'));

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!addForm.first_name.trim() || !addForm.surname.trim()) {
      setActionError('First name and surname are required.');
      return;
    }
    if (!addForm.contact_number.trim() || !addForm.email.trim()) {
      setActionError('Contact number and email are required.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const { error } = await supabase.from('team_members').insert({
        first_name: addForm.first_name.trim(),
        surname: addForm.surname.trim(),
        contact_number: addForm.contact_number.trim(),
        email: addForm.email.trim(),
        ac_licence_number: addForm.ac_licence_number.trim() || null,
        uci_licence_number: addForm.uci_licence_number.trim() || null,
        age_category: addForm.age_category,
        gender: addForm.gender,
      });
      if (error) throw error;
      setAddForm(emptyForm);
      setShowAddForm(false);
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not add the rider. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(member: TeamMember) {
    setEditingId(member.id);
    setEditForm({
      first_name: member.first_name,
      surname: member.surname,
      contact_number: member.contact_number,
      email: member.email,
      ac_licence_number: member.ac_licence_number ?? '',
      uci_licence_number: member.uci_licence_number ?? '',
      gender: member.gender,
    });
    setActionError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm({ first_name: '', surname: '', contact_number: '', email: '', ac_licence_number: '', uci_licence_number: '', gender: 'Male' });
  }

  async function saveEdit(member: TeamMember) {
    if (!editForm.first_name.trim() || !editForm.surname.trim()) {
      setActionError('First name and surname are required.');
      return;
    }
    if (!editForm.contact_number.trim() || !editForm.email.trim()) {
      setActionError('Contact number and email are required.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const { error } = await supabase
        .from('team_members')
        .update({
          first_name: editForm.first_name.trim(),
          surname: editForm.surname.trim(),
          contact_number: editForm.contact_number.trim(),
          email: editForm.email.trim(),
          ac_licence_number: editForm.ac_licence_number.trim() || null,
          uci_licence_number: editForm.uci_licence_number.trim() || null,
          gender: editForm.gender,
        })
        .eq('id', member.id);
      if (error) throw error;
      cancelEdit();
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not save the rider details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMember(member: TeamMember) {
    const label = `${member.first_name} ${member.surname}`;
    if (!window.confirm(`Remove ${label} from the team list? Their licence files are removed too.`)) {
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const paths = (member.team_member_licences ?? []).map((l) => l.storage_path);
      if (paths.length > 0) {
        await supabase.storage.from(AC_LICENCES_BUCKET).remove(paths);
      }
      const { error } = await supabase.from('team_members').delete().eq('id', member.id);
      if (error) throw error;
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not remove the rider. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function startOwnEdit(member: TeamMember) {
    setOwnEditingId(member.id);
    setOwnForm({
      contact_number: member.contact_number,
      email: member.email,
      ac_licence_number: member.ac_licence_number ?? '',
      uci_licence_number: member.uci_licence_number ?? '',
    });
    setActionError(null);
  }

  function cancelOwnEdit() {
    setOwnEditingId(null);
    setOwnForm({ contact_number: '', email: '', ac_licence_number: '', uci_licence_number: '' });
  }

  async function saveOwnDetails(member: TeamMember) {
    if (!ownForm.contact_number.trim() || !ownForm.email.trim()) {
      setActionError('Contact number and email are required.');
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const { error } = await supabase.rpc('update_own_contact_details', {
        p_contact_number: ownForm.contact_number.trim(),
        p_email: ownForm.email.trim(),
        p_ac_licence_number: ownForm.ac_licence_number.trim(),
        p_uci_licence_number: ownForm.uci_licence_number.trim(),
      });
      if (error) throw error;
      cancelOwnEdit();
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not save your details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpload(member: TeamMember, files: FileList) {
    const existing = member.team_member_licences ?? [];
    const room = MAX_LICENCE_FILES - existing.length;
    if (room <= 0) {
      setActionError(`Each rider can have a maximum of ${MAX_LICENCE_FILES} licence files.`);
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
          .from('team_member_licences')
          .insert({ team_member_id: member.id, storage_path: path, file_name: file.name });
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

  async function handleDelete(licence: TeamMemberLicence) {
    setActionError(null);
    try {
      const { error: rowErr } = await supabase
        .from('team_member_licences')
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

  async function handleAgeCategoryChange(member: TeamMember, value: AgeCategory) {
    setActionError(null);
    try {
      const { error } = await supabase
        .from('team_members')
        .update({ age_category: value })
        .eq('id', member.id);
      if (error) throw error;
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not update age category. Please try again.');
    }
  }

  async function handlePslToggle(member: TeamMember) {
    setActionError(null);
    const next = !member.psl;
    try {
      const { error } = await supabase
        .from('team_members')
        .update({ psl: next })
        .eq('id', member.id);
      if (error) throw error;
      refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not update PSL status. Please try again.');
    }
  }

  async function handleDownload(licence: TeamMemberLicence) {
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

  const inputClass =
    'w-full rounded-lg border border-primary-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100';
  const formInputClass =
    'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100';
  const labelClass = 'text-xs font-semibold uppercase tracking-wider text-slate-400';

  if (loading) {
    return (
      <section className="animate-fade-in">
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-sm font-medium text-slate-400">
          Loading the team list…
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
            Team List
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            Keep the full team roster, contact details, AusCycling licences, and age categories in one place.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-sm font-semibold text-primary-700">
            <UsersRound className="h-4 w-4" />
            {filteredMembers.length} of {members.length} {members.length === 1 ? 'member' : 'members'}
          </div>
          {isAdmin && (
            <button
              onClick={() => {
                setShowAddForm((v) => !v);
                setActionError(null);
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition-colors ${
                showAddForm
                  ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              {showAddForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showAddForm ? 'Cancel' : 'Add rider'}
            </button>
          )}
        </div>
      </div>

      {showAddForm && isAdmin && (
        <form
          onSubmit={handleAdd}
          className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className={labelClass}>First name</label>
            <input
              type="text"
              value={addForm.first_name}
              onChange={(e) => setAddForm((f) => ({ ...f, first_name: e.target.value }))}
              placeholder="Jane"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Surname</label>
            <input
              type="text"
              value={addForm.surname}
              onChange={(e) => setAddForm((f) => ({ ...f, surname: e.target.value }))}
              placeholder="Smith"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Age category</label>
            <select
              value={addForm.age_category}
              onChange={(e) => setAddForm((f) => ({ ...f, age_category: e.target.value as AgeCategory }))}
              className={formInputClass}
            >
              {AGE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Gender</label>
            <select
              value={addForm.gender}
              onChange={(e) => setAddForm((f) => ({ ...f, gender: e.target.value as Gender }))}
              className={formInputClass}
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Contact number</label>
            <input
              type="tel"
              value={addForm.contact_number}
              onChange={(e) => setAddForm((f) => ({ ...f, contact_number: e.target.value }))}
              placeholder="+61 400 000 000"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={addForm.email}
              onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="jane@example.com"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>AC Licence no. (optional)</label>
            <input
              type="text"
              value={addForm.ac_licence_number}
              onChange={(e) => setAddForm((f) => ({ ...f, ac_licence_number: e.target.value }))}
              placeholder="e.g. 12345678"
              className={formInputClass}
            />
          </div>
          <div>
            <label className={labelClass}>UCI Licence no. (optional)</label>
            <input
              type="text"
              value={addForm.uci_licence_number}
              onChange={(e) => setAddForm((f) => ({ ...f, uci_licence_number: e.target.value }))}
              placeholder="e.g. 100 666 12345 001"
              className={formInputClass}
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving…' : 'Add rider'}
            </button>
          </div>
        </form>
      )}

      {actionError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {members.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-500">
            <UsersRound className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-slate-800">No team members yet</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            {isAdmin
              ? 'Click "Add rider" above to add the first rider to the roster.'
              : "Add the team's rider details to populate this shared roster."}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search team members</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, phone, email, or licence no."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </label>
            <label className="sm:w-52">
              <span className="sr-only">Filter by age category</span>
              <select
                value={ageCategory}
                onChange={(event) => setAgeCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                <option value="all">All age categories</option>
                {ageCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {filteredMembers.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <Search className="mx-auto h-7 w-7 text-slate-300" />
              <h2 className="mt-3 font-display text-lg font-bold text-slate-800">No riders found</h2>
              <p className="mt-1 text-sm text-slate-500">Try a different search or age category.</p>
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1240px] text-left">
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">First Name</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Surname</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Age category</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Gender</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">AC Licence no.</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">UCI Licence no.</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Contact number</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">Email</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">AC Licence</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-400">PSL</th>
                      {(isAdmin || members.some(isOwnRecord)) && (
                        <th className="sticky right-0 bg-slate-50 px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-400 shadow-[-6px_0_8px_-6px_rgba(15,23,42,0.15)]">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMembers.map((member) => {
                      const licences = member.team_member_licences ?? [];
                      const canAdd = licences.length < MAX_LICENCE_FILES;
                      const isEditing = editingId === member.id;
                      return (
                        <tr key={member.id} className="align-top transition-colors hover:bg-primary-50/40">
                          <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editForm.first_name}
                                disabled={submitting}
                                onChange={(e) => setEditForm((f) => ({ ...f, first_name: e.target.value }))}
                                className={inputClass}
                                aria-label={`First name for ${member.first_name} ${member.surname}`}
                              />
                            ) : (
                              member.first_name
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editForm.surname}
                                disabled={submitting}
                                onChange={(e) => setEditForm((f) => ({ ...f, surname: e.target.value }))}
                                className={inputClass}
                                aria-label={`Surname for ${member.first_name} ${member.surname}`}
                              />
                            ) : (
                              member.surname
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <label>
                              <span className="sr-only">Age category for {member.first_name} {member.surname}</span>
                              {isAdmin ? (
                                <select
                                  value={member.age_category}
                                  onChange={(event) => handleAgeCategoryChange(member, event.target.value as AgeCategory)}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                                >
                                  {AGE_CATEGORIES.map((category) => (
                                    <option key={category} value={category}>
                                      {category}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-sm text-slate-600">{member.age_category}</span>
                              )}
                            </label>
                          </td>
                          <td className="px-5 py-4">
                            {isEditing ? (
                              <label>
                                <span className="sr-only">Gender for {member.first_name} {member.surname}</span>
                                <select
                                  value={editForm.gender}
                                  disabled={submitting}
                                  onChange={(event) => setEditForm((f) => ({ ...f, gender: event.target.value as Gender }))}
                                  className={inputClass}
                                >
                                  {GENDERS.map((g) => (
                                    <option key={g} value={g}>
                                      {g}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            ) : (
                              <span className="text-sm text-slate-600">{member.gender}</span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {isEditing || ownEditingId === member.id ? (
                              <input
                                type="text"
                                value={isEditing ? editForm.ac_licence_number : ownForm.ac_licence_number}
                                disabled={submitting}
                                onChange={(e) => (isEditing ? setEditForm((f) => ({ ...f, ac_licence_number: e.target.value })) : setOwnForm((f) => ({ ...f, ac_licence_number: e.target.value })))}
                                className={inputClass}
                                aria-label={`AC licence number for ${member.first_name} ${member.surname}`}
                              />
                            ) : (
                              member.ac_licence_number ?? (
                                <span className="text-slate-300">—</span>
                              )
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {isEditing || ownEditingId === member.id ? (
                              <input
                                type="text"
                                value={isEditing ? editForm.uci_licence_number : ownForm.uci_licence_number}
                                disabled={submitting}
                                onChange={(e) => (isEditing ? setEditForm((f) => ({ ...f, uci_licence_number: e.target.value })) : setOwnForm((f) => ({ ...f, uci_licence_number: e.target.value })))}
                                className={inputClass}
                                aria-label={`UCI licence number for ${member.first_name} ${member.surname}`}
                              />
                            ) : (
                              member.uci_licence_number ?? (
                                <span className="text-slate-300">—</span>
                              )
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {isEditing || ownEditingId === member.id ? (
                              <input
                                type="tel"
                                value={isEditing ? editForm.contact_number : ownForm.contact_number}
                                disabled={submitting}
                                onChange={(e) => (isEditing ? setEditForm((f) => ({ ...f, contact_number: e.target.value })) : setOwnForm((f) => ({ ...f, contact_number: e.target.value })))}
                                className={inputClass}
                                aria-label={`Contact number for ${member.first_name} ${member.surname}`}
                              />
                            ) : (
                              <a className="inline-flex items-center gap-2 hover:text-primary-700" href={`tel:${member.contact_number}`}>
                                <Phone className="h-4 w-4 text-primary-500" />
                                {member.contact_number}
                              </a>
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-600">
                            {isEditing || ownEditingId === member.id ? (
                              <input
                                type="email"
                                value={isEditing ? editForm.email : ownForm.email}
                                disabled={submitting}
                                onChange={(e) => (isEditing ? setEditForm((f) => ({ ...f, email: e.target.value })) : setOwnForm((f) => ({ ...f, email: e.target.value })))}
                                className={inputClass}
                                aria-label={`Email for ${member.first_name} ${member.surname}`}
                              />
                            ) : (
                              <a className="inline-flex items-center gap-2 hover:text-primary-700" href={`mailto:${member.email}`}>
                                <Mail className="h-4 w-4 text-primary-500" />
                                {member.email}
                              </a>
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
                                      onClick={() => handleDelete(licence)}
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
                          <td className="px-5 py-4">
                            {isAdmin ? (
                              <button
                                onClick={() => handlePslToggle(member)}
                                role="switch"
                                aria-checked={member.psl}
                                aria-label={`PSL for ${member.first_name} ${member.surname}`}
                                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-100 ${
                                  member.psl ? 'bg-primary-600' : 'bg-slate-200'
                                }`}
                              >
                                <span
                                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                                    member.psl ? 'translate-x-5' : 'translate-x-0.5'
                                  }`}
                                />
                              </button>
                            ) : (
                              <span className={`inline-block h-2.5 w-2.5 rounded-full ${member.psl ? 'bg-primary-500' : 'bg-slate-300'}`} title={member.psl ? 'PSL' : 'No PSL'} />
                            )}
                          </td>
                          {(isAdmin || isOwnRecord(member)) && (
                            <td className="sticky right-0 bg-white px-5 py-4 text-right text-sm whitespace-nowrap shadow-[-6px_0_8px_-6px_rgba(15,23,42,0.15)]">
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
                              ) : ownEditingId === member.id ? (
                                <span className="inline-flex justify-end gap-2">
                                  <button
                                    onClick={() => saveOwnDetails(member)}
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
        </>
      )}
    </section>
  );
}
