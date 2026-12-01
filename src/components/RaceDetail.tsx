import { useEffect, useState } from 'react';
import {
  X,
  Calendar,
  MapPin,
  Mountain,
  Ruler,
  ExternalLink,
  BedDouble,
  Phone,
  KeyRound,
  StickyNote,
  FileText,
  Map as MapIcon,
  Home,
  ChevronRight,
  Table2,
  Clock3,
} from 'lucide-react';
import { supabase, type RaceCategory, type RaceCategoryDetail, type RaceWithDetails } from '@/lib/supabase';
import { getDisciplineIcon, getDisciplineColor } from '@/lib/discipline';
import { documentCategoryMeta } from '@/lib/documents';
import { formatDateRange, formatDate, daysUntil, isPast } from '@/lib/date';
import { formatDistance } from '@/lib/format';

type Props = {
  race: RaceWithDetails;
  onClose: () => void;
  onChanged: () => void;
};

type Tab = 'overview' | 'race-details' | 'course' | 'accommodation' | 'documents';

const categoryLabels: Record<RaceCategory, string> = {
  men_elite: "Men's Elite",
  women_elite: "Women's Elite",
  men_u19: "Men's U19",
  women_u19: "Women's U19",
  men_u23: "Men's U23",
  women_u23: "Women's U23"
};

