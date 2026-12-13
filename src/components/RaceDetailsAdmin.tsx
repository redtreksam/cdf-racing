import { useMemo, useState } from 'react';
import { Loader2, LogOut, Plus, Trash2 } from 'lucide-react';
import {
  supabase,
  type Accommodation,
  type RaceCategory,
  type RaceCategoryDetail,
  type RaceFlight,
  type RaceWithDetails,
} from '@/lib/supabase';
import { formatDate } from '@/lib/date';
import { formatDistance, formatTimeLaps } from '@/lib/format';
import RaceManager from '@/components/RaceManager';
import AirportSelect from '@/components/AirportSelect';

const CATEGORY_ORDER: RaceCategory[] = [
  'men_elite',
  'women_elite',
  'men_u23',
  'women_u23',
  'women_elite_u23',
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
  women_elite_u23: "Women's Elite & U23",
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
  stage_number: string;
};

const emptyDraft: Draft = {
  category: 'men_elite',
  race_date: '',
  start_time: '',
  distance_km: '',
  elevation_m: '',
  time_minutes: '',
  laps: '',
  stage_number: '1',
};

type FlightDraft = {
  flight_date: string;
  flight_number: string;
  departure_time: string;
  departure_airport: string;
  arrival_time: string;
  arrival_airport: string;
};

const emptyFlightDraft: FlightDraft = {
  flight_date: '',
  flight_number: '',
  departure_time: '',
  departure_airport: '',
  arrival_time: '',
  arrival_airport: '',
};

type AccommodationDraft = {
  name: string;
  address: string;
  check_in: string;
  check_out: string;
  phone: string;
  booking_ref: string;
  notes: string;
};

const emptyAccommodationDraft: AccommodationDraft = {
  name: '',
  address: '',
  check_in: '',
  check_out: '',
  phone: '',
  booking_ref: '',
  notes: '',
};

