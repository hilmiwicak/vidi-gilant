import { bearingDegrees, distanceMeters, type LatLng } from './geo';
import type { LocationSnapshot } from './location';

/** Below one metre the bearing is noise, so the Pointer shows distance only. */
export const MIN_BEARING_DISTANCE_M = 1;

/** What the Pointer shows, derived from the tracker snapshot and the current Stop. */
export type PointerView =
  | { kind: 'updating'; bearingDeg: number | null }
  | { kind: 'distance'; distanceM: number; weak: boolean; bearingDeg: number | null }
  | { kind: 'weak' }
  | { kind: 'unavailable' };

function bearingFrom(reading: LatLng, stop: LatLng, distanceM: number): number | null {
  return distanceM >= MIN_BEARING_DISTANCE_M ? bearingDegrees(reading, stop) : null;
}

/**
 * The distance uses the tracker's last usable reading and the Stop's current
 * coordinates. A weak reading never supplies a distance of its own; it only
 * marks an existing good distance, or leaves the Pointer on hold. Bearing comes
 * from that same last usable reading, never from GPS direction of travel.
 */
export function pointerView(snapshot: LocationSnapshot, stop: LatLng): PointerView {
  const { reading, status } = snapshot;

  if (status === 'updating') {
    return {
      kind: 'updating',
      bearingDeg: reading ? bearingFrom(reading, stop, distanceMeters(reading, stop)) : null,
    };
  }

  if (reading && (status === 'ready' || status === 'weak')) {
    const distanceM = distanceMeters(reading, stop);
    return {
      kind: 'distance',
      distanceM,
      weak: status === 'weak',
      bearingDeg: bearingFrom(reading, stop, distanceM),
    };
  }

  if (status === 'weak') return { kind: 'weak' };
  if (status === 'unavailable') return { kind: 'unavailable' };
  return { kind: 'updating', bearingDeg: null };
}
