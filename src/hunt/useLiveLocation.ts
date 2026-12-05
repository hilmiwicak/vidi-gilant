import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createLocationTracker, type LocationSnapshot, type LocationTracker } from './location';

const INITIAL: LocationSnapshot = {
  status: 'updating',
  reading: null,
  latestSample: null,
  permissionDenied: false,
};

function currentGeolocation(): Geolocation | null {
  if (typeof navigator === 'undefined') return null;
  return navigator.geolocation ?? null;
}

/** A new tracker per Stop, so generation tokens cannot cross a Stop change. */
function useLocationTracker(resetKey: string): LocationTracker {
  const [current, setCurrent] = useState(() => ({
    resetKey,
    tracker: createLocationTracker(currentGeolocation()),
  }));

  if (current.resetKey !== resetKey) {
    const next = { resetKey, tracker: createLocationTracker(currentGeolocation()) };
    setCurrent(next);
    return next.tracker;
  }

  return current.tracker;
}

/**
 * Live distance source for the Puzzle. Tracking only runs while the Puzzle is
 * mounted and the page is visible. `resetKey` restarts the whole lifecycle, so
 * a Stop change cannot leak the previous Stop's watches or callbacks.
 */
export function useLiveLocation(resetKey: string): LocationSnapshot & { refresh: () => void } {
  const tracker = useLocationTracker(resetKey);
  const snapshot = useSyncExternalStore(tracker.subscribe, tracker.getSnapshot, () => INITIAL);

  useEffect(() => {
    const syncVisibility = () => {
      if (document.visibilityState === 'visible') tracker.start();
      else tracker.suspend();
    };

    document.addEventListener('visibilitychange', syncVisibility);
    syncVisibility();

    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      tracker.stop();
    };
  }, [tracker]);

  const refresh = useCallback(() => tracker.refresh(), [tracker]);

  return { ...snapshot, refresh };
}
