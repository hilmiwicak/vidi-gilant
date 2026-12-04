import { useEffect, useRef, useState } from 'react';
import { headingFromOrientation, readScreenAngle } from './heading';

/** Avoid a render for every sensor tick while still following small turns. */
const MIN_HEADING_CHANGE_DEG = 1;

function angularGap(a: number, b: number): number {
  const difference = Math.abs(a - b) % 360;
  return Math.min(difference, 360 - difference);
}

function isUsableHeading(event: DeviceOrientationEvent): number | null {
  return headingFromOrientation(event as DeviceOrientationEvent & { webkitCompassHeading?: number | null });
}

/**
 * North-referenced heading while the Puzzle is mounted and visible. The
 * listener is removed on hide, Stop change and unmount, and no GPS tracker is
 * touched here. The value lives only in this component. The Pointer adds the
 * visible screen angle when calculating its rotation.
 */
export type CompassSnapshot = {
  headingDeg: number | null;
  /** False until the first north-referenced event in this visible visit. */
  ready: boolean;
};

export function useCompassHeading(resetKey: string): CompassSnapshot {
  const [snapshot, setSnapshot] = useState<{ key: string; compass: CompassSnapshot }>({
    key: resetKey,
    compass: { headingDeg: null, ready: false },
  });
  const lastHeading = useRef<number | null>(null);
  const headingSource = useRef<string | null>(null);

  useEffect(() => {
    lastHeading.current = null;
    headingSource.current = null;

    if (typeof window === 'undefined') return undefined;

    let listening = false;

    const onOrientation = (event: Event) => {
      const next = isUsableHeading(event as DeviceOrientationEvent);

      if (next === null) {
        // The source that supplied the last heading now reports none: fall back
        // to No compass. A silent relative event must not wipe an absolute one.
        if (lastHeading.current !== null && headingSource.current === event.type) {
          lastHeading.current = null;
          headingSource.current = null;
          setSnapshot({ key: resetKey, compass: { headingDeg: null, ready: true } });
        }
        return;
      }

      const previous = lastHeading.current;
      if (previous !== null && angularGap(previous, next) < MIN_HEADING_CHANGE_DEG) return;

      lastHeading.current = next;
      headingSource.current = event.type;
      setSnapshot({ key: resetKey, compass: { headingDeg: next, ready: true } });
    };

    const attach = () => {
      if (listening) return;
      listening = true;
      window.addEventListener('deviceorientation', onOrientation);
      window.addEventListener('deviceorientationabsolute', onOrientation);
    };

    const detach = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('deviceorientationabsolute', onOrientation);
      lastHeading.current = null;
      headingSource.current = null;
    };

    const sync = () => {
      if (document.visibilityState === 'visible') {
        attach();
        return;
      }

      const hadHeading = lastHeading.current !== null;
      detach();
      if (hadHeading) setSnapshot({ key: resetKey, compass: { headingDeg: null, ready: false } });
    };

    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      document.removeEventListener('visibilitychange', sync);
      detach();
    };
  }, [resetKey]);

  if (snapshot.key !== resetKey) {
    const compass = { headingDeg: null, ready: false };
    setSnapshot({ key: resetKey, compass });
    return compass;
  }

  return snapshot.compass;
}

/** The viewport's rotation from the device's natural orientation, in degrees. */
export function useScreenAngle(): number {
  const [angle, setAngle] = useState(readScreenAngle);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const sync = () => setAngle(readScreenAngle());
    const orientation = window.screen?.orientation;
    const hasOrientationEvents = typeof orientation?.addEventListener === 'function';

    if (hasOrientationEvents) orientation.addEventListener('change', sync);
    window.addEventListener('orientationchange', sync);
    sync();

    return () => {
      if (hasOrientationEvents) orientation.removeEventListener('change', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  return angle;
}
