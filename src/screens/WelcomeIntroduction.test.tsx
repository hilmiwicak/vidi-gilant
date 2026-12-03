// @vitest-environment jsdom
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WelcomeIntroduction } from './WelcomeIntroduction';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
let orientationDescriptor: PropertyDescriptor | undefined;
let geo: FakeGeolocation;
let compassResolvers: ((answer: unknown) => void)[];
let requestPermission: ReturnType<typeof vi.fn>;
let container: HTMLDivElement | undefined;
let root: Root | undefined;

function installGeolocation(value: FakeGeolocation | undefined) {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
}

function installCompass() {
  Reflect.deleteProperty(FakeOrientationEvent, 'requestPermission');
  Object.defineProperty(FakeOrientationEvent, 'requestPermission', {
    configurable: true,
    value: requestPermission,
  });
  Object.defineProperty(globalThis, 'DeviceOrientationEvent', {
    configurable: true,
    value: FakeOrientationEvent,
  });
}

function mount(element: ReactElement) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(element));
}

function unmount() {
  act(() => root?.unmount());
  root = undefined;
  container?.remove();
  container = undefined;
}

function renderWelcome(onStart = vi.fn()) {
  mount(
    <WelcomeIntroduction
      onStart={() => {
        onStart();
      }}
    />,
  );
  return onStart;
}

function click(label: string) {
  const button = [...(container?.querySelectorAll('button') ?? [])].find((candidate) =>
    candidate.textContent?.includes(label),
  );
  if (!button) throw new Error(`No button labelled "${label}"`);
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  return button;
}

function alertText(): string {
  return container?.querySelector('[role="alertdialog"]')?.textContent ?? '';
}

function alertCount(): number {
  return container?.querySelectorAll('[role="alertdialog"]').length ?? 0;
}

function positionAt(): GeolocationPosition {
  return {
    coords: {
      latitude: 0,
      longitude: 0,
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

async function settleLocation(code?: number) {
  await act(async () => {
    const request = geo.requests[geo.requests.length - 1];
    if (code) request.error(positionError(code));
    else request.success(positionAt());
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function settleCompass(answer: 'granted' | 'denied' | 'unresolved') {
  await act(async () => {
    const resolve = compassResolvers.shift();
    resolve?.(answer);
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  geolocationDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
  orientationDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'DeviceOrientationEvent');

  geo = new FakeGeolocation();
  installGeolocation(geo);
  compassResolvers = [];
  requestPermission = vi.fn(
    () =>
      new Promise((resolve) => {
        compassResolvers.push(resolve);
      }),
  );
  installCompass();
});

afterEach(() => {
  unmount();
  vi.useRealTimers();

  if (geolocationDescriptor) Object.defineProperty(navigator, 'geolocation', geolocationDescriptor);
  else Reflect.deleteProperty(navigator, 'geolocation');

  if (orientationDescriptor) {
    Object.defineProperty(globalThis, 'DeviceOrientationEvent', orientationDescriptor);
  } else {
    Reflect.deleteProperty(globalThis, 'DeviceOrientationEvent');
  }
});

describe('Welcome permission gate', () => {
  it('requests both permissions in the same tap and advances once when both are granted', async () => {
    const onStart = renderWelcome();

    click('Start');

    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();

    await act(async () => {
      geo.requests[0].success(positionAt());
      compassResolvers[0]('granted');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(alertCount()).toBe(0);
  });

  it.each([
    ['location', 1, 'granted', 'Location-nya approve dulu yaa'],
    ['compass', undefined, 'denied', 'Akses Kompasnya approve dulu yaa'],
  ] as const)(
    'stays on Welcome and names the missing %s access',
    async (_name, locationCode, compassAnswer, expected) => {
      const onStart = renderWelcome();

      click('Start');
      await settleLocation(locationCode);
      await settleCompass(compassAnswer);

      expect(onStart).not.toHaveBeenCalled();
      expect(alertCount()).toBe(1);
      expect(alertText()).toContain(expected);
    },
  );

  it('shows one alert for a double denial, then Settings guidance after a failed retry', async () => {
    const onStart = renderWelcome();

    click('Start');
    await settleLocation(1);
    await settleCompass('denied');

    expect(onStart).not.toHaveBeenCalled();
    expect(alertCount()).toBe(1);
    expect(alertText()).toContain(
      'Permission location sama akses kompas diperlukan buat mulai app-nya. Approve dua-duanya, baru tap ‘Try again’ yaa.',
    );
    expect(alertText()).not.toContain('Settings');

    click('Try again');
    await settleLocation(1);
    await settleCompass('denied');

    expect(onStart).not.toHaveBeenCalled();
    expect(alertCount()).toBe(1);
    expect(alertText()).toContain('Settings');
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(requestPermission).toHaveBeenCalledTimes(2);
  });

  it('retries only the permission still missing', async () => {
    const onStart = renderWelcome();

    requestPermission.mockImplementationOnce(() => Promise.resolve('granted'));

    click('Start');
    await settleLocation(1);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(alertText()).toContain('Location-nya approve dulu yaa');

    click('Try again');
    await settleLocation();

    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(alertCount()).toBe(0);
  });

  it('does not send a second request or navigate twice on repeated taps', async () => {
    const onStart = renderWelcome();

    const startButton = click('Start');
    expect(startButton).toHaveProperty('disabled', true);

    // A rapid second tap can arrive before the disabled state paints.
    startButton.removeAttribute('disabled');
    act(() => {
      startButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(requestPermission).toHaveBeenCalledTimes(1);

    await act(async () => {
      geo.requests[0].success(positionAt());
      compassResolvers[0]('granted');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('describes a location timeout without calling it a denial', async () => {
    const onStart = renderWelcome();

    click('Start');
    await settleLocation(3);
    await settleCompass('granted');

    expect(onStart).not.toHaveBeenCalled();
    expect(alertText()).toContain('GPS belum mengirim posisi');
    expect(alertText()).not.toContain('belum diizinkan');
  });

  it('treats a compass API without requestPermission as unresolved until events arrive, not as denial', async () => {
    vi.useFakeTimers();
    Reflect.deleteProperty(FakeOrientationEvent, 'requestPermission');

    const onStart = renderWelcome();

    click('Start');
    await settleLocation();
    await act(async () => {
      vi.advanceTimersByTime(5_000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onStart).not.toHaveBeenCalled();
    expect(alertText()).toContain('Kompas belum mengirim data');
    expect(alertText()).not.toContain('belum diizinkan');
  });

  it('reports unsupported APIs and offers no false denial', async () => {
    Reflect.deleteProperty(globalThis, 'DeviceOrientationEvent');
    installGeolocation(undefined);

    const onStart = renderWelcome();

    click('Start');
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(onStart).not.toHaveBeenCalled();
    expect(alertText()).toContain('Browser ini belum bisa');
    expect(alertText()).not.toContain('belum diizinkan');
  });
});
