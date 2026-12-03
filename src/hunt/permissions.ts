import { LOCATION_OPTIONS, LOCATION_TIMEOUT_MS } from './location';

export type PermissionKind = 'location' | 'compass';

export type PermissionResult =
  | { state: 'granted' }
  | { state: 'denied' }
  | { state: 'unresolved'; reason: 'timeout' | 'no-events' | 'error' }
  | { state: 'unsupported' };

export type PermissionOutcome = Record<PermissionKind, PermissionResult>;

export type PermissionMessage = {
  title: string;
  body: string;
  /** Extra Settings guidance, shown after a retry that is still denied. */
  settings: string | null;
};

/** A little longer than the browser's own location timeout, so it cannot spin. */
const LOCATION_GATE_TIMEOUT_MS = LOCATION_TIMEOUT_MS + 1_000;
const COMPASS_REQUEST_TIMEOUT_MS = 15_000;
const COMPASS_PROBE_TIMEOUT_MS = 3_000;

type OrientationWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<unknown>;
};

const PERMISSION_DENIED = 1;
const POSITION_TIMEOUT = 3;

const SETTINGS_GUIDANCE =
  'Kalo iPhone nggak munculin prompt lagi, buka Settings, izinkan Location dan Motion & Orientation, trus balik ke sini dan tap ‘Try again’ yaa.';

function locationFailure(error: GeolocationPositionError): PermissionResult {
  if (error.code === PERMISSION_DENIED) return { state: 'denied' };
  if (error.code === POSITION_TIMEOUT) return { state: 'unresolved', reason: 'timeout' };
  return { state: 'unresolved', reason: 'error' };
}

/**
 * A one-shot location request used only to learn whether access is granted.
 * A timeout or an unavailable position is unresolved, never a denial.
 */
export function requestLocationAccess(): Promise<PermissionResult> {
  if (typeof navigator === 'undefined' || typeof navigator.geolocation?.getCurrentPosition !== 'function') {
    return Promise.resolve({ state: 'unsupported' });
  }

  return new Promise((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (result: PermissionResult) => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      resolve(result);
    };

    timer = setTimeout(() => finish({ state: 'unresolved', reason: 'timeout' }), LOCATION_GATE_TIMEOUT_MS);

    try {
      navigator.geolocation.getCurrentPosition(
        () => finish({ state: 'granted' }),
        (error) => finish(locationFailure(error)),
        LOCATION_OPTIONS,
      );
    } catch {
      finish({ state: 'unresolved', reason: 'error' });
    }
  });
}

/**
 * Where a browser exposes orientation events without a request API, an actual
 * event is the only access evidence available. No event in the probe window is
 * unresolved, not denied.
 */
function probeCompassEvents(): Promise<PermissionResult> {
  return new Promise((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const onOrientation = (event: Event) => {
      const orientation = event as CompassEventForProbe;
      if (
        (typeof orientation.webkitCompassHeading === 'number' && Number.isFinite(orientation.webkitCompassHeading)) ||
        (typeof orientation.alpha === 'number' && Number.isFinite(orientation.alpha))
      ) {
        finish({ state: 'granted' });
      }
    };

    const detach = () => {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('deviceorientationabsolute', onOrientation);
    };

    const finish = (result: PermissionResult) => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      detach();
      resolve(result);
    };

    timer = setTimeout(() => finish({ state: 'unresolved', reason: 'no-events' }), COMPASS_PROBE_TIMEOUT_MS);
    window.addEventListener('deviceorientation', onOrientation);
    window.addEventListener('deviceorientationabsolute', onOrientation);
  });
}

type CompassEventForProbe = Event & { webkitCompassHeading?: number | null; alpha?: number | null };

/**
 * On iOS this runs inside the Start or Try again tap, because the system prompt
 * needs a user gesture. A denial resolves as `denied`; a rejected or missing
 * request API is unresolved/unsupported, never a denial.
 */
export function requestCompassAccess(): Promise<PermissionResult> {
  if (typeof DeviceOrientationEvent === 'undefined') return Promise.resolve({ state: 'unsupported' });

  const request = (DeviceOrientationEvent as OrientationWithPermission).requestPermission;
  if (typeof request !== 'function') return probeCompassEvents();

  return new Promise((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (result: PermissionResult) => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      resolve(result);
    };

    timer = setTimeout(() => finish({ state: 'unresolved', reason: 'timeout' }), COMPASS_REQUEST_TIMEOUT_MS);

    try {
      Promise.resolve(request.call(DeviceOrientationEvent)).then(
        (answer) => {
          if (answer === 'granted') finish({ state: 'granted' });
          else if (answer === 'denied') finish({ state: 'denied' });
          else finish({ state: 'unresolved', reason: 'error' });
        },
        () => finish({ state: 'unresolved', reason: 'error' }),
      );
    } catch {
      finish({ state: 'unresolved', reason: 'error' });
    }
  });
}

/**
 * Request only the permissions named. Both requests start in the same call, so
 * the compass prompt is never delayed behind the location result.
 */
export async function requestPermissions(names: readonly PermissionKind[]): Promise<Partial<PermissionOutcome>> {
  const results = await Promise.all(
    names.map(async (name) => {
      const result = name === 'compass' ? await requestCompassAccess() : await requestLocationAccess();
      return [name, result] as const;
    }),
  );

  return Object.fromEntries(results) as Partial<PermissionOutcome>;
}

/** The Welcome's Start button requests both permissions in one tap. */
export function requestPointerPermissions(): Promise<Partial<PermissionOutcome>> {
  return requestPermissions(['compass', 'location']);
}

