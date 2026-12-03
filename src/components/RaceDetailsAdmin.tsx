import { useMemo, useState } from 'react';
import { Loader2, LogOut, Plus, Trash2 } from 'lucide-react';
import {
  supabase,
  type RaceCategory,
  type RaceCategoryDetail,
  type RaceWithDetails,
} from '@/lib/supabase';
import { formatDate } from '@/lib/date';
import { formatDistance, formatTimeLaps } from '@/lib/format';

const CATEGORY_ORDER: RaceCategory[] = [
  'men_elite',
  'women_elite',
  'men_u23',
  'women_u23',
  'men_u19',
  'women_u19',
];

const categoryLabels: Record<RaceCategory, string> = {
  men_elite: "Men's Elite",
  women_elite: "Women's Elite",
  men_u19: "Men's U19",
  women_u19: "Women's U19",
  men_u23: "Men's U23",
  women_u23: "Women's U23",
};

type Props = {
  races: RaceWithDetails[];
  onSignOut: () => void;
  onChanged: () => void;
};

type Draft = {
  category: RaceCategory;
  race_date: string;
  start_time: string;
  distance_km: string;
  elevation_m: string;
  time_minutes: string;
  laps: string;
};

const emptyDraft: Draft = {
  category: 'men_elite',
  race_date: '',
  start_time: '',
  distance_km: '',
  elevation_m: '',
  time_minutes: '',
  laps: '',
};

