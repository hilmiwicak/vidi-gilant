/** The short name shown at Arrival: the part before the first comma. */
export function shortStopName(name: string): string {
  return name.split(',')[0].trim();
}

const NEAR_DISTANCE_M = 50;
const ROUNDING_STEP_M = 50;
const KILOMETRE_M = 1000;

/**
 * A distance as the Pointer should present it. `near` is a display state for
 * actual distances below 50 m, separate from Arrival and any Stop radius.
 */
export type FormattedDistance = { kind: 'near' } | { kind: 'distance'; text: string };

/**
 * Rounds only for display. The caller's unrounded distance is left untouched
 * for Arrival checks. Metres are used up to 1,000 m; kilometres above that.
 */
export function formatDistance(distanceM: number): FormattedDistance {
  if (distanceM < NEAR_DISTANCE_M) return { kind: 'near' };

  const roundedM = Math.round(distanceM / ROUNDING_STEP_M) * ROUNDING_STEP_M;
  if (distanceM <= KILOMETRE_M) return { kind: 'distance', text: `${roundedM} m` };

  return { kind: 'distance', text: `${kilometreText(roundedM)} km` };
}

/** Exact for the 50 m steps above, with no locale-dependent separators. */
function kilometreText(roundedM: number): string {
  const hundredths = roundedM / 10;
  const whole = Math.floor(hundredths / 100);
  const fraction = hundredths % 100;
  if (fraction === 0) return `${whole}`;

  const fractionText = fraction % 10 === 0 ? `${fraction / 10}` : `${fraction}`.padStart(2, '0');
  return `${whole}.${fractionText}`;
}
