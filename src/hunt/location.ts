import type { LatLng } from './geo';

/** Readings at or better than this accuracy may update the distance. */
export const USABLE_ACCURACY_M = 100;

/** Bounds every acquisition, so "Updating…" can never spin forever. */
export const LOCATION_TIMEOUT_MS = 15_000;

/**
 * The Welcome's warm-up and the Puzzle's live readings share these options.
 * `maximumAge: 0` stops a cached position being presented as fresh after a
 * return to the app or a Refresh location tap.
 */
export const LOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: LOCATION_TIMEOUT_MS,
  maximumAge: 0,
};

export type LocationReading = LatLng & { accuracyM: number };

export type LocationStatus = 'updating' | 'ready' | 'weak' | 'unavailable';

export type LocationSnapshot = {
  status: LocationStatus;
  /** The last reading with usable accuracy. Never replaced by a weak reading. */
  reading: LocationReading | null;
};

export type LocationTracker = {
  getSnapshot: () => LocationSnapshot;
  subscribe: (listener: (snapshot: LocationSnapshot) => void) => () => void;
  /** Begin watching and acquire one fresh position. Idempotent while running. */
  start: () => void;
  /** Pause tracking but retain the last usable reading for this Stop. */
  suspend: () => void;
  /** End tracking and discard the retained reading. */
  stop: () => void;
  /** Restart acquisition and request a fresh position immediately. */
  refresh: () => void;
};

const INITIAL: LocationSnapshot = { status: 'updating', reading: null };

function toReading(position: GeolocationPosition): LocationReading | null {
  const { latitude, longitude, accuracy } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(accuracy)) return null;

  return { lat: latitude, lng: longitude, accuracyM: accuracy };
}

function supportsLocation(geolocation: Geolocation | null | undefined): geolocation is Geolocation {
  return typeof geolocation?.watchPosition === 'function' && typeof geolocation.getCurrentPosition === 'function';
}

/**
 * Owns the location lifecycle independently of React. Every callback carries
 * the generation it was started in, so a watch, request or refresh that has
 * been superseded cannot change the snapshot.
 */
export function createLocationTracker(geolocation: Geolocation | null | undefined): LocationTracker {
  const listeners = new Set<(snapshot: LocationSnapshot) => void>();
  let snapshot = INITIAL;
  let running = false;
  let generation = 0;
  let latestTimestamp = -Infinity;
  let watchId: number | null = null;
  let request: { token: symbol; timer: ReturnType<typeof setTimeout> } | null = null;
  let pendingFresh = false;

  function emit(next: LocationSnapshot) {
    snapshot = next;
    for (const listener of listeners) listener(snapshot);
  }

  function fail(gen: number) {
    if (gen !== generation || !running) return;
    emit({ status: 'unavailable', reading: null });
  }

  function accept(position: GeolocationPosition, gen: number) {
    if (gen !== generation || !running) return;

    if (position.timestamp < latestTimestamp) return;
    const reading = toReading(position);
    if (!reading) {
      fail(gen);
      return;
    }

    latestTimestamp = position.timestamp;
    if (reading.accuracyM <= USABLE_ACCURACY_M) {
      emit({ status: 'ready', reading });
    } else {
      emit({ status: 'weak', reading: snapshot.reading });
    }
  }

  function clearWatch() {
    if (watchId === null) return;
    try {
      geolocation?.clearWatch(watchId);
    } catch {
      // A watch that is already gone still leaves the tracker usable.
    }
    watchId = null;
  }

  function startWatch(gen: number) {
    if (!supportsLocation(geolocation)) return;

    try {
      watchId = geolocation.watchPosition(
        (position) => accept(position, gen),
        () => fail(gen),
        LOCATION_OPTIONS,
      );
    } catch {
      watchId = null;
      fail(gen);
    }
  }

  function requestFresh(gen: number) {
    if (request) {
      pendingFresh = true;
      return;
    }
    if (!supportsLocation(geolocation)) {
      fail(gen);
      return;
    }

    const token = Symbol('location-request');
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (apply: () => void) => {
      if (request?.token !== token) return;
      if (timer !== undefined) clearTimeout(timer);
      request = null;
      apply();
      if (pendingFresh && running) {
        pendingFresh = false;
        requestFresh(generation);
      }
    };

    const onFailure = () =>
      finish(() => {
        // If the watch already delivered a fix, its status takes precedence.
        if (snapshot.status === 'updating') fail(gen);
      });

    timer = setTimeout(onFailure, LOCATION_TIMEOUT_MS);
    request = { token, timer };

    try {
      geolocation.getCurrentPosition((position) => finish(() => accept(position, gen)), onFailure, LOCATION_OPTIONS);
    } catch {
      onFailure();
    }
  }

  function abandonRequest() {
    if (request) clearTimeout(request.timer);
    request = null;
    pendingFresh = false;
  }

  return {
    getSnapshot: () => snapshot,

    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    start: () => {
      if (running) return;
      running = true;
      generation += 1;
      latestTimestamp = -Infinity;
      emit({ status: 'updating', reading: snapshot.reading });

      if (!supportsLocation(geolocation)) {
        emit({ status: 'unavailable', reading: null });
        return;
      }

      startWatch(generation);
      requestFresh(generation);
    },

    suspend: () => {
      if (!running) return;
      running = false;
      generation += 1;
      clearWatch();
      abandonRequest();
      emit({ status: 'updating', reading: snapshot.reading });
    },

    stop: () => {
      running = false;
      generation += 1;
      clearWatch();
      abandonRequest();
      emit({ status: 'updating', reading: null });
    },

    refresh: () => {
      if (!running) return;
      generation += 1;
      latestTimestamp = -Infinity;
      emit({ status: 'updating', reading: snapshot.reading });

      if (!supportsLocation(geolocation)) {
        emit({ status: 'unavailable', reading: null });
        return;
      }

      clearWatch();
      startWatch(generation);
      requestFresh(generation);
    },
  };
}
