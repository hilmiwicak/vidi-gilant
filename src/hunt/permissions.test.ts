// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCATION_OPTIONS } from './location';
import {
  checkKnownPermissions,
  describePermissionOutcome,
  requestCompassAccess,
  requestLocationAccess,
  requestPointerPermissions,
  type PermissionOutcome,
} from './permissions';

type GeolocationRequest = {
  success: PositionCallback;
  error: PositionErrorCallback;
  options?: PositionOptions;
};

class FakeGeolocation {
  requests: GeolocationRequest[] = [];

  getCurrentPosition = vi.fn((success: PositionCallback, error: PositionErrorCallback, options?: PositionOptions) => {
    this.requests.push({ success, error, options });
  });

  watchPosition = vi.fn(() => 1);
  clearWatch = vi.fn();
}

class FakeOrientationEvent extends Event {}

let geolocationDescriptor: PropertyDescriptor | undefined;
let permissionsDescriptor: PropertyDescriptor | undefined;
let originalOrientation: PropertyDescriptor | undefined;
let geo: FakeGeolocation;

function installGeolocation(value: FakeGeolocation | undefined) {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
}

function installPermissions(value: unknown) {
  Object.defineProperty(navigator, 'permissions', { configurable: true, value });
}

function installCompassRequest(requestPermission: (() => Promise<unknown>) | undefined) {
  if (requestPermission) {
    Object.defineProperty(FakeOrientationEvent, 'requestPermission', {
      configurable: true,
      value: requestPermission,
    });
  } else {
    Reflect.deleteProperty(FakeOrientationEvent, 'requestPermission');
  }
  vi.stubGlobal('DeviceOrientationEvent', FakeOrientationEvent);
}

function removeCompassSupport() {
  Reflect.deleteProperty(globalThis, 'DeviceOrientationEvent');
}

function positionAt(lat: number, lng: number): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy: 5,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: 1,
  } as unknown as GeolocationPosition;
}

function positionError(code: number): GeolocationPositionError {
  return {
    code,
    message: '',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  } as GeolocationPositionError;
}

function orientationEvent(heading: number | null): Event {
  const event = new Event('deviceorientation');
  Object.defineProperty(event, 'webkitCompassHeading', { value: heading });
  return event;
}

beforeEach(() => {
  geolocationDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
  permissionsDescriptor = Object.getOwnPropertyDescriptor(navigator, 'permissions');
  originalOrientation = Object.getOwnPropertyDescriptor(globalThis, 'DeviceOrientationEvent');

  geo = new FakeGeolocation();
  installGeolocation(geo);
  installPermissions(undefined);
  installCompassRequest(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();

  if (geolocationDescriptor) Object.defineProperty(navigator, 'geolocation', geolocationDescriptor);
  else Reflect.deleteProperty(navigator, 'geolocation');

  if (permissionsDescriptor) Object.defineProperty(navigator, 'permissions', permissionsDescriptor);
  else Reflect.deleteProperty(navigator, 'permissions');

  if (originalOrientation) Object.defineProperty(globalThis, 'DeviceOrientationEvent', originalOrientation);
  else Reflect.deleteProperty(globalThis, 'DeviceOrientationEvent');
});

describe('requestPointerPermissions', () => {
  it('starts the compass request synchronously, without waiting for the location result', async () => {
    const order: string[] = [];
    const requestPermission = vi.fn(() => {
      order.push('compass');
      return Promise.resolve('granted');
    });
    installCompassRequest(requestPermission);

    const original = geo.getCurrentPosition.getMockImplementation();
    geo.getCurrentPosition.mockImplementation((success, error, options) => {
      order.push('location');
      original?.(success, error, options);
    });

    const pending = requestPointerPermissions();

    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition.mock.calls[0][2]).toMatchObject({
      ...LOCATION_OPTIONS,
      maximumAge: 0,
    });
    expect(order).toEqual(['compass', 'location']);

    geo.requests[0].success(positionAt(0, 0));
    const outcome = await pending;

    expect(outcome).toEqual({ location: { state: 'granted' }, compass: { state: 'granted' } });
  });

  it.each([
    ['granted', 'granted', 'granted', 'granted'],
    ['denied', 'granted', 'denied', 'granted'],
    ['granted', 'denied', 'granted', 'denied'],
    ['denied', 'denied', 'denied', 'denied'],
  ])(
    'maps location %s / compass %s to the two independent results',
    async (locationAnswer, compassAnswer, expectedLocation, expectedCompass) => {
      installCompassRequest(() => Promise.resolve(compassAnswer));

      const pending = requestPointerPermissions();
      if (locationAnswer === 'granted') geo.requests[0].success(positionAt(0, 0));
      else geo.requests[0].error(positionError(1));

      const outcome = await pending;

      expect(outcome.location).toEqual({ state: expectedLocation });
      expect(outcome.compass).toEqual({ state: expectedCompass });
    },
  );

  it('keeps a location timeout unresolved rather than calling it a denial', async () => {
    vi.useFakeTimers();
    const pending = requestLocationAccess();

    vi.advanceTimersByTime(20_000);

    await expect(pending).resolves.toEqual({ state: 'unresolved', reason: 'timeout' });
  });

  it('maps a browser timeout error to unresolved, not denied', async () => {
    const pending = requestLocationAccess();

    geo.requests[0].error(positionError(3));

    await expect(pending).resolves.toEqual({ state: 'unresolved', reason: 'timeout' });
  });

  it('reports unsupported APIs as unsupported', async () => {
    removeCompassSupport();
    installGeolocation(undefined);

    await expect(requestPointerPermissions()).resolves.toEqual({
      location: { state: 'unsupported' },
      compass: { state: 'unsupported' },
    });
  });
});