export default function RaceDetail({ race, onClose, onChanged }: Props) {
  const [tab, setTab] = useState<Tab>('overview');
  const Icon = getDisciplineIcon(race.discipline);
  const disciplineColor = getDisciplineColor(race.discipline);
  const past = isPast(race.date, race.end_date);
  const days = daysUntil(race.date);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const tabs: { id: Tab; label: string; icon: typeof MapIcon; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'race-details', label: 'Race Details', icon: Table2, badge: race.race_details.length },
    { id: 'course', label: 'Course Map', icon: MapIcon },
    { id: 'accommodation', label: 'Accommodation', icon: Home, badge: race.accommodations.length },
    { id: 'documents', label: 'Documents', icon: FileText, badge: race.documents.length },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative flex max-h-[92vh] w-full max-w-3xl animate-slide-up flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="relative shrink-0 bg-gradient-to-br from-slate-900 to-primary-950 p-6 text-white sm:p-7">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ring-white/20 ${disciplineColor}`}>
              <Icon className="h-3.5 w-3.5" />
              {race.discipline}
            </span>
            {past ? (
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                Completed
              </span>
            ) : days === 0 ? (
              <span className="flex items-center gap-1.5 rounded-full bg-success-500/20 px-2.5 py-1 text-xs font-semibold text-success-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success-400" />
                Race day
              </span>
            ) : days > 0 ? (
              <span className="rounded-full bg-accent-500/20 px-2.5 py-1 text-xs font-semibold text-accent-200">
                In {days} {days === 1 ? 'day' : 'days'}
              </span>
            ) : (
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                {Math.abs(days)}d ago
              </span>
            )}
          </div>

          <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            {race.name}
          </h2>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-300">
            <span className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-accent-300" />
              {formatDateRange(race.date, race.end_date)}
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-accent-300" />
              {race.location}
            </span>
            {race.distance_km != null && (
              <span className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-accent-300" />
                {formatDistance(race.distance_km)}
              </span>
            )}
            {race.elevation_m != null && (
              <span className="flex items-center gap-2">
                <Mountain className="h-4 w-4 text-accent-300" />
                {race.elevation_m.toLocaleString()} m
              </span>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 px-3 pt-2 scrollbar-thin sm:px-5">
          {tabs.map((t) => {
            const TabIcon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${
                  active
                    ? 'border-primary-600 text-primary-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <TabIcon className="h-4 w-4" />
                {t.label}
                {t.badge != null && t.badge > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 scrollbar-thin">
          {tab === 'overview' && <OverviewTab race={race} />}
          {tab === 'race-details' && <RaceDetailsTab race={race} onChanged={onChanged} />}
          {tab === 'course' && <CourseTab race={race} />}
          {tab === 'accommodation' && <AccommodationTab race={race} />}
          {tab === 'documents' && <DocumentsTab race={race} />}
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ race }: { race: RaceWithDetails }) {
  return (
    <div className="animate-fade-in space-y-5">
      {race.description && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">About this race</h4>
          <p className="mt-2 leading-relaxed text-slate-600">{race.description}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatBox label="Date" value={formatDateRange(race.date, race.end_date)} />
        <StatBox label="Location" value={race.location} />
        <StatBox label="Distance" value={race.distance_km != null ? formatDistance(race.distance_km) : '—'} />
        <StatBox label="Elevation" value={race.elevation_m != null ? `${race.elevation_m.toLocaleString()} m` : '—'} />
      </div>

      <div className="flex flex-wrap gap-3">
        {race.course_map_url && (
          <a
            href={race.course_map_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
          >
            <MapIcon className="h-4 w-4" />
            Open Course Map
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        {race.documents.length > 0 && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600">
            <FileText className="h-4 w-4" />
            {race.documents.length} {race.documents.length === 1 ? 'document' : 'documents'} available
          </div>
        )}
      </div>
    </div>
  );
}

function RaceDetailsTab({ race, onChanged }: { race: RaceWithDetails; onChanged: () => void }) {
  const [editing, setEditing] = useState<RaceCategory | null>(null);
  const [draft, setDraft] = useState({ distance_km: '', elevation_m: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const startEdit = (detail: RaceCategoryDetail) => {
    setEditing(detail.category);
    setDraft({
      distance_km: String(detail.distance_km),
      elevation_m: detail.elevation_m != null ? String(detail.elevation_m) : '',
    });
    setSaveError(null);
  };

  const saveEdit = async (detail: RaceCategoryDetail) => {
    const distance = draft.distance_km.trim();
    const elevation = draft.elevation_m.trim();
    if (!distance || Number.isNaN(Number(distance)) || Number(distance) <= 0) {
      setSaveError('Enter a distance greater than 0 km.');
      return;
    }
    if (elevation && (Number.isNaN(Number(elevation)) || Number(elevation) <= 0)) {
      setSaveError('Elevation must be a number greater than 0, or left empty.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const { error } = await supabase
      .from('race_details')
      .update({
        distance_km: Number(distance),
        elevation_m: elevation ? Number(elevation) : null,
      })
      .eq('id', detail.id);
    setSaving(false);
    if (error) {
      setSaveError('Could not save. Please try again.');
      return;
    }
    setEditing(null);
    onChanged();
  };
  if (race.race_details.length === 0) {
    return (
      <EmptyState
        icon={<Table2 className="h-8 w-8" />}
        title="No race details yet"
        message="Start times and distances for each category haven't been added yet."
      />
    );
  }

  const details = [...race.race_details].sort((a, b) => {
    const order: RaceCategory[] = ['men_elite', 'women_elite', 'men_u23', 'women_u23', 'men_u19', 'women_u19'];
    return order.indexOf(a.category) - order.indexOf(b.category);
  });

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <h4 className="font-display text-lg font-bold text-slate-900">Category schedule</h4>
        <p className="mt-1 text-sm text-slate-500">
          Start times and distances for every CDF race category.
        </p>
      </div>

      {saveError && (
        <p className="mb-3 rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-sm font-medium text-error-700">
          {saveError}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Category</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Race date</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Start time</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Distance</th>
                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-400">Elevation</th>
                <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {details.map((detail) => (
                <tr key={detail.id} className="transition-colors hover:bg-primary-50/40">
                  <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                    {categoryLabels[detail.category]}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">{formatDate(detail.race_date)}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-4 w-4 text-primary-500" />
                      {formatRaceTime(detail.start_time)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                    {editing === detail.category ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        value={draft.distance_km}
                        disabled={saving}
                        onChange={(e) => setDraft((d) => ({ ...d, distance_km: e.target.value }))}
                        className="w-20 rounded-lg border border-primary-300 px-2 py-1 text-sm font-semibold text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                        aria-label={`Distance for ${categoryLabels[detail.category]}`}
                      />
                    ) : (
                      formatDistance(detail.distance_km)
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                    {editing === detail.category ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        value={draft.elevation_m}
                        disabled={saving}
                        onChange={(e) => setDraft((d) => ({ ...d, elevation_m: e.target.value }))}
                        className="w-24 rounded-lg border border-primary-300 px-2 py-1 text-sm font-semibold text-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                        aria-label={`Elevation for ${categoryLabels[detail.category]}`}
                      />
                    ) : (
                      detail.elevation_m != null ? `${detail.elevation_m.toLocaleString()} m` : '—'
                    )}
                  </td>
                  <td className="px-4 py-4 text-right text-sm whitespace-nowrap">
                    {editing === detail.category ? (
                      <span className="flex justify-end gap-2">
                        <button
                          onClick={() => saveEdit(detail)}
                          disabled={saving}
                          className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
                        >
                          {saving ? 'Saving…' : 'Save'}
                        </button>
                        <button
                          onClick={() => setEditing(null)}
                          disabled={saving}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        onClick={() => startEdit(detail)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function formatRaceTime(time: string): string {
  const [hourValue, minute] = time.split(':');
  const hour = Number(hourValue);
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function CourseTab({ race }: { race: RaceWithDetails }) {
  if (!race.course_map_embed && !race.course_map_url) {
    return (
      <EmptyState
        icon={<MapIcon className="h-8 w-8" />}
        title="No course map available"
        message="A course map hasn't been added for this race yet."
      />
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      {race.course_map_embed && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
          <iframe
            title={`Course map for ${race.name}`}
            src={race.course_map_embed}
            className="h-[360px] w-full sm:h-[440px]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}
      {race.course_map_url && (
        <a
          href={race.course_map_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
        >
          <MapIcon className="h-4 w-4" />
          Open full map
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      {(race.distance_km != null || race.elevation_m != null) && (
        <div className="grid grid-cols-2 gap-3">
          {race.distance_km != null && (
            <StatBox label="Total distance" value={formatDistance(race.distance_km)} />
          )}
          {race.elevation_m != null && (
            <StatBox label="Elevation gain" value={`${race.elevation_m.toLocaleString()} m`} />
          )}
        </div>
      )}
    </div>
  );
}

function AccommodationTab({ race }: { race: RaceWithDetails }) {
  if (race.accommodations.length === 0) {
    return (
      <EmptyState
        icon={<Home className="h-8 w-8" />}
        title="No accommodation listed"
        message="Lodging details for this race haven't been added yet."
      />
    );
  }

  return (
    <div className="animate-fade-in space-y-3">
      {race.accommodations.map((acc) => (
        <div
          key={acc.id}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <BedDouble className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="font-display text-base font-bold text-slate-900">{acc.name}</h4>
              {acc.address && (
                <p className="mt-0.5 flex items-start gap-1.5 text-sm text-slate-500">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {acc.address}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {acc.check_in && (
              <InfoRow icon={<Calendar className="h-4 w-4" />} label="Check-in" value={formatDate(acc.check_in)} />
            )}
            {acc.check_out && (
              <InfoRow icon={<Calendar className="h-4 w-4" />} label="Check-out" value={formatDate(acc.check_out)} />
            )}
            {acc.phone && (
              <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={acc.phone} />
            )}
            {acc.booking_ref && (
              <InfoRow icon={<KeyRound className="h-4 w-4" />} label="Booking ref" value={acc.booking_ref} />
            )}
          </div>

          {acc.notes && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <p className="leading-relaxed">{acc.notes}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2">
      <span className="text-slate-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-700">{value}</p>
      </div>
    </div>
  );
}

function DocumentsTab({ race }: { race: RaceWithDetails }) {
  if (race.documents.length === 0) {
    return (
      <EmptyState
        icon={<FileText className="h-8 w-8" />}
        title="No documents yet"
        message="Documents for this race will appear here once they're added."
      />
    );
  }

  const sorted = [...race.documents].sort((a, b) => a.category.localeCompare(b.category));

  return (
    <div className="animate-fade-in space-y-2">
      {sorted.map((doc) => {
        const meta = documentCategoryMeta[doc.category] ?? documentCategoryMeta.general;
        const DocIcon = meta.icon;
        return (
          <a
            key={doc.id}
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-all hover:border-primary-300 hover:shadow-sm sm:p-4"
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}>
              <DocIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-800 group-hover:text-primary-700">
                {doc.title}
              </p>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {meta.label}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-500" />
          </a>
        );
      })}
    </div>
  );
}

function EmptyState({ icon, title, message }: { icon: React.ReactNode; title: string; message: string }) {
  return (
    <div className="animate-fade-in flex flex-col items-center justify-center py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-300">
        {icon}
      </span>
      <h4 className="mt-4 font-display text-lg font-bold text-slate-700">{title}</h4>
      <p className="mt-1 max-w-xs text-sm text-slate-400">{message}</p>
    </div>
  );
}