export default function RaceDetailsAdmin({ races, onSignOut, onChanged }: Props) {
  const [selectedRaceId, setSelectedRaceId] = useState<string>(races[0]?.id ?? '');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ distance_km: '', elevation_m: '', time_minutes: '', laps: '' });

  const selectedRace = useMemo(
    () => races.find((r) => r.id === selectedRaceId) ?? races[0] ?? null,
    [races, selectedRaceId]
  );

  const details = useMemo(() => {
    if (!selectedRace) return [];
    return [...selectedRace.race_details].sort(
      (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
    );
  }, [selectedRace]);

  const existingCategories = new Set(details.map((d) => d.category));
  const availableCategories = CATEGORY_ORDER.filter((c) => !existingCategories.has(c));

  const isCriterium = selectedRace?.discipline === 'Criterium';

  const validateValues = (
    distance: string,
    elevation: string,
    timeMinutes: string,
    laps: string
  ): string | null => {
    const hasDistance = distance !== '';
    const hasTime = timeMinutes !== '';
    if (!hasDistance && !hasTime) {
      return 'Enter a distance OR a time + laps value (not both).';
    }
    if (hasDistance && hasTime) {
      return 'Enter a distance OR a time + laps value — never both.';
    }
    if (hasTime && !isCriterium) {
      return 'Time + laps can only be used for Criterium races.';
    }
    if (hasDistance && (Number.isNaN(Number(distance)) || Number(distance) <= 0)) {
      return 'Distance must be a number greater than 0 (decimals allowed, e.g. 28.8).';
    }
    if (hasTime && (Number.isNaN(Number(timeMinutes)) || Number(timeMinutes) <= 0)) {
      return 'Time must be a number of minutes greater than 0 (e.g. 60).';
    }
    if (laps !== '' && (Number.isNaN(Number(laps)) || Number(laps) < 0)) {
      return 'Laps must be 0 or more, and can only be set together with a time.';
    }
    if (laps !== '' && !hasTime) {
      return 'Laps can only be set together with a time.';
    }
    if (elevation && (Number.isNaN(Number(elevation)) || Number(elevation) <= 0)) {
      return 'Elevation must be a number greater than 0, or left empty.';
    }
    return null;
  };

  const addDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRace) return;
    const distance = draft.distance_km.trim();
    const elevation = draft.elevation_m.trim();
    const timeMinutes = draft.time_minutes.trim();
    const laps = draft.laps.trim();
    if (!draft.race_date || !draft.start_time) {
      setError('Pick a race date and start time.');
      return;
    }
    const validationError = validateValues(distance, elevation, timeMinutes, laps);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: insertError } = await supabase.from('race_details').insert({
      race_id: selectedRace.id,
      category: draft.category,
      race_date: draft.race_date,
      start_time: `${draft.start_time}:00`,
      distance_km: distance ? Number(distance) : null,
      elevation_m: elevation ? Number(elevation) : null,
      time_minutes: timeMinutes ? Number(timeMinutes) : null,
      laps: laps ? Number(laps) : null,
    });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setDraft(emptyDraft);
    onChanged();
  };

  const startEdit = (detail: RaceCategoryDetail) => {
    setEditingId(detail.id);
    setEditDraft({
      distance_km: detail.distance_km != null ? String(detail.distance_km) : '',
      elevation_m: detail.elevation_m != null ? String(detail.elevation_m) : '',
      time_minutes: detail.time_minutes != null ? String(detail.time_minutes) : '',
      laps: detail.laps != null ? String(detail.laps) : '',
    });
    setError(null);
  };

  const saveEdit = async (detail: RaceCategoryDetail) => {
    const distance = editDraft.distance_km.trim();
    const elevation = editDraft.elevation_m.trim();
    const timeMinutes = editDraft.time_minutes.trim();
    const laps = editDraft.laps.trim();
    const validationError = validateValues(distance, elevation, timeMinutes, laps);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase
      .from('race_details')
      .update({
        distance_km: distance ? Number(distance) : null,
        elevation_m: elevation ? Number(elevation) : null,
        time_minutes: timeMinutes ? Number(timeMinutes) : null,
        laps: laps ? Number(laps) : null,
      })
      .eq('id', detail.id);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEditingId(null);
    onChanged();
  };

  const deleteDetail = async (detail: RaceCategoryDetail) => {
    setBusy(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from('race_details')
      .delete()
      .eq('id', detail.id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    onChanged();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    onSignOut();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Manage race details
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add or update the category schedule for each race. Distances accept decimals (e.g. 28.8).
          </p>
        </div>
        <button
          onClick={signOut}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>

      <div className="mt-5">
        <label htmlFor="admin-race" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Race
        </label>
        <select
          id="admin-race"
          value={selectedRace?.id ?? ''}
          onChange={(e) => setSelectedRaceId(e.target.value)}
          className="mt-1 w-full max-w-md rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
        >
          {races.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} — {formatDate(r.date)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-sm font-medium text-error-700">
          {error}
        </p>
      )}

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Category</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Race date</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Start</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Distance</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Time + laps</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Elevation</th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {details.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                    No categories added for this race yet.
                  </td>
                </tr>
              ) : (
                details.map((detail) => (
                  <tr key={detail.id} className="transition-colors hover:bg-primary-50/40">
                    <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                      {categoryLabels[detail.category]}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">{formatDate(detail.race_date)}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{detail.start_time.slice(0, 5)}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-700">
                      {editingId === detail.id ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editDraft.distance_km}
                          disabled={busy}
                          onChange={(e) => setEditDraft((d) => ({ ...d, distance_km: e.target.value }))}
                          className="w-20 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          aria-label={`Distance for ${categoryLabels[detail.category]}`}
                        />
                      ) : (
                        formatDistance(detail.distance_km)
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-700">
                      {editingId === detail.id && isCriterium ? (
                        <span className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={editDraft.time_minutes}
                            disabled={busy}
                            onChange={(e) => setEditDraft((d) => ({ ...d, time_minutes: e.target.value }))}
                            className="w-16 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label={`Time in minutes for ${categoryLabels[detail.category]}`}
                          />
                          <span className="text-slate-400">+</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={editDraft.laps}
                            disabled={busy}
                            onChange={(e) => setEditDraft((d) => ({ ...d, laps: e.target.value }))}
                            className="w-14 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label={`Laps for ${categoryLabels[detail.category]}`}
                          />
                        </span>
                      ) : (
                        formatTimeLaps(detail.time_minutes, detail.laps)
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-700">
                      {editingId === detail.id ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editDraft.elevation_m}
                          disabled={busy}
                          onChange={(e) => setEditDraft((d) => ({ ...d, elevation_m: e.target.value }))}
                          className="w-24 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          aria-label={`Elevation for ${categoryLabels[detail.category]}`}
                        />
                      ) : (
                        detail.elevation_m != null ? `${detail.elevation_m.toLocaleString()} m` : '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-sm whitespace-nowrap">
                      {editingId === detail.id ? (
                        <span className="inline-flex justify-end gap-2">
                          <button
                            onClick={() => saveEdit(detail)}
                            disabled={busy}
                            className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            disabled={busy}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <span className="inline-flex justify-end gap-2">
                          <button
                            onClick={() => startEdit(detail)}
                            disabled={busy}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteDetail(detail)}
                            disabled={busy}
                            className="flex items-center gap-1 rounded-lg border border-error-200 px-3 py-1.5 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRace && availableCategories.length > 0 && (
        <form onSubmit={addDetail} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <Plus className="h-4 w-4 text-primary-600" />
            Add a category to this race
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="add-category" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Category
              </label>
              <select
                id="add-category"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value as RaceCategory }))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabels[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="add-date" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Race date
              </label>
              <input
                id="add-date"
                type="date"
                required
                value={draft.race_date}
                onChange={(e) => setDraft((d) => ({ ...d, race_date: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label htmlFor="add-time" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Start time
              </label>
              <input
                id="add-time"
                type="time"
                required
                value={draft.start_time}
                onChange={(e) => setDraft((d) => ({ ...d, start_time: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label htmlFor="add-distance" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Distance (km)
              </label>
              <input
                id="add-distance"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 28.8"
                value={draft.distance_km}
                onChange={(e) => setDraft((d) => ({ ...d, distance_km: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            {isCriterium && (
              <>
                <div>
                  <label htmlFor="add-time" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Time (min)
                  </label>
                  <input
                    id="add-time"
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g. 60"
                    value={draft.time_minutes}
                    onChange={(e) => setDraft((d) => ({ ...d, time_minutes: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                  />
                </div>
                <div>
                  <label htmlFor="add-laps" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Laps
                  </label>
                  <input
                    id="add-laps"
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g. 1"
                    value={draft.laps}
                    onChange={(e) => setDraft((d) => ({ ...d, laps: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="add-elevation" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Elevation (m)
              </label>
              <input
                id="add-elevation"
                type="text"
                inputMode="decimal"
                placeholder="optional"
                value={draft.elevation_m}
                onChange={(e) => setDraft((d) => ({ ...d, elevation_m: e.target.value }))}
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
            Add category
          </button>
        </form>
      )}
    </div>
  );
}
