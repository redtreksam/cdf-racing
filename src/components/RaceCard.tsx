import { Calendar, MapPin, Mountain, Ruler, ArrowRight, BedDouble, FileText } from 'lucide-react';
import type { RaceWithDetails } from '@/lib/supabase';
import { getDisciplineIcon, getDisciplineColor } from '@/lib/discipline';
import { formatDateRange, daysUntil, isPast } from '@/lib/date';
import { formatDistance } from '@/lib/format';

type Props = {
  race: RaceWithDetails;
  onClick: () => void;
  index: number;
};

export default function RaceCard({ race, onClick, index }: Props) {
  const Icon = getDisciplineIcon(race.discipline);
  const disciplineColor = getDisciplineColor(race.discipline);
  const past = isPast(race.date, race.end_date);
  const days = daysUntil(race.date);
  const hasAccommodation = race.accommodations.length > 0;
  const docCount = race.documents.length;

  return (
    <button
      onClick={onClick}
      style={{ animationDelay: `${Math.min(index * 60, 400)}ms` }}
      className="group animate-slide-up flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary-300 hover:shadow-lg hover:shadow-primary-100/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${disciplineColor}`}
        >
          <Icon className="h-3.5 w-3.5" />
          {race.discipline}
        </span>

        {past ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
            Completed
          </span>
        ) : days === 0 ? (
          <span className="flex items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success-500" />
            Today
          </span>
        ) : days > 0 ? (
          <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
            In {days} {days === 1 ? 'day' : 'days'}
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
            {Math.abs(days)}d ago
          </span>
        )}
      </div>

      <h3 className="mt-3 font-display text-lg font-bold leading-snug text-slate-900 group-hover:text-primary-700">
        {race.name}
      </h3>

      <div className="mt-2 space-y-1.5 text-sm text-slate-500">
        <p className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-400" />
          {formatDateRange(race.date, race.end_date)}
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-400" />
          {race.location}
        </p>
      </div>

      {race.description && (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {race.description}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
        {race.distance_km != null && (
          <span className="flex items-center gap-1.5">
            <Ruler className="h-3.5 w-3.5 text-slate-400" />
            {formatDistance(race.distance_km)}
          </span>
        )}
        {race.elevation_m != null && (
          <span className="flex items-center gap-1.5">
            <Mountain className="h-3.5 w-3.5 text-slate-400" />
            {race.elevation_m.toLocaleString()} m
          </span>
        )}
        {hasAccommodation && (
          <span className="flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5 text-slate-400" />
            {race.accommodations.length} {race.accommodations.length === 1 ? 'stay' : 'stays'}
          </span>
        )}
        {docCount > 0 && (
          <span className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            {docCount} {docCount === 1 ? 'doc' : 'docs'}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center gap-1 text-sm font-semibold text-primary-600 transition-colors group-hover:text-primary-700">
        View details
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </div>
    </button>
  );
}
