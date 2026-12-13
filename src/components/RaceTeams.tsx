import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, HelpCircle, Loader2, UsersRound, XCircle } from 'lucide-react';
import {
  supabase,
  type RaceAvailability,
  type RaceAvailabilityStatus,
  type RaceTeamSelection,
  type RaceTeamSide,
  type TeamMember,
} from '@/lib/supabase';

const RIDER_SLOTS = 8;
const RESERVE_SLOTS = 2;
const INDIVIDUAL_SLOTS = 2;
const SIDES: { side: RaceTeamSide; label: string }[] = [
  { side: 'men', label: "Men's Team" },
  { side: 'individuals', label: 'Individuals' },
  { side: 'women', label: "Women's Team" },
];

type Props = {
  raceId: string;
  members: TeamMember[];
  isAdmin: boolean;
  userEmail: string | null;
  availability: RaceAvailability[];
};

export default function RaceTeams({ raceId, members, isAdmin, userEmail, availability }: Props) {
  const [selections, setSelections] = useState<RaceTeamSelection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingSlot, setSavingSlot] = useState<string | null>(null);
  // Availability lives in the parent's race object; local overrides keep the
  // UI instant after a save and are folded in by effectiveAvailability().
  const [availabilityOverrides, setAvailabilityOverrides] = useState<Record<string, RaceAvailability>>({});

  const normalizedUserEmail = userEmail?.trim().toLowerCase() ?? null;
  const ownMember = normalizedUserEmail
    ? members.find((m) => m.email.trim().toLowerCase() === normalizedUserEmail) ?? null
    : null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    supabase
      .from('race_teams')
      .select('*')
      .eq('race_id', raceId)
      .order('slot_number', { ascending: true })
      .then(({ data, error: fetchError }) => {
        if (cancelled) return;
        if (fetchError) {
          console.error('race_teams read failed', fetchError);
          setError('Could not load the teams for this race. Please try again.');
        }
        setSelections((data ?? []) as RaceTeamSelection[]);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [raceId]);

  // A rider can only hold one spot per race: picking them for a slot clears any
  // other slot they occupy, and emptying a slot just removes that selection.
  const setSlot = async (
    side: RaceTeamSide,
    isReserve: boolean,
    slotNumber: number,
    memberId: string | null
  ) => {
    if (!isAdmin) return;
    const slotKey = `${side}-${isReserve}-${slotNumber}`;
    setSavingSlot(slotKey);
    setError(null);

    const snapshot = selections;
    const previousForRider = memberId
      ? snapshot.filter((s) => s.team_member_id === memberId)
      : [];
    const previousForSlot = snapshot.filter(
      (s) => s.team_side === side && s.is_reserve === isReserve && s.slot_number === slotNumber
    );
    const others = snapshot.filter(
      (s) => !previousForRider.includes(s) && !previousForSlot.includes(s)
    );
    const next: RaceTeamSelection[] = memberId
      ? [
          ...others,
          {
            id: `optimistic-${slotKey}`,
            race_id: raceId,
            team_side: side,
            team_member_id: memberId,
            slot_number: slotNumber,
            is_reserve: isReserve,
            created_at: new Date().toISOString(),
          },
        ]
      : others;
    setSelections(next);

    const deletes = [
      supabase.from('race_teams').delete().eq('race_id', raceId).eq('team_side', side).eq('is_reserve', isReserve).eq('slot_number', slotNumber),
      ...previousForRider
        .filter((s) => !previousForSlot.includes(s))
        .map((s) => supabase.from('race_teams').delete().eq('id', s.id)),
    ];
    for (const del of deletes) {
      const { error: deleteError } = await del;
      if (deleteError) {
        console.error('race_teams delete failed', deleteError);
        setError('Could not save that team change. Please try again.');
        setSelections(snapshot);
        setSavingSlot(null);
        return;
      }
    }
    if (memberId) {
      const { error: insertError } = await supabase.from('race_teams').insert({
        race_id: raceId,
        team_side: side,
        team_member_id: memberId,
        slot_number: slotNumber,
        is_reserve: isReserve,
      });
      if (insertError) {
        console.error('race_teams insert failed', insertError);
        setError('Could not save that team change. Please try again.');
        setSelections(snapshot);
        setSavingSlot(null);
        return;
      }
    }
    const { data, error: refreshError } = await supabase
      .from('race_teams')
      .select('*')
      .eq('race_id', raceId)
      .order('slot_number', { ascending: true });
    if (refreshError) {
      console.error('race_teams read failed', refreshError);
    } else if (data) {
      setSelections(data as RaceTeamSelection[]);
    }
    setSavingSlot(null);
  };

  const setAvailability = async (memberId: string, status: RaceAvailabilityStatus) => {
    setError(null);
    const existing = availability.find((a) => a.team_member_id === memberId);
    const optimistic: RaceAvailability = {
      id: existing?.id ?? `optimistic-${memberId}`,
      race_id: raceId,
      team_member_id: memberId,
      status,
      updated_at: new Date().toISOString(),
    };
    setAvailabilityOverrides((prev) => ({ ...prev, [memberId]: optimistic }));

    const { error: upsertError } = await supabase
      .from('race_availability')
      .upsert(
        { race_id: raceId, team_member_id: memberId, status, updated_at: new Date().toISOString() },
        { onConflict: 'race_id,team_member_id' }
      );
    if (upsertError) {
      console.error('race_availability upsert failed', upsertError);
      setAvailabilityOverrides((prev) => {
        const next = { ...prev };
        delete next[memberId];
        return next;
      });
      setError('Could not save your availability. Please try again.');
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {ownMember && (
        <OwnAvailabilityControl
          member={ownMember}
          status={
            availabilityOverrides[ownMember.id]?.status ??
            availability.find((a) => a.team_member_id === ownMember.id)?.status ??
            null
          }
          onSet={(status) => setAvailability(ownMember.id, status)}
        />
      )}
      {isAdmin && (
        <AvailabilitySummary members={members} availability={availability} />
      )}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        SIDES.map(({ side, label }) => (
          <TeamSide
            key={side}
            side={side}
            label={label}
            members={members}
            isAdmin={isAdmin}
            savingSlot={savingSlot}
            selections={selections.filter((s) => s.team_side === side)}
            onSetSlot={(isReserve, slotNumber, memberId) => setSlot(side, isReserve, slotNumber, memberId)}
          />
        ))
      )}
    </div>
  );
}