export function isFullyGranted(outcome: Partial<PermissionOutcome>): boolean {
  return outcome.location?.state === 'granted' && outcome.compass?.state === 'granted';
}

export function missingPermissions(outcome: Partial<PermissionOutcome>): PermissionKind[] {
  // Compass first: its prompt must start in the same tap as the location prompt.
  return (['compass', 'location'] as const).filter((name) => outcome[name]?.state !== 'granted');
}

const permissionNames: readonly PermissionKind[] = ['location', 'compass'];

function describeBody(
  outcome: Partial<PermissionOutcome>,
  context: 'start' | 'continue',
): Omit<PermissionMessage, 'settings'> {
  const denied = permissionNames.filter((name) => outcome[name]?.state === 'denied');
  const unsupported = permissionNames.filter((name) => outcome[name]?.state === 'unsupported');
  const unresolved = permissionNames.filter((name) => outcome[name]?.state === 'unresolved');
  const locationUnresolved = outcome.location?.state === 'unresolved' ? outcome.location.reason : null;

  if (denied.length === 2) {
    return {
      title: 'Permission nya di allow dulu yaa',
      body:
        context === 'start'
          ? 'Permission location sama akses kompas diperlukan buat mulai app-nya. Approve dua-duanya, baru tap ‘Try again’ yaa.'
          : 'Permission location sama akses kompas diperlukan buat lanjut. Approve dua-duanya, baru tap ‘Try again’ yaa.',
    };
  }

  if (denied.length === 1 && denied[0] === 'location') {
    return {
      title: 'Location-nya approve dulu yaa',
      body: 'Permission location sama akses kompas diperlukan buat mulai app-nya. Location belum di-allow, jadi distance-nya belum bisa dihitung. Approve Location-nya, baru tap ‘Try again’ yaa.',
    };
  }

  if (denied.length === 1 && denied[0] === 'compass') {
    return {
      title: 'Akses Kompasnya approve dulu yaa',
      body: 'Permission location sama akses kompas diperlukan buat mulai app-nya. Akses kompas belum di-allow, jadi panahnya belum bisa menunjuk ke Stop. Approve Izinkan Motion & Orientation, baru tap ‘Try again’ yaa.',
    };
  }

  if (unsupported.length > 0) {
    const which =
      unsupported.includes('location') && unsupported.includes('compass') ? 'location dan kompas' : unsupported[0];
    return {
      title: 'Browser ini belum bisa',
      body: `Browser ini belum bisa memberi ${which}. Coba buka Hunt ini di Safari.`,
    };
  }

  if (unresolved.includes('location') && unresolved.includes('compass')) {
    return {
      title: context === 'start' ? 'Belum bisa mulai' : 'Belum bisa lanjut',
      body: 'Location dan kompas belum mengirim data. Permission-nya mungkin sudah oke, tapi sensornya belum jalan. Coba lagi.',
    };
  }

  if (unresolved.includes('location')) {
    return {
      title: context === 'start' ? 'Belum bisa mulai' : 'Belum bisa lanjut',
      body:
        locationUnresolved === 'timeout'
          ? 'Location-nya belum masuk. Permission mungkin sudah oke, tapi GPS belum mengirim posisi. Coba lagi sebentar lagi.'
          : 'Location-nya belum masuk. Permission mungkin sudah oke, tapi GPS belum bisa dipakai sekarang. Coba lagi.',
    };
  }

  return {
    title: context === 'start' ? 'Belum bisa mulai' : 'Belum bisa lanjut',
    body: 'Kompas belum mengirim data. Permission mungkin sudah oke, tapi sensornya belum jalan. Coba lagi.',
  };
}

/**
 * One short alert for whichever access is still missing. A retry that is still
 * denied adds the Settings route, because iOS may have remembered the denial
 * and will not show another system prompt.
 */
export function describePermissionOutcome(
  outcome: Partial<PermissionOutcome>,
  options: { retried?: boolean; context?: 'start' | 'continue' } = {},
): PermissionMessage {
  const body = describeBody(outcome, options.context ?? 'start');
  const settings =
    options.retried && permissionNames.some((name) => outcome[name]?.state === 'denied') ? SETTINGS_GUIDANCE : null;
  return { ...body, settings };
}

export type KnownPermission = 'granted' | 'denied' | 'prompt' | 'unknown';

async function queryPermission(name: string): Promise<KnownPermission> {
  if (typeof navigator === 'undefined' || typeof navigator.permissions?.query !== 'function') return 'unknown';

  try {
    const status = await navigator.permissions.query({ name: name as PermissionName });
    if (status.state === 'granted' || status.state === 'denied') return status.state;
    return 'prompt';
  } catch {
    return 'unknown';
  }
}

async function queryCompassPermission(): Promise<KnownPermission> {
  const states = await Promise.all(['accelerometer', 'gyroscope', 'magnetometer'].map(queryPermission));
  if (states.includes('denied')) return 'denied';
  if (states.includes('granted')) return 'granted';
  if (states.includes('prompt')) return 'prompt';
  return 'unknown';
}

/**
 * Best-effort permission state for a restored Puzzle. Only `denied` is treated
 * as proof; `unknown`/`prompt` must not block the Hunt.
 */
export async function checkKnownPermissions(): Promise<Record<PermissionKind, KnownPermission>> {
  const [location, compass] = await Promise.all([queryPermission('geolocation'), queryCompassPermission()]);
  return { location, compass };
}
