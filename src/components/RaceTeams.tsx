import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, UsersRound } from 'lucide-react';
import { supabase, type RaceTeamSelection, type RaceTeamSide, type TeamMember } from '@/lib/supabase';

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
};

export default function RaceTeams({ raceId, members, isAdmin }: Props) {
  const [selections, setSelections] = useState<RaceTeamSelection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingSlot, setSavingSlot] = useState<string | null>(null);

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

  return (
    <div className="animate-fade-in space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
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
