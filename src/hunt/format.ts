/** The short name shown at Arrival: the part before the first comma. */
export function shortStopName(name: string): string {
  return name.split(',')[0].trim();
}

const KILOMETRE_M = 1000;

/**
 * Rounds only for display. The caller's unrounded distance is left untouched
 * for Arrival checks, and the unrounded value chooses the unit.
 */
export function formatDistance(distanceM: number): string {
  if (distanceM < KILOMETRE_M) return `${Math.round(distanceM)} m`;

  const tenths = Math.round(distanceM / 100);
  return `${Math.floor(tenths / 10)}.${tenths % 10} km`;
}
