import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Loader2, Search, AlertTriangle, Bike } from 'lucide-react';
import { supabase, type RaceWithDetails, type StaffMember, type TeamMember } from '@/lib/supabase';
import { formatDateRange, daysUntil, isPast } from '@/lib/date';
import Header, { type ActiveTab } from '@/components/Header';
import Hero from '@/components/Hero';
import RaceCard from '@/components/RaceCard';
import RaceDetail from '@/components/RaceDetail';
import StaffList from '@/components/StaffList';
import TeamDocuments from '@/components/TeamDocuments';
import TeamList from '@/components/TeamList';
import SignInScreen from '@/components/SignInScreen';
import UserManager from '@/components/UserManager';
import RaceDetailsAdmin from '@/components/RaceDetailsAdmin';

const HERO_IMAGE = '/CDF_Racing_Team_2026.png';

type Filter = 'all' | 'upcoming' | 'past';
type Sort = 'date-asc' | 'date-desc';

export default function App() {
  const [session, setSession] = useState<{ userId: string; email: string | null } | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [races, setRaces] = useState<RaceWithDetails[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('races');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<RaceWithDetails | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('date-asc');
  const [query, setQuery] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const refreshTeamMembers = useCallback(async () => {
    const { data, error: teamError } = await supabase
      .from('team_members')
      .select('*, team_member_licences(*)')
      .order('surname', { ascending: true });
    if (teamError) throw teamError;
    return (data ?? []) as unknown as TeamMember[];
  }, []);

  const refreshStaffMembers = useCallback(async () => {
    const { data, error: staffError } = await supabase
      .from('staff_members')
      .select('*, staff_member_licences(*)')
      .order('name', { ascending: true });
    if (staffError) throw staffError;
    return (data ?? []) as StaffMember[];
  }, []);

  const refreshRaces = useCallback(async () => {
    const { data, error } = await supabase
      .from('races')
      .select('*, accommodations(*), documents(*), race_details(*), race_flights(*), race_availability(*)')
      .order('date', { ascending: true });
    if (error) throw error;
    setRaces((data ?? []) as unknown as RaceWithDetails[]);
  }, []);

  const loadAll = useCallback(async () => {
    const [, teamData, staffData] = await Promise.all([
      refreshRaces(),
      refreshTeamMembers(),
      refreshStaffMembers(),
    ]);
    setTeamMembers(teamData);
    setStaffMembers(staffData);
  }, [refreshRaces, refreshTeamMembers, refreshStaffMembers]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        setSession({ userId: user.id, email: user.email ?? null });
      }
      setSessionReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, authSession) => {
      const user = authSession?.user;
      setSession(user ? { userId: user.id, email: user.email ?? null } : null);
      setSessionReady(true);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setRaces([]);
      setTeamMembers([]);
      setStaffMembers([]);
      setIsAdmin(false);
      return;
    }
    let cancelled = false;

    // Admin status is checked independently of data loading so a data error
    // can never hide admin features.
    supabase.rpc('claim_admin').then(({ data: ok }) => {
      if (!cancelled) setIsAdmin(Boolean(ok));
    });

    (async () => {
      try {
        await loadAll();
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not load data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, loadAll]);

  // Team/staff components dispatch these events after their own edits; the
  // listeners reload the shared data so every tab stays in sync.
  useEffect(() => {
    if (!session) return;
    const onTeamChanged = () => {
      refreshTeamMembers()
        .then((data) => setTeamMembers(data))
        .catch(() => {});
    };
    const onStaffChanged = () => {
      refreshStaffMembers()
        .then((data) => setStaffMembers(data))
        .catch(() => {});
    };
    window.addEventListener('team-members-changed', onTeamChanged);
    window.addEventListener('staff-members-changed', onStaffChanged);
    return () => {
      window.removeEventListener('team-members-changed', onTeamChanged);
      window.removeEventListener('staff-members-changed', onStaffChanged);
    };
  }, [session, refreshTeamMembers, refreshStaffMembers]);

  const visibleRaces = useMemo(() => {
    let list = races;
    if (filter === 'upcoming') list = list.filter((r) => !isPast(r.date, r.end_date));
    else if (filter === 'past') list = list.filter((r) => isPast(r.date, r.end_date));

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.discipline.toLowerCase().includes(q)
      );
    }

    list = [...list].sort((a, b) => {
      const cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sort === 'date-asc' ? cmp : -cmp;
    });

    return list;
  }, [races, filter, sort, query]);

  const upcomingCount = useMemo(
    () => races.filter((r) => !isPast(r.date, r.end_date)).length,
    [races]
  );

  const nextRace = useMemo(() => {
    return races
      .filter((r) => !isPast(r.date, r.end_date))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
  }, [races]);

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setActiveTab('races');
    setLoading(true);
  };

  if (!sessionReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <SignInScreen
        onSuccess={() => {
          setLoading(true);
          setError(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        totalRaces={races.length}
        totalTeamMembers={teamMembers.length}
        totalStaff={staffMembers.length}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogoClick={() => {
          setActiveTab('races');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isAdmin={isAdmin}
        userEmail={session.email}
        onSignOut={signOut}
      />

      {isAdmin && (
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
            <button
              onClick={() => setActiveTab('admin')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'admin'
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              Manage races
            </button>
            <button
              onClick={() => setActiveTab('team')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'team'
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              Team List
            </button>
            <button
              onClick={() => setActiveTab('staff')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'staff'
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              Staff
            </button>
          </div>
        </div>
      )}

      {activeTab === 'races' && (
        <Hero
          imageUrl={HERO_IMAGE}
          upcomingCount={upcomingCount}
          nextRaceName={nextRace?.name ?? null}
          nextRaceDate={nextRace ? formatDateRange(nextRace.date, nextRace.end_date) : null}
          nextRaceLocation={nextRace?.location ?? null}
        />
      )}

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {isAdmin && activeTab === 'users' ? (
          <UserManager currentUserId={session.userId} />
        ) : isAdmin && activeTab === 'admin' ? (
          <RaceDetailsAdmin
            races={races}
            onSignOut={signOut}
            onChanged={async () => {
              await loadAll();
            }}
          />
        ) : activeTab === 'team' ? (
          <TeamList members={teamMembers} loading={loading} isAdmin={isAdmin} userEmail={session.email} />
        ) : activeTab === 'staff' ? (
          <StaffList members={staffMembers} loading={loading} isAdmin={isAdmin} userEmail={session.email} />
        ) : activeTab === 'documents' ? (
          <TeamDocuments isAdmin={isAdmin} userEmail={session.email} />
        ) : (
          <>
            {/* Toolbar */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Race Calendar
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {visibleRaces.length} {visibleRaces.length === 1 ? 'race' : 'races'}
              {filter === 'upcoming' && ' upcoming'}
              {filter === 'past' && ' completed'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search races, locations…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder-slate-400 transition-colors focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100 sm:w-64"
              />
            </div>

            {/* Filter pills */}
            <div className="flex rounded-xl border border-slate-200 bg-white p-1">
              {(['all', 'upcoming', 'past'] as Filter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize transition-colors ${
                    filter === f
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {f === 'all' ? 'All' : f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
            <p className="mt-3 text-sm font-medium">Loading the season…</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-error-200 bg-error-50 py-16 text-center">
            <AlertTriangle className="h-8 w-8 text-error-500" />
            <p className="mt-3 font-semibold text-error-700">Couldn't load races</p>
            <p className="mt-1 text-sm text-error-600">{error}</p>
          </div>
        ) : visibleRaces.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
              <CalendarDays className="h-8 w-8" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-700">No races found</h3>
            <p className="mt-1 text-sm text-slate-400">
              {query ? 'Try a different search.' : 'No races match this filter.'}
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRaces.map((race, i) => (
              <RaceCard
                key={race.id}
                race={race}
                index={i}
                onClick={() => setSelected(race)}
              />
            ))}
          </div>
        )}

        {/* Featured next race banner */}
        {nextRace && !loading && (
          <NextRaceBanner race={nextRace} onClick={() => setSelected(nextRace)} />
        )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Bike className="h-4 w-4 text-primary-500" />
            <span className="font-semibold text-slate-500">CDF Race Hub</span>
          </div>
          <p>Cycling Development Foundation — Opportunity Participation Equity.</p>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('users')}
              className="text-xs text-slate-300 transition-colors hover:text-slate-500"
            >
              Manage users
            </button>
          )}
        </div>
      </footer>

      {selected && (
        <RaceDetail
          race={selected}
          members={teamMembers}
          isAdmin={isAdmin}
          userEmail={session.email}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function NextRaceBanner({ race, onClick }: { race: RaceWithDetails; onClick: () => void }) {
  const days = daysUntil(race.date);
  if (days < 0 || days > 60) return null;

  return (
    <button
      onClick={onClick}
      className="group mt-10 flex w-full flex-col items-start gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-primary-700 to-primary-900 p-6 text-left text-white shadow-lg shadow-primary-200/50 transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-center sm:justify-between sm:p-7"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
          <span className="font-display text-2xl font-extrabold leading-none">{days}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider">days</span>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-200">
            Next race
          </p>
          <h3 className="font-display text-xl font-bold leading-tight">{race.name}</h3>
          <p className="mt-0.5 text-sm text-primary-100">
            {formatDateRange(race.date, race.end_date)} · {race.location}
          </p>
        </div>
      </div>
      <span className="text-sm font-semibold text-white transition-transform group-hover:translate-x-1">
        Get details →
      </span>
    </button>
  );
}
