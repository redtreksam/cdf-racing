export function formatDistance(km: number | null): string {
  if (km == null) return '—';
  return `${Number(km).toFixed(1).replace(/\.0$/, '')} km`;
}

export function formatTimeLaps(minutes: number | null, laps: number | null): string {
  if (minutes == null) return '—';
  const minutesText = Number(minutes).toFixed(1).replace(/\.0$/, '');
  const lapsText = laps != null ? ` + ${Number(laps).toFixed(1).replace(/\.0$/, '')}` : '';
  return `${minutesText} min${lapsText} lap`;
}
