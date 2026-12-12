import { useMemo, useState } from 'react';
import { CalendarPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { supabase, type RaceStatus, type RaceWithDetails } from '@/lib/supabase';
import { formatDate } from '@/lib/date';
import { formatDistance } from '@/lib/format';

const DISCIPLINES = ['Road Race', 'Stage Race', 'Criterium', 'Time Trial', 'Gravel', 'Cyclocross'];

const STATUSES: RaceStatus[] = ['upcoming', 'live', 'completed'];

type Props = {
  races: RaceWithDetails[];
  onChanged: () => void;
};

type RaceForm = {
  name: string;
  date: string;
  end_date: string;
  location: string;
  discipline: string;
  status: RaceStatus;
  description: string;
  distance_km: string;
  elevation_m: string;
  course_map_url: string;
  course_map_embed: string;
};

const emptyForm: RaceForm = {
  name: '',
  date: '',
  end_date: '',
  location: '',
  discipline: 'Road Race',
  status: 'upcoming',
  description: '',
  distance_km: '',
  elevation_m: '',
  course_map_url: '',
  course_map_embed: '',
};

export default function RaceManager({ races, onChanged }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RaceForm>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedRaces = useMemo(
    () => [...races].sort((a, b) => b.date.localeCompare(a.date)),
    [races]
  );

  const set = (key: keyof RaceForm, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  function startNew() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function startEdit(race: RaceWithDetails) {
    setEditingId(race.id);
    setForm({
      name: race.name,
      date: race.date,
      end_date: race.end_date ?? '',
      location: race.location,
      discipline: race.discipline,
      status: race.status,
      description: race.description ?? '',
      distance_km: race.distance_km != null ? String(race.distance_km) : '',
      elevation_m: race.elevation_m != null ? String(race.elevation_m) : '',
      course_map_url: race.course_map_url ?? '',
      course_map_embed: race.course_map_embed ?? '',
    });
    setError(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  const validate = (): string | null => {
    if (!form.name.trim()) return 'Enter a race name.';
    if (!form.date) return 'Pick a start date.';
    if (form.end_date && form.end_date < form.date) return 'End date cannot be before the start date.';
    if (!form.location.trim()) return 'Enter a location.';
    if (!form.discipline) return 'Choose a discipline.';
    if (form.distance_km.trim() && (Number.isNaN(Number(form.distance_km)) || Number(form.distance_km) <= 0)) {
      return 'Distance must be a number greater than 0, or left empty.';
    }
    if (form.elevation_m.trim() && (Number.isNaN(Number(form.elevation_m)) || Number(form.elevation_m) < 0)) {
      return 'Elevation must be 0 or more, or left empty.';
    }
    return null;
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const payload = {
      name: form.name.trim(),
      date: form.date,
      end_date: form.end_date || null,
      location: form.location.trim(),
      discipline: form.discipline,
      status: form.status,
      description: form.description.trim() || null,
      distance_km: form.distance_km.trim() ? Number(form.distance_km) : null,
      elevation_m: form.elevation_m.trim() ? Number(form.elevation_m) : null,
      course_map_url: form.course_map_url.trim() || null,
      course_map_embed: form.course_map_embed.trim() || null,
    };
    const { error: dbError } = editingId
      ? await supabase.from('races').update(payload).eq('id', editingId)
      : await supabase.from('races').insert(payload);
    setBusy(false);
    if (dbError) {
      console.error('race save failed', dbError);
      setError('Could not save the race. Please check the details and try again.');
      return;
    }
    closeForm();
    onChanged();
  }

  async function handleDelete(race: RaceWithDetails) {
    const label = `${race.name} (${formatDate(race.date)})`;
    if (!window.confirm(`Delete "${label}"? Its schedule, flights, accommodation, and documents are removed too.`)) {
      return;
    }
    setBusy(true);
    setError(null);
    const { error: dbError } = await supabase.from('races').delete().eq('id', race.id);
    setBusy(false);
    if (dbError) {
      console.error('race delete failed', dbError);
      setError('Could not delete the race. Please try again.');
      return;
    }
    onChanged();
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100';
  const labelClass = 'text-xs font-semibold uppercase tracking-wider text-slate-400';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900">Races</h3>
          <p className="mt-0.5 text-sm text-slate-500">
            Create races and keep names, dates, locations, course maps, and stats up to date.
          </p>
        </div>
        {showForm ? (
          <button
            onClick={closeForm}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        ) : (
          <button
            onClick={startNew}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            New race
          </button>
        )}
      </div>

      {error && (
        <p className="mx-5 mt-4 rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-sm font-medium text-error-700">
          {error}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="border-b border-slate-100 bg-slate-50/60 px-5 py-5">
          <h4 className="font-display text-sm font-bold text-slate-700">
            {editingId ? 'Edit race' : 'Add a race'}
          </h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <label htmlFor="race-name" className={labelClass}>Race name</label>
              <input
                id="race-name"
                type="text"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Grafton to Inverell"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="race-discipline" className={labelClass}>Discipline</label>
              <select
                id="race-discipline"
                value={form.discipline}
                onChange={(e) => set('discipline', e.target.value)}
                className={inputClass}
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="race-date" className={labelClass}>Start date</label>
              <input
                id="race-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="race-end-date" className={labelClass}>End date (optional)</label>
              <input
                id="race-end-date"
                type="date"
                value={form.end_date}
                onChange={(e) => set('end_date', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="race-status" className={labelClass}>Status</label>
              <select
                id="race-status"
                value={form.status}
                onChange={(e) => set('status', e.target.value)}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s} className="capitalize">{s}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="race-location" className={labelClass}>Location</label>
              <input
                id="race-location"
                type="text"
                value={form.location}
                onChange={(e) => set('location', e.target.value)}
                placeholder="e.g. Inverell, NSW"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="race-distance" className={labelClass}>Total distance (km)</label>
              <input
                id="race-distance"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 228"
                value={form.distance_km}
                onChange={(e) => set('distance_km', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="race-elevation" className={labelClass}>Total elevation (m)</label>
              <input
                id="race-elevation"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 2800"
                value={form.elevation_m}
                onChange={(e) => set('elevation_m', e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="race-description" className={labelClass}>Description</label>
              <textarea
                id="race-description"
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="A short summary shown on the race page."
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="race-map-url" className={labelClass}>Course map link</label>
              <input
                id="race-map-url"
                type="url"
                value={form.course_map_url}
                onChange={(e) => set('course_map_url', e.target.value)}
                placeholder="https://…"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="race-map-embed" className={labelClass}>Course map embed URL</label>
              <input
                id="race-map-embed"
                type="url"
                value={form.course_map_embed}
                onChange={(e) => set('course_map_embed', e.target.value)}
                placeholder="https://www.google.com/maps/embed?…"
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-400">
                Paste the src link from a map's "Embed a map" code to show an interactive map on the race page.
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              <CalendarPlus className="h-4 w-4" />
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create race'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              disabled={busy}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead className="bg-slate-50">
            <tr className="border-b border-slate-200">
              <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Race</th>
              <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Dates</th>
              <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Location</th>
              <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Discipline</th>
              <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Status</th>
              <th className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Dist. / Elev.</th>
              <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedRaces.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-400">
                  No races yet. Click "New race" to add the first one.
                </td>
              </tr>
            ) : (
              sortedRaces.map((race) => (
                <tr key={race.id} className="transition-colors hover:bg-primary-50/40">
                  <td className="px-5 py-3 text-sm font-semibold text-slate-800">{race.name}</td>
                  <td className="px-5 py-3 text-sm text-slate-600">
                    {formatDate(race.date)}
                    {race.end_date ? ` – ${formatDate(race.end_date)}` : ''}
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-600">{race.location}</td>
                  <td className="px-5 py-3 text-sm text-slate-600">{race.discipline || '—'}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-600">
                      {race.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-600">
                    {race.distance_km != null || race.elevation_m != null ? (
                      <>
                        {formatDistance(race.distance_km)}
                        {race.elevation_m != null ? ` / ${race.elevation_m.toLocaleString()} m` : ''}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-5 py-3 text-right text-sm whitespace-nowrap">
                    <span className="inline-flex justify-end gap-2">
                      <button
                        onClick={() => startEdit(race)}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(race)}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-lg border border-error-200 px-3 py-1.5 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
