import { formatDistance } from './format';
import { bearingDegrees, distanceMeters, type LatLng } from './geo';
import { arrowRotationDeg } from './heading';
import { USABLE_ACCURACY_M, type LocationSnapshot } from './location';

/** Below one metre the bearing is noise, so the Pointer shows distance only. */
export const MIN_BEARING_DISTANCE_M = 1;

export type PointerCompass = {
  headingDeg: number | null;
  /** False until the first north-referenced event in this visible visit. */
  ready: boolean;
  screenAngleDeg: number;
};

/** What the Pointer shows, derived from the tracker, compass and current Stop. */
export type PointerView =
  | { kind: 'updating'; arrowRotationDeg: number | null }
  | {
      kind: 'distance';
      distanceM: number;
      distanceText: string;
      far: boolean;
      weak: boolean;
      arrowRotationDeg: number | null;
    }
  | { kind: 'weak' }
  | { kind: 'unavailable' };

function bearingFrom(reading: LatLng, stop: LatLng, distanceM: number): number | null {
  return distanceM >= MIN_BEARING_DISTANCE_M ? bearingDegrees(reading, stop) : null;
}

function usableReading(reading: LocationSnapshot['reading']) {
  return reading &&
    reading.accuracyM >= 0 &&
    reading.accuracyM <= USABLE_ACCURACY_M &&
    Number.isFinite(reading.lat) &&
    Number.isFinite(reading.lng)
    ? reading
    : null;
}

function arrowRotation(reading: LatLng, stop: LatLng, compass: PointerCompass, distanceM: number): number | null {
  const headingDeg = compass.ready ? compass.headingDeg : null;
  if (headingDeg === null || typeof headingDeg !== 'number') return null;
  if (!Number.isFinite(headingDeg) || !Number.isFinite(compass.screenAngleDeg)) return null;

  const bearingDeg = bearingFrom(reading, stop, distanceM);
  return bearingDeg === null ? null : arrowRotationDeg(bearingDeg, headingDeg, compass.screenAngleDeg);
}

/**
 * The distance and bearing always come from the tracker's last usable reading,
 * never from GPS direction of travel. Updating hides the old distance; an arrow
 * shown dimmed during acquisition must already exist, so a new heading event
 * cannot create one. Weak status only marks that retained reading, never its
 * distance or direction as newly measured.
 *
 * Priority: updating, unavailable, weak without a good reading, usable distance,
 * then weak status retaining that distance. Presentation never changes Hunt state.
 */
export function pointerView(snapshot: LocationSnapshot, stop: LatLng, compass: PointerCompass): PointerView {
  const { status } = snapshot;
  const reading = usableReading(snapshot.reading);

  if (status === 'updating') {
    const distanceM = reading ? distanceMeters(reading, stop) : 0;
    return {
      kind: 'updating',
      arrowRotationDeg: reading ? arrowRotation(reading, stop, compass, distanceM) : null,
    };
  }

  if (!reading) {
    if (status === 'weak') return { kind: 'weak' };
    return { kind: 'unavailable' };
  }

  const distanceM = distanceMeters(reading, stop);
  return {
    kind: 'distance',
    distanceM,
    distanceText: formatDistance(distanceM),
    far: distanceM > 1000,
    weak: status === 'weak',
    arrowRotationDeg: arrowRotation(reading, stop, compass, distanceM),
  };
}