function TeamSide({
  side,
  label,
  members,
  isAdmin,
  savingSlot,
  selections,
  onSetSlot,
}: {
  side: RaceTeamSide;
  label: string;
  members: TeamMember[];
  isAdmin: boolean;
  savingSlot: string | null;
  selections: RaceTeamSelection[];
  onSetSlot: (isReserve: boolean, slotNumber: number, memberId: string | null) => void;
}) {
  const riders = useMemo(
    () =>
      [...members].sort((a, b) =>
        `${a.surname} ${a.first_name}`.localeCompare(`${b.surname} ${b.first_name}`)
      ),
    [members]
  );

  const isIndividuals = side === 'individuals';
  const memberById = (id: string) => riders.find((m) => m.id === id) ?? null;
  const riderCount = selections.filter((s) => !s.is_reserve).length;
  const riderSlotCount = isIndividuals ? INDIVIDUAL_SLOTS : RIDER_SLOTS;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <UsersRound className="h-5 w-5" />
        </span>
        <h4 className="font-display text-lg font-bold text-slate-900">{label}</h4>
        <span className="ml-auto text-xs font-semibold text-slate-400">
          {isIndividuals
            ? `${riderCount}/${INDIVIDUAL_SLOTS} individuals`
            : `${riderCount}/${RIDER_SLOTS} riders · ${selections.filter((s) => s.is_reserve).length}/${RESERVE_SLOTS} reserves`}
        </span>
      </div>

      {/* Column order: slots 1-4 down the first column, 5-8 down the second. */}
      <div className={`mt-4 grid gap-2 ${isIndividuals ? '' : 'sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-4'}`}>
        {Array.from({ length: riderSlotCount }, (_, i) => i + 1).map((slotNumber) => {
          const sel = selections.find((s) => !s.is_reserve && s.slot_number === slotNumber) ?? null;
          return (
            <SlotRow
              key={`${side}-rider-${slotNumber}`}
              slotLabel={isIndividuals ? `Individual ${slotNumber}` : `Rider ${slotNumber}`}
              slotKey={`${side}-false-${slotNumber}`}
              busy={savingSlot === `${side}-false-${slotNumber}`}
              options={riders}
              isAdmin={isAdmin}
              member={sel ? memberById(sel.team_member_id) : null}
              onPick={(memberId) => onSetSlot(false, slotNumber, memberId)}
            />
          );
        })}
      </div>

      {!isIndividuals && (
        <>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">Reserves</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {Array.from({ length: RESERVE_SLOTS }, (_, i) => i + 1).map((slotNumber) => {
              const sel = selections.find((s) => s.is_reserve && s.slot_number === slotNumber) ?? null;
              return (
                <SlotRow
                  key={`${side}-reserve-${slotNumber}`}
                  slotLabel={`Reserve ${slotNumber}`}
                  slotKey={`${side}-true-${slotNumber}`}
                  busy={savingSlot === `${side}-true-${slotNumber}`}
                  options={riders}
                  isAdmin={isAdmin}
                  member={sel ? memberById(sel.team_member_id) : null}
                  onPick={(memberId) => onSetSlot(true, slotNumber, memberId)}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function SlotRow({
  slotLabel,
  slotKey,
  busy,
  options,
  isAdmin,
  member,
  onPick,
}: {
  slotLabel: string;
  slotKey: string;
  busy: boolean;
  options: TeamMember[];
  isAdmin: boolean;
  member: TeamMember | null;
  onPick: (memberId: string | null) => void;
}) {
  const [picking, setPicking] = useState(false);

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
      <span className="w-20 shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {slotLabel}
      </span>
      {picking ? (
        <select
          autoFocus
          value={member?.id ?? ''}
          onChange={(e) => {
            onPick(e.target.value || null);
            setPicking(false);
          }}
          onBlur={() => setPicking(false)}
          className="min-w-0 flex-1 rounded-lg border border-primary-300 bg-white px-2 py-1.5 text-sm text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
        >
          <option value="">— Empty —</option>
          {options.map((m) => (
            <option key={m.id} value={m.id}>
              {m.first_name} {m.surname}
            </option>
          ))}
        </select>
      ) : (
        <button
          type="button"
          disabled={!isAdmin || busy}
          onClick={() => setPicking(true)}
          className={`min-w-0 flex-1 truncate text-left text-sm font-medium ${
            member ? 'text-slate-800' : 'text-slate-300'
          } ${isAdmin ? 'hover:text-primary-700' : 'cursor-default'} disabled:opacity-60`}
        >
          {member ? `${member.first_name} ${member.surname}` : isAdmin ? 'Not selected' : '—'}
        </button>
      )}
      {busy && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary-500" />}
    </div>
  );
}

function statusMeta(status: RaceAvailabilityStatus | null) {
  if (status === 'available') {
    return {
      label: 'Available',
      icon: <CheckCircle2 className="h-4 w-4" />,
      dot: 'bg-success-500',
      text: 'text-success-700',
      chip: 'bg-success-50 text-success-700 ring-success-200',
    };
  }
  if (status === 'unavailable') {
    return {
      label: 'Unavailable',
      icon: <XCircle className="h-4 w-4" />,
      dot: 'bg-error-500',
      text: 'text-error-700',
      chip: 'bg-error-50 text-error-700 ring-error-200',
    };
  }
  return {
    label: 'Not responded',
    icon: <HelpCircle className="h-4 w-4" />,
    dot: 'bg-slate-300',
    text: 'text-slate-500',
    chip: 'bg-slate-50 text-slate-500 ring-slate-200',
  };
}

function OwnAvailabilityControl({
  member,
  status,
  onSet,
}: {
  member: TeamMember;
  status: RaceAvailabilityStatus | null;
  onSet: (status: RaceAvailabilityStatus) => void;
}) {
  const meta = statusMeta(status);
  return (
    <div className="rounded-2xl border border-primary-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="font-display text-base font-bold text-slate-900">Your availability</h4>
          <p className="mt-0.5 text-sm text-slate-500">
            Let the selectors know if you can race.
            {status && (
              <span className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.chip}`}>
                {meta.icon}
                {meta.label}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onSet('available')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              status === 'available'
                ? 'bg-success-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-success-300 hover:text-success-700'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            Available
          </button>
          <button
            onClick={() => onSet('unavailable')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              status === 'unavailable'
                ? 'bg-error-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-error-300 hover:text-error-700'
            }`}
          >
            <XCircle className="h-4 w-4" />
            Unavailable
          </button>
        </div>
      </div>
    </div>
  );
}

function AvailabilitySummary({
  members,
  availability,
}: {
  members: TeamMember[];
  availability: RaceAvailability[];
}) {
  const rows = useMemo(
    () =>
      [...members]
        .sort((a, b) => `${a.surname} ${a.first_name}`.localeCompare(`${b.surname} ${b.first_name}`))
        .map((m) => ({
          member: m,
          status: (availability.find((a) => a.team_member_id === m.id)?.status ?? null) as RaceAvailabilityStatus | null,
        })),
    [members, availability]
  );
  const availableCount = rows.filter((r) => r.status === 'available').length;
  const unavailableCount = rows.filter((r) => r.status === 'unavailable').length;
  const pendingCount = rows.length - availableCount - unavailableCount;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-display text-base font-bold text-slate-900">Availability</h4>
        <span className="ml-auto flex flex-wrap gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-success-700 ring-1 ring-inset ring-success-200">
            <span className="h-1.5 w-1.5 rounded-full bg-success-500" />
            {availableCount} available
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-error-50 px-2.5 py-1 text-error-700 ring-1 ring-inset ring-error-200">
            <span className="h-1.5 w-1.5 rounded-full bg-error-500" />
            {unavailableCount} unavailable
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-slate-500 ring-1 ring-inset ring-slate-200">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
            {pendingCount} not responded
          </span>
        </span>
      </div>
      <div className="mt-3 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ member, status }) => {
          const meta = statusMeta(status);
          return (
            <div key={member.id} className="flex items-center gap-2 rounded-lg bg-slate-50/70 px-2.5 py-1.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} title={meta.label} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">
                {member.first_name} {member.surname}
              </span>
              <span className={`shrink-0 text-[11px] font-semibold uppercase tracking-wider ${meta.text}`}>
                {meta.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