describe('requestCompassAccess without a request API', () => {
  it('treats an actual heading event as access evidence', async () => {
    const pending = requestCompassAccess();

    window.dispatchEvent(orientationEvent(0));

    await expect(pending).resolves.toEqual({ state: 'granted' });
  });

  it('reports no events as unresolved, never as denied', async () => {
    vi.useFakeTimers();
    const pending = requestCompassAccess();

    vi.advanceTimersByTime(5_000);

    await expect(pending).resolves.toEqual({ state: 'unresolved', reason: 'no-events' });
  });

  it('ignores events that carry no usable heading', async () => {
    vi.useFakeTimers();
    const pending = requestCompassAccess();

    window.dispatchEvent(orientationEvent(null));
    vi.advanceTimersByTime(5_000);

    await expect(pending).resolves.toEqual({ state: 'unresolved', reason: 'no-events' });
  });
});

describe('describePermissionOutcome', () => {
  const bothDenied: Partial<PermissionOutcome> = {
    location: { state: 'denied' },
    compass: { state: 'denied' },
  };

  it('shows the approved both-denied copy and one alert worth of guidance', () => {
    const message = describePermissionOutcome(bothDenied);

    expect(message.body).toBe(
      'Permission location sama akses kompas diperlukan buat mulai app-nya. Approve dua-duanya, baru tap ‘Try again’ yaa.',
    );
    expect(message.settings).toBeNull();
  });

  it('names the one permission that still needs access', () => {
    expect(describePermissionOutcome({ location: { state: 'denied' }, compass: { state: 'granted' } }).body).toContain(
      'Location belum di-allow',
    );
    expect(describePermissionOutcome({ location: { state: 'granted' }, compass: { state: 'denied' } }).body).toContain(
      'Akses kompas belum di-allow',
    );
  });

  it('explains a timeout without calling it a denial', () => {
    const message = describePermissionOutcome({
      location: { state: 'unresolved', reason: 'timeout' },
      compass: { state: 'granted' },
    });

    expect(message.body).not.toContain('belum diizinkan');
    expect(message.body).not.toContain('denied');
    expect(message.body).toContain('GPS belum mengirim posisi');
  });

  it('adds the Settings route only after a retry that is still denied', () => {
    expect(describePermissionOutcome(bothDenied, { retried: false }).settings).toBeNull();
    expect(describePermissionOutcome(bothDenied, { retried: true }).settings).toContain('Settings');
    expect(
      describePermissionOutcome(
        { location: { state: 'unresolved', reason: 'timeout' }, compass: { state: 'granted' } },
        { retried: true },
      ).settings,
    ).toBeNull();
  });

  it('uses continue wording on a restored Puzzle', () => {
    expect(describePermissionOutcome(bothDenied, { context: 'continue' }).body).toContain('buat lanjut');
  });
});

describe('checkKnownPermissions', () => {
  it('reads a denied geolocation even when compass names are unsupported', async () => {
    installPermissions({
      query: vi.fn(async ({ name }: { name: string }) => {
        if (name === 'geolocation') return { state: 'denied' };
        throw new TypeError('unsupported permission name');
      }),
    });

    await expect(checkKnownPermissions()).resolves.toEqual({ location: 'denied', compass: 'unknown' });
  });

  it('reports a denied sensor name as a known compass denial', async () => {
    installPermissions({
      query: vi.fn(async ({ name }: { name: string }) => {
        if (name === 'geolocation') return { state: 'granted' };
        if (name === 'accelerometer') return { state: 'denied' };
        return { state: 'granted' };
      }),
    });

    await expect(checkKnownPermissions()).resolves.toEqual({ location: 'granted', compass: 'denied' });
  });

  it('returns unknown when the Permissions API is missing', async () => {
    await expect(checkKnownPermissions()).resolves.toEqual({ location: 'unknown', compass: 'unknown' });
  });
});
