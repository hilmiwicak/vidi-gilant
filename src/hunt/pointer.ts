import { distanceMeters, type LatLng } from './geo';
import type { LocationSnapshot } from './location';

/** What the Pointer shows, derived from the tracker snapshot and the current Stop. */
export type PointerView =
  | { kind: 'updating' }
  | { kind: 'distance'; distanceM: number; weak: boolean }
  | { kind: 'weak' }
  | { kind: 'unavailable' };

/**
 * The distance uses the tracker's last usable reading and the Stop's current
 * coordinates. A weak reading never supplies a distance of its own; it only
 * marks an existing good distance, or leaves the Pointer on hold.
 */
export function pointerView(snapshot: LocationSnapshot, stop: LatLng): PointerView {
  const { reading, status } = snapshot;

  if (reading && (status === 'ready' || status === 'weak')) {
    return { kind: 'distance', distanceM: distanceMeters(reading, stop), weak: status === 'weak' };
  }

  if (status === 'weak') return { kind: 'weak' };
  if (status === 'unavailable') return { kind: 'unavailable' };
  return { kind: 'updating' };
}
