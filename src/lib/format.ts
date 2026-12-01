export function formatDistance(km: number): string {
  return `${Number(km).toFixed(1).replace(/\.0$/, '')} km`;
}
