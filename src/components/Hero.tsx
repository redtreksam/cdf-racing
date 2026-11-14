import { Calendar, MapPin } from 'lucide-react';

type Props = {
  imageUrl: string;
  upcomingCount: number;
  nextRaceName: string | null;
  nextRaceDate: string | null;
  nextRaceLocation: string | null;
};

export default function Hero({
  imageUrl,
  upcomingCount,
  nextRaceName,
  nextRaceDate,
  nextRaceLocation,
}: Props) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={imageUrl}
          alt="Cyclists racing"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/30" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-20 sm:px-6 sm:pb-20 sm:pt-28">
        <div className="max-w-2xl animate-slide-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white ring-1 ring-white/25 backdrop-blur-sm">
            2027 Season
          </span>

          <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            CDF Racing Calendar
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
            Dates, course maps, where we're staying, and every document you need —
            lined up for every event on the schedule.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <StatChip
              icon={<Calendar className="h-4 w-4" />}
              label={`${upcomingCount} upcoming`}
            />
            {nextRaceName && (
              <div className="flex flex-col gap-2 rounded-2xl bg-white/10 px-5 py-4 text-white ring-1 ring-white/20 backdrop-blur-md sm:flex-row sm:items-center sm:gap-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Next up
                  </p>
                  <p className="font-display text-lg font-bold leading-tight">
                    {nextRaceName}
                  </p>
                </div>
                {nextRaceDate && (
                  <div className="hidden h-10 w-px bg-white/20 sm:block" />
                )}
                {nextRaceDate && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      Date
                    </p>
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <Calendar className="h-3.5 w-3.5 text-accent-300" />
                      {nextRaceDate}
                    </p>
                  </div>
                )}
                {nextRaceLocation && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      Location
                    </p>
                    <p className="flex items-center gap-1.5 text-sm font-medium">
                      <MapPin className="h-3.5 w-3.5 text-accent-300" />
                      {nextRaceLocation}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-md">
      <span className="text-accent-300">{icon}</span>
      {label}
    </div>
  );
}