export default function RaceDetailsAdmin({ races, onSignOut, onChanged }: Props) {
  const [selectedRaceId, setSelectedRaceId] = useState<string>(races[0]?.id ?? '');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    category: 'men_elite' as RaceCategory,
    race_date: '',
    start_time: '',
    distance_km: '',
    elevation_m: '',
    time_minutes: '',
    laps: '',
    stage_number: '1',
  });
  const [flightDraft, setFlightDraft] = useState<FlightDraft>(emptyFlightDraft);
  const [editingFlightId, setEditingFlightId] = useState<string | null>(null);
  const [flightEditDraft, setFlightEditDraft] = useState<FlightDraft>(emptyFlightDraft);
  const [accDraft, setAccDraft] = useState<AccommodationDraft>(emptyAccommodationDraft);
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accEditDraft, setAccEditDraft] = useState<AccommodationDraft>(emptyAccommodationDraft);

  const selectedRace = useMemo(
    () => races.find((r) => r.id === selectedRaceId) ?? races[0] ?? null,
    [races, selectedRaceId]
  );

  const isCriterium = selectedRace?.discipline === 'Criterium';
  const isStageRace = selectedRace?.discipline === 'Stage Race';

  const details = useMemo(() => {
    if (!selectedRace) return [];
    return [...selectedRace.race_details].sort((a, b) => {
      if (isStageRace) {
        const stageA = a.stage_number ?? 1;
        const stageB = b.stage_number ?? 1;
        if (stageA !== stageB) return stageA - stageB;
      }
      const cat = CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category);
      if (cat !== 0) return cat;
      return a.race_date.localeCompare(b.race_date);
    });
  }, [selectedRace, isStageRace]);

  const flights = useMemo(() => {
    if (!selectedRace) return [];
    return [...selectedRace.race_flights].sort(
      (a, b) =>
        `${a.flight_date}T${a.departure_time}`.localeCompare(`${b.flight_date}T${b.departure_time}`)
    );
  }, [selectedRace]);

  const accommodations = useMemo(() => {
    if (!selectedRace) return [];
    return [...selectedRace.accommodations].sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedRace]);

  const availableCategories = CATEGORY_ORDER;

  const stageNumbers = useMemo(() => {
    if (!selectedRace) return [];
    return [...new Set(selectedRace.race_details.map((d) => d.stage_number ?? 1))].sort((a, b) => a - b);
  }, [selectedRace]);
  const maxStage = stageNumbers.length > 0 ? stageNumbers[stageNumbers.length - 1] : 0;
  // Add-form offers existing stages plus one new stage; edit moves rows between existing stages.
  const addStageOptions = Array.from({ length: Math.max(maxStage + 1, 1) }, (_, i) => i + 1);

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
    if (!draft.race_date) {
      setError('Pick a race date.');
      return;
    }
    if (isStageRace && (!draft.stage_number || Number(draft.stage_number) < 1)) {
      setError('Pick a stage for this row.');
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
      start_time: draft.start_time ? `${draft.start_time}:00` : null,
      distance_km: distance ? Number(distance) : null,
      elevation_m: elevation ? Number(elevation) : null,
      time_minutes: timeMinutes ? Number(timeMinutes) : null,
      laps: laps ? Number(laps) : null,
      stage_number: isStageRace ? Number(draft.stage_number) : null,
    });
    setBusy(false);
    if (insertError) {
      console.error('race_details insert failed', insertError);
      setError('Could not add that schedule row. Please check the values and try again.');
      return;
    }
    // Keep category and date so consecutive rows for the same race (often the
    // same day) can be added without re-picking them each time.
    setDraft((d) => ({ ...d, start_time: '', distance_km: '', elevation_m: '', time_minutes: '', laps: '' }));
    onChanged();
  };

  const startEdit = (detail: RaceCategoryDetail) => {
    setEditingId(detail.id);
    setEditDraft({
      category: detail.category,
      race_date: detail.race_date,
      start_time: detail.start_time ? detail.start_time.slice(0, 5) : '',
      distance_km: detail.distance_km != null ? String(detail.distance_km) : '',
      elevation_m: detail.elevation_m != null ? String(detail.elevation_m) : '',
      time_minutes: detail.time_minutes != null ? String(detail.time_minutes) : '',
      laps: detail.laps != null ? String(detail.laps) : '',
      stage_number: String(detail.stage_number ?? 1),
    });
    setError(null);
  };

  const saveEdit = async (detail: RaceCategoryDetail) => {
    const distance = editDraft.distance_km.trim();
    const elevation = editDraft.elevation_m.trim();
    const timeMinutes = editDraft.time_minutes.trim();
    const laps = editDraft.laps.trim();
    if (!editDraft.race_date) {
      setError('Pick a race date.');
      return;
    }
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
        category: editDraft.category,
        race_date: editDraft.race_date,
        start_time: editDraft.start_time ? `${editDraft.start_time}:00` : null,
        distance_km: distance ? Number(distance) : null,
        elevation_m: elevation ? Number(elevation) : null,
        time_minutes: timeMinutes ? Number(timeMinutes) : null,
        laps: laps ? Number(laps) : null,
        stage_number: isStageRace ? Number(editDraft.stage_number) : null,
      })
      .eq('id', detail.id);
    setBusy(false);
    if (updateError) {
      console.error('race_details update failed', updateError);
      setError('Could not save that schedule row. Please check the values and try again.');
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
      console.error('race_details delete failed', deleteError);
      setError('Could not remove that schedule row. Please try again.');
      return;
    }
    onChanged();
  };

  const validateFlight = (f: FlightDraft): string | null => {
    if (!f.flight_date) return 'Pick a flight date.';
    if (!f.flight_number.trim()) return 'Enter a flight number.';
    if (!f.departure_time) return 'Pick a departure time.';
    if (!f.departure_airport.trim()) return 'Enter a departure airport.';
    if (!f.arrival_time) return 'Pick an arrival time.';
    if (!f.arrival_airport.trim()) return 'Enter an arrival airport.';
    return null;
  };

  const addFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRace) return;
    const validationError = validateFlight(flightDraft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: insertError } = await supabase.from('race_flights').insert({
      race_id: selectedRace.id,
      flight_date: flightDraft.flight_date,
      flight_number: flightDraft.flight_number.trim(),
      departure_time: `${flightDraft.departure_time}:00`,
      departure_airport: flightDraft.departure_airport.trim(),
      arrival_time: `${flightDraft.arrival_time}:00`,
      arrival_airport: flightDraft.arrival_airport.trim(),
    });
    setBusy(false);
    if (insertError) {
      console.error('race_flights insert failed', insertError);
      setError('Could not add that flight. Please check the values and try again.');
      return;
    }
    setFlightDraft(emptyFlightDraft);
    onChanged();
  };

  const startFlightEdit = (flight: RaceFlight) => {
    setEditingFlightId(flight.id);
    setFlightEditDraft({
      flight_date: flight.flight_date,
      flight_number: flight.flight_number,
      departure_time: flight.departure_time.slice(0, 5),
      departure_airport: flight.departure_airport,
      arrival_time: flight.arrival_time.slice(0, 5),
      arrival_airport: flight.arrival_airport,
    });
    setError(null);
  };

  const saveFlightEdit = async (flight: RaceFlight) => {
    const validationError = validateFlight(flightEditDraft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase
      .from('race_flights')
      .update({
        flight_date: flightEditDraft.flight_date,
        flight_number: flightEditDraft.flight_number.trim(),
        departure_time: `${flightEditDraft.departure_time}:00`,
        departure_airport: flightEditDraft.departure_airport.trim(),
        arrival_time: `${flightEditDraft.arrival_time}:00`,
        arrival_airport: flightEditDraft.arrival_airport.trim(),
      })
      .eq('id', flight.id);
    setBusy(false);
    if (updateError) {
      console.error('race_flights update failed', updateError);
      setError('Could not save that flight. Please check the values and try again.');
      return;
    }
    setEditingFlightId(null);
    onChanged();
  };

  const deleteFlight = async (flight: RaceFlight) => {
    setBusy(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from('race_flights')
      .delete()
      .eq('id', flight.id);
    setBusy(false);
    if (deleteError) {
      console.error('race_flights delete failed', deleteError);
      setError('Could not remove that flight. Please try again.');
      return;
    }
    onChanged();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    onSignOut();
  };

  const validateAccommodation = (a: AccommodationDraft): string | null => {
    if (!a.name.trim()) return 'Enter a name for the accommodation.';
    if (a.check_in && a.check_out && a.check_out < a.check_in) {
      return 'Check-out cannot be before check-in.';
    }
    return null;
  };

  const toAccommodationPayload = (a: AccommodationDraft, raceId: string) => ({
    race_id: raceId,
    name: a.name.trim(),
    address: a.address.trim() || null,
    check_in: a.check_in || null,
    check_out: a.check_out || null,
    phone: a.phone.trim() || null,
    booking_ref: a.booking_ref.trim() || null,
    notes: a.notes.trim() || null,
  });

  const addAccommodation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRace) return;
    const validationError = validateAccommodation(accDraft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: insertError } = await supabase
      .from('accommodations')
      .insert(toAccommodationPayload(accDraft, selectedRace.id));
    setBusy(false);
    if (insertError) {
      console.error('accommodations insert failed', insertError);
      setError('Could not add that accommodation. Please check the values and try again.');
      return;
    }
    setAccDraft(emptyAccommodationDraft);
    onChanged();
  };

  const startAccommodationEdit = (acc: Accommodation) => {
    setEditingAccId(acc.id);
    setAccEditDraft({
      name: acc.name,
      address: acc.address ?? '',
      check_in: acc.check_in ?? '',
      check_out: acc.check_out ?? '',
      phone: acc.phone ?? '',
      booking_ref: acc.booking_ref ?? '',
      notes: acc.notes ?? '',
    });
    setError(null);
  };

  const saveAccommodationEdit = async (acc: Accommodation) => {
    const validationError = validateAccommodation(accEditDraft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase
      .from('accommodations')
      .update(toAccommodationPayload(accEditDraft, acc.race_id))
      .eq('id', acc.id);
    setBusy(false);
    if (updateError) {
      console.error('accommodations update failed', updateError);
      setError('Could not save that accommodation. Please check the values and try again.');
      return;
    }
    setEditingAccId(null);
    onChanged();
  };

  const deleteAccommodation = async (acc: Accommodation) => {
    if (!window.confirm(`Remove "${acc.name}" from this race?`)) return;
    setBusy(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from('accommodations')
      .delete()
      .eq('id', acc.id);
    setBusy(false);
    if (deleteError) {
      console.error('accommodations delete failed', deleteError);
      setError('Could not remove that accommodation. Please try again.');
      return;
    }
    onChanged();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Admin
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage races and the category schedule for each one. Distances accept decimals (e.g. 28.8).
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

      <div className="mt-6">
        <RaceManager races={races} onChanged={onChanged} />
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          Category schedule
        </h2>
      </div>

      <div className="mt-4">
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
                {isStageRace && (
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Stage</th>
                )}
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
                    {isStageRace && (
                      <td className="px-4 py-3 text-sm font-semibold text-primary-700">
                        {editingId === detail.id ? (
                          <select
                            value={editDraft.stage_number}
                            disabled={busy}
                            onChange={(e) => setEditDraft((d) => ({ ...d, stage_number: e.target.value }))}
                            className="rounded-lg border border-primary-300 px-2 py-1 text-sm font-semibold text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Stage"
                          >
                            {addStageOptions.map((n) => (
                              <option key={n} value={String(n)}>Stage {n}</option>
                            ))}
                          </select>
                        ) : (
                          `Stage ${detail.stage_number ?? 1}`
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                      {editingId === detail.id ? (
                        <select
                          value={editDraft.category}
                          disabled={busy}
                          onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value as RaceCategory }))}
                          className="rounded-lg border border-primary-300 px-2 py-1 text-sm font-semibold text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          aria-label={`Category for ${categoryLabels[detail.category]}`}
                        >
                          {CATEGORY_ORDER.map((c) => (
                            <option key={c} value={c}>
                              {categoryLabels[c]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        categoryLabels[detail.category]
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {editingId === detail.id ? (
                        <input
                          type="date"
                          value={editDraft.race_date}
                          disabled={busy}
                          onChange={(e) => setEditDraft((d) => ({ ...d, race_date: e.target.value }))}
                          className="rounded-lg border border-primary-300 px-2 py-1 text-sm text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          aria-label={`Race date for ${categoryLabels[detail.category]}`}
                        />
                      ) : (
                        formatDate(detail.race_date)
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {editingId === detail.id ? (
                        <input
                          type="time"
                          value={editDraft.start_time}
                          disabled={busy}
                          onChange={(e) => setEditDraft((d) => ({ ...d, start_time: e.target.value }))}
                          className="rounded-lg border border-primary-300 px-2 py-1 text-sm text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                          aria-label={`Start time for ${categoryLabels[detail.category]}`}
                        />
                      ) : (
                        detail.start_time ? detail.start_time.slice(0, 5) : '—'
                      )}
                    </td>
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

      {selectedRace && (
        <form onSubmit={addDetail} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
            <Plus className="h-4 w-4 text-primary-600" />
            {isStageRace ? 'Add a stage row to this race' : 'Add a category to this race'}
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {isStageRace && (
              <div>
                <label htmlFor="add-stage" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Stage
                </label>
                <select
                  id="add-stage"
                  value={draft.stage_number}
                  onChange={(e) => setDraft((d) => ({ ...d, stage_number: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                >
                  {addStageOptions.map((n) => (
                    <option key={n} value={String(n)}>Stage {n}</option>
                  ))}
                </select>
                {Number(draft.stage_number) === maxStage + 1 && maxStage > 0 && (
                  <p className="mt-1 text-[11px] font-medium text-primary-600">Adds a new stage ({maxStage + 1}) to this race.</p>
                )}
              </div>
            )}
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
            {isStageRace ? 'Add stage row' : 'Add category'}
          </button>
        </form>
      )}

      {selectedRace && (
        <section className="mt-10">
          <h3 className="font-display text-lg font-bold text-slate-900">Staff flights</h3>
          <p className="mt-1 text-sm text-slate-500">
            Add or update flights for this race. All fields are required.
          </p>

          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Date</th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Flight</th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Departs</th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">From</th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Arrives</th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">To</th>
                    <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {flights.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                        No flights added for this race yet.
                      </td>
                    </tr>
                  ) : (
                    flights.map((flight) => {
                      const editing = editingFlightId === flight.id;
                      const d = flightEditDraft;
                      return (
                        <tr key={flight.id} className="transition-colors hover:bg-primary-50/40">
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {editing ? (
                              <input type="date" required disabled={busy} value={d.flight_date}
                                onChange={(e) => setFlightEditDraft((f) => ({ ...f, flight_date: e.target.value }))}
                                className="rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
                                aria-label="Flight date" />
                            ) : formatDate(flight.flight_date)}
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                            {editing ? (
                              <input type="text" required disabled={busy} value={d.flight_number} placeholder="QF123"
                                onChange={(e) => setFlightEditDraft((f) => ({ ...f, flight_number: e.target.value }))}
                                className="w-24 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
                                aria-label="Flight number" />
                            ) : flight.flight_number}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {editing ? (
                              <input type="time" required disabled={busy} value={d.departure_time}
                                onChange={(e) => setFlightEditDraft((f) => ({ ...f, departure_time: e.target.value }))}
                                className="rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
                                aria-label="Departure time" />
                            ) : flight.departure_time.slice(0, 5)}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {editing ? (
                              <AirportSelect value={d.departure_airport} disabled={busy}
                                onChange={(value) => setFlightEditDraft((f) => ({ ...f, departure_airport: value }))}
                                className="w-32 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
                                ariaLabel="Departure airport" />
                            ) : flight.departure_airport}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {editing ? (
                              <input type="time" required disabled={busy} value={d.arrival_time}
                                onChange={(e) => setFlightEditDraft((f) => ({ ...f, arrival_time: e.target.value }))}
                                className="rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
                                aria-label="Arrival time" />
                            ) : flight.arrival_time.slice(0, 5)}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600">
                            {editing ? (
                              <AirportSelect value={d.arrival_airport} disabled={busy}
                                onChange={(value) => setFlightEditDraft((f) => ({ ...f, arrival_airport: value }))}
                                className="w-32 rounded-lg border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
                                ariaLabel="Arrival airport" />
                            ) : flight.arrival_airport}
                          </td>
                          <td className="px-4 py-3 text-right text-sm whitespace-nowrap">
                            {editing ? (
                              <span className="inline-flex justify-end gap-2">
                                <button onClick={() => saveFlightEdit(flight)} disabled={busy}
                                  className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50">
                                  Save
                                </button>
                                <button onClick={() => setEditingFlightId(null)} disabled={busy}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50">
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <span className="inline-flex justify-end gap-2">
                                <button onClick={() => startFlightEdit(flight)} disabled={busy}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50">
                                  Edit
                                </button>
                                <button onClick={() => deleteFlight(flight)} disabled={busy}
                                  className="flex items-center gap-1 rounded-lg border border-error-200 px-3 py-1.5 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50">
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={addFlight} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-primary-600" />
              Add a flight
            </h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="flight-date" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Date</label>
                <input id="flight-date" type="date" required value={flightDraft.flight_date}
                  onChange={(e) => setFlightDraft((f) => ({ ...f, flight_date: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="flight-number" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Flight number</label>
                <input id="flight-number" type="text" required placeholder="e.g. QF123" value={flightDraft.flight_number}
                  onChange={(e) => setFlightDraft((f) => ({ ...f, flight_number: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="flight-dep-time" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Departure time</label>
                <input id="flight-dep-time" type="time" required value={flightDraft.departure_time}
                  onChange={(e) => setFlightDraft((f) => ({ ...f, departure_time: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="flight-dep-airport" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Departure airport</label>
                <div className="mt-1">
                  <AirportSelect id="flight-dep-airport" required value={flightDraft.departure_airport}
                    onChange={(value) => setFlightDraft((f) => ({ ...f, departure_airport: value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                    ariaLabel="Departure airport" />
                </div>
              </div>
              <div>
                <label htmlFor="flight-arr-time" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Arrival time</label>
                <input id="flight-arr-time" type="time" required value={flightDraft.arrival_time}
                  onChange={(e) => setFlightDraft((f) => ({ ...f, arrival_time: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="flight-arr-airport" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Arrival airport</label>
                <div className="mt-1">
                  <AirportSelect id="flight-arr-airport" required value={flightDraft.arrival_airport}
                    onChange={(value) => setFlightDraft((f) => ({ ...f, arrival_airport: value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                    ariaLabel="Arrival airport" />
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Add flight
            </button>
          </form>
        </section>
      )}

      {selectedRace && (
        <section className="mt-10">
          <h3 className="font-display text-lg font-bold text-slate-900">Accommodation</h3>
          <p className="mt-1 text-sm text-slate-500">
            Add one or more places the team stays for this race. Only the name is required.
          </p>

          <div className="mt-4 space-y-3">
            {accommodations.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-400">
                No accommodation added for this race yet.
              </p>
            ) : (
              accommodations.map((acc) => {
                const editing = editingAccId === acc.id;
                const a = accEditDraft;
                return (
                  <div key={acc.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    {editing ? (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Name</label>
                          <input type="text" required disabled={busy} value={a.name} placeholder="e.g. Riverside Motel"
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, name: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation name" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Address</label>
                          <input type="text" disabled={busy} value={a.address} placeholder="optional"
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, address: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation address" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Phone</label>
                          <input type="tel" disabled={busy} value={a.phone} placeholder="optional"
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, phone: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation phone" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Check-in</label>
                          <input type="date" disabled={busy} value={a.check_in}
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, check_in: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation check-in" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Check-out</label>
                          <input type="date" disabled={busy} value={a.check_out}
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, check_out: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation check-out" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Booking ref</label>
                          <input type="text" disabled={busy} value={a.booking_ref} placeholder="optional"
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, booking_ref: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation booking reference" />
                        </div>
                        <div className="sm:col-span-2 lg:col-span-3">
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Notes</label>
                          <textarea rows={2} disabled={busy} value={a.notes} placeholder="optional"
                            onChange={(e) => setAccEditDraft((f) => ({ ...f, notes: e.target.value }))}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
                            aria-label="Accommodation notes" />
                        </div>
                        <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                          <button onClick={() => saveAccommodationEdit(acc)} disabled={busy}
                            className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50">
                            Save
                          </button>
                          <button onClick={() => setEditingAccId(null)} disabled={busy}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-slate-900">{acc.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {[
                              acc.address,
                              acc.check_in ? `In ${formatDate(acc.check_in)}` : null,
                              acc.check_out ? `Out ${formatDate(acc.check_out)}` : null,
                              acc.phone,
                              acc.booking_ref ? `Ref ${acc.booking_ref}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'No details added.'}
                          </p>
                        </div>
                        <span className="inline-flex gap-2">
                          <button onClick={() => startAccommodationEdit(acc)} disabled={busy}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50">
                            Edit
                          </button>
                          <button onClick={() => deleteAccommodation(acc)} disabled={busy}
                            className="flex items-center gap-1 rounded-lg border border-error-200 px-3 py-1.5 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50">
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={addAccommodation} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-primary-600" />
              Add accommodation
            </h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="acc-name" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Name</label>
                <input id="acc-name" type="text" required placeholder="e.g. Riverside Motel" value={accDraft.name}
                  onChange={(e) => setAccDraft((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="acc-address" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Address</label>
                <input id="acc-address" type="text" placeholder="optional" value={accDraft.address}
                  onChange={(e) => setAccDraft((f) => ({ ...f, address: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="acc-phone" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Phone</label>
                <input id="acc-phone" type="tel" placeholder="optional" value={accDraft.phone}
                  onChange={(e) => setAccDraft((f) => ({ ...f, phone: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="acc-checkin" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Check-in</label>
                <input id="acc-checkin" type="date" value={accDraft.check_in}
                  onChange={(e) => setAccDraft((f) => ({ ...f, check_in: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="acc-checkout" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Check-out</label>
                <input id="acc-checkout" type="date" value={accDraft.check_out}
                  onChange={(e) => setAccDraft((f) => ({ ...f, check_out: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div>
                <label htmlFor="acc-ref" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Booking ref</label>
                <input id="acc-ref" type="text" placeholder="optional" value={accDraft.booking_ref}
                  onChange={(e) => setAccDraft((f) => ({ ...f, booking_ref: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label htmlFor="acc-notes" className="text-xs font-semibold uppercase tracking-wider text-slate-400">Notes</label>
                <textarea id="acc-notes" rows={2} placeholder="optional" value={accDraft.notes}
                  onChange={(e) => setAccDraft((f) => ({ ...f, notes: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100" />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Add accommodation
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
