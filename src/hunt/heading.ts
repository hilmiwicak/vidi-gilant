import { normalizeDegrees } from './geo';

type CompassEvent = DeviceOrientationEvent & { webkitCompassHeading?: number | null };

/**
 * A heading must be referenced to north and to the natural top of the device.
 * iOS supplies `webkitCompassHeading`; an explicitly absolute orientation event
 * can supply `alpha`, which runs counter-clockwise. A plain, relative `alpha`
 * is never used: it only measures motion since the page loaded.
 */
export function headingFromOrientation(event: CompassEvent): number | null {
  if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
    return normalizeDegrees(event.webkitCompassHeading);
  }

  if (event.absolute && typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
    return normalizeDegrees(360 - event.alpha);
  }

  return null;
}

/**
 * The screen angle increases counter-clockwise from the natural orientation,
 * matching both `screen.orientation.angle` and the deprecated
 * `window.orientation`. The top of the visible screen therefore points at
 * `heading + screenAngle`.
 */
export function readScreenAngle(): number {
  if (typeof window === 'undefined') return 0;

  const angle = window.screen?.orientation?.angle;
  if (typeof angle === 'number' && Number.isFinite(angle)) return normalizeDegrees(angle);

  const legacy = (window as Window & { orientation?: number }).orientation;
  return typeof legacy === 'number' && Number.isFinite(legacy) ? normalizeDegrees(legacy) : 0;
}

/**
 * Degrees clockwise to rotate a north-up arrow inside the visible viewport.
 * `bearing` is the direction to the Stop; `heading` is where the top of the
 * phone points; `screenAngle` accounts for portrait/landscape.
 */
export function arrowRotationDeg(bearingDeg: number, headingDeg: number, screenAngleDeg: number): number {
  return normalizeDegrees(bearingDeg - headingDeg - screenAngleDeg);
}
