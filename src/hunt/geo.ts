export type LatLng = { lat: number; lng: number };

/** Mean Earth radius. The same sphere for every calculation, so results are stable. */
const EARTH_RADIUS_M = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Wrap any angle into the 0–359.999… range, so 360° and -90° stay valid. */
export function normalizeDegrees(degrees: number): number {
  const wrapped = degrees % 360;
  if (wrapped < 0) return wrapped + 360;
  return wrapped === 0 ? 0 : wrapped;
}

/**
 * Great-circle distance across the Earth's surface, in metres, using the
 * Haversine formula. Returns the unrounded value: display rounding and the
 * Arrival rule both consume it, but neither changes it.
 */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Initial great-circle bearing from `from` to `to`, in degrees clockwise from
 * north (0 = north, 90 = east). This is the direction of the target, not the
 * direction the phone is travelling.
 */
export function bearingDegrees(from: LatLng, to: LatLng): number {
  const fromLat = toRadians(from.lat);
  const toLat = toRadians(to.lat);
  const deltaLng = toRadians(to.lng - from.lng);
  const y = Math.sin(deltaLng) * Math.cos(toLat);
  const x = Math.cos(fromLat) * Math.sin(toLat) - Math.sin(fromLat) * Math.cos(toLat) * Math.cos(deltaLng);

  return normalizeDegrees(toDegrees(Math.atan2(y, x)));
}
