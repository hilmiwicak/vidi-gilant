// @vitest-environment jsdom
import { StrictMode, act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { stops } from '../hunt/data/stops';
import { LOCATION_TIMEOUT_MS } from '../hunt/location';
import { storageKey, storageVersion } from '../hunt/persistence';
import { screens } from '../hunt/state';
import type { Stop } from '../hunt/types';
import type { CodeResult } from '../components/CodeModal';
import { Puzzle } from './Puzzle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type WatchRecord = {
  success: PositionCallback;
  error: PositionErrorCallback;
  options: PositionOptions | undefined;
};

class FakeGeolocation {
  nextWatchId = 1;
  watches = new Map<number, WatchRecord>();
  requests: WatchRecord[] = [];

  watchPosition = vi.fn((success: PositionCallback, error: PositionErrorCallback, options?: PositionOptions) => {
    const id = this.nextWatchId;
    this.nextWatchId += 1;
    this.watches.set(id, { success, error, options });
    return id;
  });

  clearWatch = vi.fn((id: number) => {
    this.watches.delete(id);
  });

  getCurrentPosition = vi.fn((success: PositionCallback, error: PositionErrorCallback, options?: PositionOptions) => {
    this.requests.push({ success, error, options });
  });

  get activeWatch(): WatchRecord {
    const records = [...this.watches.values()];
    const record = records[records.length - 1];
    if (!record) throw new Error('No active watch');
    return record;
  }

  get lastRequest(): WatchRecord {
    const record = this.requests[this.requests.length - 1];
    if (!record) throw new Error('No position request');
    return record;
  }
}

const counter = { boxes: 4, onSubtract: () => {}, onAdd: () => {} };

let geolocationDescriptor: PropertyDescriptor | undefined;
let visibility: DocumentVisibilityState = 'visible';
let geo: FakeGeolocation;
let container: HTMLDivElement | undefined;
let root: Root | undefined;

function installGeolocation(value: FakeGeolocation | undefined) {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
}

function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function mount(element: ReactElement) {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root?.render(element));
}

function rerender(element: ReactElement) {
  act(() => root?.render(element));
}

function unmount() {
  act(() => root?.unmount());
  root = undefined;
  container?.remove();
  container = undefined;
}

function stopAt(lat: number, lng: number, id = 'stop-a', name = 'Secret Place, Somewhere'): Stop {
  return {
    id,
    name,
    lat,
    lng,
    puzzle: { lead: 'Where do you usually', phrase: 'buy kue cucur?', clue: 'Near the corner.' },
    referencePhoto: '',
    outlineImage: '',
    code: '1234',
  };
}

function positionAt(lat: number, lng: number, accuracy = 5, timestamp = 0): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp,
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

function feedWatch(position: GeolocationPosition) {
  act(() => geo.activeWatch.success(position));
}

function failWatch(code: number) {
  act(() => geo.activeWatch.error(positionError(code)));
}

function feedRequest(position: GeolocationPosition) {
  act(() => geo.lastRequest.success(position));
}

function failRequest(code: number) {
  act(() => geo.lastRequest.error(positionError(code)));
}

function screenText(): string {
  return container?.textContent ?? '';
}

function click(label: string) {
  const button = [...(container?.querySelectorAll('button') ?? [])].find((candidate) =>
    candidate.textContent?.includes(label),
  );
  if (!button) throw new Error(`No button labelled "${label}"`);
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

function dispatchHeading(heading: number | null) {
  const event = new Event('deviceorientation');
  Object.defineProperty(event, 'webkitCompassHeading', { value: heading });
  act(() => {
    window.dispatchEvent(event);
  });
}

function arrowElement(): HTMLElement | null {
  return (
    ([...(container?.querySelectorAll('.material-symbols-rounded') ?? [])] as HTMLElement[]).find(
      (candidate) => candidate.textContent === 'navigation',
    ) ?? null
  );
}

function alertElement(): Element | null {
  return container?.querySelector('[role="alertdialog"]') ?? null;
}

function countText(text: string): number {
  const walker = document.createTreeWalker(container ?? document.body, NodeFilter.SHOW_TEXT);
  let count = 0;
  let node = walker.nextNode();
  while (node) {
    if (!node.parentElement?.closest('.sr-only')) count += (node.textContent?.split(text).length ?? 1) - 1;
    node = walker.nextNode();
  }
  return count;
}

function pointerAnnouncement(): string {
  return container?.querySelector('[role="status"]')?.textContent ?? '';
}

function puzzleElement(
  stop: Stop,
  onSubmitCode: (code: string) => CodeResult,
  onAutomaticArrival: (stopId: string) => void,
) {
  return (
    <Puzzle
      stop={stop}
      counter={counter}
      onSubmitCode={onSubmitCode}
      onLocationReading={() => {}}
      onAutomaticArrival={onAutomaticArrival}
    />
  );
}

function renderPuzzle(stop = stopAt(0, 0), onSubmitCode = vi.fn(), strict = false, onAutomaticArrival = vi.fn()) {
  const element = puzzleElement(stop, onSubmitCode, onAutomaticArrival);
  mount(strict ? <StrictMode>{element}</StrictMode> : element);
  return onSubmitCode;
}

beforeEach(() => {
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => visibility === 'hidden' });

  geolocationDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
  geo = new FakeGeolocation();
  installGeolocation(geo);
});

afterEach(() => {
  unmount();

  if (geolocationDescriptor) Object.defineProperty(navigator, 'geolocation', geolocationDescriptor);
  else Reflect.deleteProperty(navigator, 'geolocation');

  Reflect.deleteProperty(document, 'visibilityState');
  Reflect.deleteProperty(document, 'hidden');
  vi.useRealTimers();
});

describe('Puzzle live distance', () => {
  it('shows Updating until a usable reading arrives, then the live distance', () => {
    renderPuzzle(stopAt(0, 0));

    expect(screenText()).toContain('Updating…');
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition.mock.calls[0][2]).toMatchObject({
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: LOCATION_TIMEOUT_MS,
    });

    feedWatch(positionAt(0.0005, 0));

    expect(screenText()).toContain('56 m');
    expect(screenText()).not.toContain('Updating…');
    expect(screenText()).not.toContain('navigation');
    expect(container?.querySelector('.bg-gold')).not.toBeNull();
  });

  it('uses whole metres below 1 km and one-decimal kilometres at or above 1 km', () => {
    renderPuzzle(stopAt(0, 0));

    feedWatch(positionAt(0.01, 0));
    expect(screenText()).toContain('1.1 km');
    expect(screenText()).toContain('still a way to go');
    expect(countText('still a way to go')).toBe(1);

    feedWatch(positionAt(0.0005, 0));
    expect(screenText()).toContain('56 m');
    expect(screenText()).not.toContain('still a way to go');
  });

  it('keeps the numeric distance below 50 m after only one reading', () => {
    const onImHere = renderPuzzle(stopAt(0, 0));

    feedWatch(positionAt(0, 0));

    expect(screenText()).toContain('0 m');
    expect(onImHere).not.toHaveBeenCalled();
    expect(screenText()).not.toContain('You found it!');
    expect(screenText()).not.toContain("You're here!");
  });

  it('accepts exactly 100 m accuracy and refuses to replace the last good distance with a weak one', () => {
    renderPuzzle(stopAt(0, 0));

    feedWatch(positionAt(0.0005, 0, 100));
    expect(screenText()).toContain('56 m');
    expect(screenText()).not.toContain('Weak signal.');

    feedWatch(positionAt(0, 0, 100.1));

    expect(screenText()).toContain('56 m');
    expect(screenText()).toContain('Weak signal.');
    expect(screenText()).toContain('This distance may be off.');
    expect(screenText()).not.toContain('0 m');
    expect(countText('Weak signal.')).toBe(1);
    expect(countText('This distance may be off.')).toBe(1);
    expect(screenText()).not.toContain('On hold');
    expect(pointerAnnouncement()).toBe('56 m. Weak signal. This distance may be off.');
  });

  it('retains the last good arrow without replacing it from a weak reading', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);
    expect(arrowElement()?.style.transform).toBe('rotate(0deg)');

    feedWatch(positionAt(0, 0.01, 150));

    expect(screenText()).toContain('1.1 km');
    expect(screenText()).toContain('Weak signal.');
    expect(arrowElement()?.style.transform).toBe('rotate(0deg)');
    expect(arrowElement()?.classList.contains('opacity-30')).toBe(false);
  });

  it('uses the No compass treatment with the retained distance and one weak note', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);
    dispatchHeading(null);
    feedWatch(positionAt(0, 0.01, 150));

    expect(arrowElement()).toBeNull();
    expect(screenText()).toContain('1.1 km');
    expect(countText('Weak signal.')).toBe(1);
    expect(countText('This distance may be off.')).toBe(1);
    expect(screenText()).not.toContain('On hold');
    expect(screenText()).not.toContain("Your location isn't coming through right now.");
  });

  it('shows On hold with the weak note when the first reading is weak', () => {
    renderPuzzle(stopAt(0, 0));

    feedWatch(positionAt(0, 0, 150));

    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain('Weak signal.');
    expect(screenText()).toContain('This distance may be off.');
    expect(screenText()).toContain('location_on');
    expect(screenText()).not.toContain('0 m');
    expect(screenText()).not.toContain("isn't coming through");
  });

  it('rejects negative accuracy instead of treating it as a usable position', () => {
    renderPuzzle(stopAt(0, 0));

    feedWatch(positionAt(0.0005, 0, -1));

    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");
    expect(screenText()).not.toContain('56 m');
    expect(screenText()).not.toContain('Weak signal.');
  });

  it('handles missing geolocation support without throwing', () => {
    installGeolocation(undefined);

    renderPuzzle(stopAt(0, 0));

    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");
    expect(screenText()).toContain('location_on');
    expect(screenText()).not.toContain('Updating…');
    expect(countText("Your location isn't coming through right now.")).toBe(1);
    expect(arrowElement()).toBeNull();
    expect(container?.querySelector('.bg-gold')).not.toBeNull();
  });

  it('handles denied permission and unavailable position as On hold', () => {
    renderPuzzle(stopAt(0, 0));
    failWatch(1);
    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");

    unmount();
    renderPuzzle(stopAt(0, 0));
    failRequest(2);
    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");
  });

  it('leaves Updating on a timeout, then recovers on a later reading', () => {
    vi.useFakeTimers();
    renderPuzzle(stopAt(0, 0));

    expect(screenText()).toContain('Updating…');

    act(() => vi.advanceTimersByTime(LOCATION_TIMEOUT_MS));

    expect(screenText()).not.toContain('Updating…');
    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");

    feedWatch(positionAt(0.0005, 0));
    expect(screenText()).toContain('56 m');
  });

  it.each(['browser', 'tracker'])('keeps the live watch distance after a %s one-shot timeout', (source) => {
    vi.useFakeTimers();
    renderPuzzle();
    feedWatch(positionAt(0.0005, 0));

    if (source === 'browser') failRequest(3);
    else act(() => vi.advanceTimersByTime(LOCATION_TIMEOUT_MS));

    expect(screenText()).toContain('56 m');
    feedWatch(positionAt(0.0004, 0));
    expect(screenText()).toContain('44 m');
  });

  it('ignores a late one-shot fix measured before the current watch fix', () => {
    renderPuzzle();
    feedWatch(positionAt(0.0005, 0, 5, 2000));
    feedRequest(positionAt(0.01, 0, 5, 1000));
    expect(screenText()).toContain('56 m');
  });

  it('clears a previously good distance after a location error', () => {
    renderPuzzle(stopAt(0, 0));

    feedRequest(positionAt(0.0005, 0));
    expect(screenText()).toContain('56 m');

    failWatch(1);

    expect(screenText()).not.toContain('56 m');
    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");
    expect(screenText()).not.toContain('Weak signal.');
  });

  it('refresh shows Updating and requests a genuinely fresh position', () => {
    renderPuzzle(stopAt(0, 0));

    feedRequest(positionAt(0.0005, 0));
    expect(screenText()).toContain('56 m');

    const oldWatch = geo.activeWatch;
    click('Refresh location');

    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('56 m');
    expect(screenText()).not.toContain('still a way to go');
    expect(pointerAnnouncement()).toBe('Updating…');
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);

    act(() => oldWatch.success(positionAt(0.02, 0)));
    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('2.2 km');

    feedRequest(positionAt(0.01, 0));

    expect(screenText()).toContain('1.1 km');
    expect(screenText()).not.toContain('56 m');
  });

  it('coalesces repeated refresh taps and ignores older results', () => {
    renderPuzzle(stopAt(0, 0));

    click('Refresh location');
    click('Refresh location');

    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(geo.watches.size).toBe(1);

    feedRequest(positionAt(0.02, 0));

    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('2.2 km');

    feedRequest(positionAt(0.0005, 0));

    expect(screenText()).toContain('56 m');
    expect(geo.watches.size).toBe(1);
  });

  it('restarts tracking and fetches a fresh position when the page becomes visible', () => {
    renderPuzzle(stopAt(0, 0));

    feedRequest(positionAt(0.0005, 0));
    expect(screenText()).toContain('56 m');

    const oldWatch = geo.activeWatch;
    setVisibility('hidden');

    expect(geo.clearWatch).toHaveBeenCalledTimes(1);
    act(() => oldWatch.success(positionAt(0.02, 0)));
    expect(screenText()).not.toContain('2.2 km');

    setVisibility('visible');

    expect(screenText()).toContain('Updating…');
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);

    feedWatch(positionAt(0.01, 0));

    expect(screenText()).toContain('1.1 km');
  });

  it('retains the last good distance when the first fix after resume is weak', () => {
    renderPuzzle();
    feedWatch(positionAt(0.0005, 0));
    setVisibility('hidden');
    setVisibility('visible');

    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('56 m');
    expect(screenText()).not.toContain('Weak signal.');
    feedWatch(positionAt(0, 0, 150));
    expect(screenText()).toContain('56 m');
    expect(screenText()).toContain('Weak signal.');

    feedWatch(positionAt(0.0004, 0));
    expect(screenText()).toContain('44 m');
    expect(screenText()).not.toContain('Weak signal.');
  });

  it('does not start tracking while mounted hidden', () => {
    setVisibility('hidden');
    renderPuzzle(stopAt(0, 0));

    expect(geo.watchPosition).not.toHaveBeenCalled();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    expect(screenText()).toContain('Updating…');

    setVisibility('visible');

    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('cleans up the watch and visibility listener on unmount', () => {
    renderPuzzle(stopAt(0, 0));
    const oldWatch = geo.activeWatch;

    unmount();

    expect(geo.clearWatch).toHaveBeenCalledTimes(1);
    expect(geo.watches.size).toBe(0);

    expect(() => oldWatch.success(positionAt(0.0005, 0))).not.toThrow();

    document.dispatchEvent(new Event('visibilitychange'));
    expect(geo.watchPosition).toHaveBeenCalledTimes(1);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('ignores the discarded first pass under Strict Mode', () => {
    renderPuzzle(stopAt(0, 0), vi.fn(), true);

    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(geo.clearWatch).toHaveBeenCalledTimes(1);
    expect(geo.watches.size).toBe(1);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);

    const [first, second] = geo.requests;

    act(() => first.success(positionAt(0.02, 0)));
    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('2.2 km');

    act(() => second.success(positionAt(0.0005, 0)));
    expect(screenText()).toContain('56 m');
  });

  it('resets on a Stop change and ignores callbacks from the previous Stop', () => {
    const stopA = stopAt(0, 0, 'stop-a');
    const stopB = stopAt(0.01, 0, 'stop-b');
    renderPuzzle(stopA);

    feedRequest(positionAt(0.0005, 0));
    expect(screenText()).toContain('56 m');

    const oldWatch = geo.activeWatch;
    rerender(puzzleElement(stopB, vi.fn(), vi.fn()));

    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('56 m');
    expect(geo.watchPosition).toHaveBeenCalledTimes(2);
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);

    act(() => oldWatch.success(positionAt(0.0005, 0)));
    expect(screenText()).toContain('Updating…');

    feedWatch(positionAt(0.0005, 0));
    expect(screenText()).toContain('1.1 km');
  });

  it('keeps Clue, Refresh location, Code entry, the Boxes counter and no Stop details', () => {
    const onSubmitCode = renderPuzzle(stopAt(0, 0));

    expect(screenText()).toContain('Need a Clue?');
    expect(screenText()).toContain('Refresh location');
    expect(screenText()).toContain('Need a Code?');
    expect(container?.querySelector('[aria-label="One box less"]')).not.toBeNull();
    expect(screenText()).not.toContain('Secret Place');
    expect(screenText().toLowerCase()).not.toContain('maps');

    click('Need a Code?');
    expect(screenText()).toContain('Got a Code?');
    expect(onSubmitCode).not.toHaveBeenCalled();
    click('Cancel');

    click('Need a Clue?');
    expect(screenText()).toContain('Near the corner.');
  });
});

describe('Puzzle automatic Arrival', () => {
  it('requires two distinct qualifying readings and triggers exactly once', () => {
    const stop = stopAt(0, 0);
    const onImHere = vi.fn();
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stop, onImHere, false, onAutomaticArrival);

    feedWatch(positionAt(0, 0, 50, 1_000));
    rerender(puzzleElement(stop, onImHere, onAutomaticArrival));
    dispatchHeading(0);
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0, 0, 50, 1_000));
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0, 0, 50, 1_001));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
    expect(onAutomaticArrival).toHaveBeenCalledWith(stop.id);

    feedWatch(positionAt(0, 0, 50, 1_002));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
    expect(onImHere).not.toHaveBeenCalled();
  });

  it('does not count a one-shot duplicate that returns after a weak watch reading', () => {
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stopAt(0, 0), vi.fn(), false, onAutomaticArrival);
    const original = positionAt(0, 0, 5, 100);

    feedWatch(original);
    feedWatch(positionAt(0, 0, 150, 100));
    feedRequest(original);
    feedWatch(positionAt(0, 0, 5, 101));
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0, 0, 5, 102));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
  });

  it("does not use the Pointer's retained good position after a weak reading", () => {
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stopAt(0, 0), vi.fn(), false, onAutomaticArrival);

    feedWatch(positionAt(0, 0, 5, 1));
    feedWatch(positionAt(0, 0, 150, 2));

    expect(screenText()).toContain('0 m');
    expect(screenText()).toContain('Weak signal.');
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0, 0, 5, 3));
    expect(onAutomaticArrival).not.toHaveBeenCalled();
    feedWatch(positionAt(0, 0, 5, 4));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
  });

  it('resets the qualifying streak on Refresh location', () => {
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stopAt(0, 0), vi.fn(), false, onAutomaticArrival);

    feedWatch(positionAt(0, 0, 5, 1));
    click('Refresh location');
    feedWatch(positionAt(0, 0, 5, 2));
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0, 0, 5, 3));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
  });

  it('resets the qualifying streak across visibility suspension and resume', () => {
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stopAt(0, 0), vi.fn(), false, onAutomaticArrival);

    feedWatch(positionAt(0, 0, 5, 1));
    setVisibility('hidden');
    setVisibility('visible');
    feedWatch(positionAt(0, 0, 5, 2));
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0, 0, 5, 3));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
  });

  it("resets on a Stop change and rejects the old Stop's callbacks", () => {
    const stopA = stopAt(0, 0, 'stop-a');
    const stopB = stopAt(0.01, 0, 'stop-b');
    const onImHere = vi.fn();
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stopA, onImHere, false, onAutomaticArrival);
    feedWatch(positionAt(0, 0, 5, 1));

    const oldWatch = geo.activeWatch;
    rerender(puzzleElement(stopB, onImHere, onAutomaticArrival));
    act(() => oldWatch.success(positionAt(0.01, 0, 5, 2)));
    feedWatch(positionAt(0.01, 0, 5, 3));
    expect(onAutomaticArrival).not.toHaveBeenCalled();

    feedWatch(positionAt(0.01, 0, 5, 4));
    expect(onAutomaticArrival).toHaveBeenCalledTimes(1);
    expect(onAutomaticArrival).toHaveBeenCalledWith('stop-b');
  });

  it('opens Code entry without triggering automatic Arrival', () => {
    const onSubmitCode = vi.fn();
    const onAutomaticArrival = vi.fn();
    renderPuzzle(stopAt(0, 0), onSubmitCode, false, onAutomaticArrival);
    feedWatch(positionAt(0, 0, 5, 1));

    click('Need a Code?');

    expect(screenText()).toContain('Got a Code?');
    expect(onSubmitCode).not.toHaveBeenCalled();
    expect(onAutomaticArrival).not.toHaveBeenCalled();
  });

  it('restores directly to a Puzzle, then keeps the existing Arrival and persistence behaviour', () => {
    const firstPuzzle = screens(stops).findIndex((screen) => screen.kind === 'puzzle');
    window.localStorage.setItem(storageKey, JSON.stringify({ version: storageVersion, at: firstPuzzle, boxes: 4 }));

    try {
      mount(<App />);
      feedWatch(positionAt(stops[0].lat, stops[0].lng, 50, 1));
      expect(screenText()).toContain(stops[0].puzzle.phrase);

      const oldWatch = geo.activeWatch;
      feedWatch(positionAt(stops[0].lat, stops[0].lng, 50, 2));

      expect(screenText()).toContain('You found it!');
      expect(screenText()).toContain(stops[0].name.split(',')[0]);
      expect(screenText()).toContain('Continue');
      expect(JSON.parse(window.localStorage.getItem(storageKey) ?? '{}')).toMatchObject({
        at: firstPuzzle + 1,
        boxes: 4,
      });

      act(() => oldWatch.success(positionAt(stops[0].lat, stops[0].lng, 50, 3)));
      expect(screenText()).toContain('You found it!');

      click('Continue');
      expect(screenText()).not.toContain('You found it!');
      expect(JSON.parse(window.localStorage.getItem(storageKey) ?? '{}')).toMatchObject({
        at: firstPuzzle + 2,
        boxes: 4,
      });
    } finally {
      window.localStorage.clear();
    }
  });
});

describe('Puzzle compass arrow', () => {
  it('keeps the No compass layout until a usable heading arrives', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));

    expect(screenText()).toContain('1.1 km');
    expect(arrowElement()).toBeNull();
    const disc = container?.querySelector('.bg-gold');
    expect(disc?.textContent).toContain('1.1 km');

    dispatchHeading(0);

    expect(arrowElement()).not.toBeNull();
    expect(arrowElement()?.style.transform).toBe('rotate(0deg)');
    expect(disc?.textContent).not.toContain('1.1 km');
    expect(countText('1.1 km')).toBe(1);
  });

  it('points up for a north Stop when facing north and left when facing east', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));

    dispatchHeading(0);
    expect(arrowElement()?.style.transform).toBe('rotate(0deg)');

    dispatchHeading(90);
    expect(arrowElement()?.style.transform).toBe('rotate(270deg)');
    expect(pointerAnnouncement()).toBe('1.1 km');
    expect(countText('1.1 km')).toBe(1);
  });

  it('handles the 359°/0° boundary', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));

    dispatchHeading(359);
    expect(arrowElement()?.style.transform).toBe('rotate(1deg)');

    dispatchHeading(0);
    expect(arrowElement()?.style.transform).toBe('rotate(0deg)');
  });

  it('accounts for landscape rotation of the visible screen', () => {
    const original = Object.getOwnPropertyDescriptor(window.screen, 'orientation');
    const orientation = {
      angle: 90,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window.screen, 'orientation', { configurable: true, value: orientation });

    try {
      renderPuzzle(stopAt(0.01, 0));
      feedWatch(positionAt(0, 0));
      dispatchHeading(0);

      expect(arrowElement()?.style.transform).toBe('rotate(270deg)');
    } finally {
      unmount();
      if (original) Object.defineProperty(window.screen, 'orientation', original);
      else Reflect.deleteProperty(window.screen, 'orientation');
    }
  });

  it('shows distance without a direction when the position coincides with the Stop', () => {
    const onImHere = renderPuzzle(stopAt(0, 0));
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);

    expect(screenText()).toContain('0 m');
    expect(arrowElement()).toBeNull();
    expect(onImHere).not.toHaveBeenCalled();
    expect(screenText()).not.toContain("You're here!");
  });

  it('falls back to No compass on a sensor event without a heading, then recovers', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);
    expect(arrowElement()).not.toBeNull();

    dispatchHeading(null);

    expect(arrowElement()).toBeNull();
    expect(alertElement()).toBeNull();
    expect(screenText()).toContain('1.1 km');
    expect(screenText()).not.toContain('Weak signal.');
    expect(screenText()).not.toContain('On hold');

    dispatchHeading(0);
    expect(arrowElement()).not.toBeNull();
  });

  it('keeps a valid arrow dimmed during Refresh location without showing a stale distance', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);

    click('Refresh location');

    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('1.1 km');
    expect(arrowElement()?.classList.contains('opacity-30')).toBe(true);

    dispatchHeading(90);
    expect(arrowElement()?.style.transform).toBe('rotate(270deg)');
    expect(screenText()).not.toContain('1.1 km');

    feedWatch(positionAt(0, 0.01));
    expect(arrowElement()?.style.transform).toBe('rotate(225deg)');
    expect(arrowElement()?.classList.contains('opacity-30')).toBe(false);
    expect(screenText()).not.toContain('Updating…');
  });

  it('does not create a stale arrow from a heading that arrives during Refresh location', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));

    click('Refresh location');
    dispatchHeading(90);

    expect(arrowElement()).toBeNull();
    expect(screenText()).toContain('Updating…');
    expect(screenText()).not.toContain('1.1 km');

    dispatchHeading(0);
    expect(arrowElement()).toBeNull();
    feedWatch(positionAt(0, 0));
    expect(arrowElement()).not.toBeNull();
  });

  it('does not let compass data alone create a distance or arrow without GPS', () => {
    renderPuzzle(stopAt(0.01, 0));
    dispatchHeading(0);
    failWatch(2);

    expect(screenText()).toContain('On hold');
    expect(screenText()).toContain("Your location isn't coming through right now.");
    expect(arrowElement()).toBeNull();
    expect(countText('On hold')).toBe(1);
    expect(screenText()).not.toContain('1.1 km');
    expect(container?.querySelector('[aria-label="One box less"]')).not.toBeNull();
    expect(screenText()).toContain('Refresh location');
    expect(screenText()).toContain('Need a Code?');
  });

  it('listens only while visible and cleans up on hide, resume and unmount', () => {
    const removeListener = vi.spyOn(window, 'removeEventListener');
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);
    expect(arrowElement()).not.toBeNull();

    setVisibility('hidden');
    expect(arrowElement()).toBeNull();

    dispatchHeading(90);
    expect(arrowElement()).toBeNull();

    setVisibility('visible');
    expect(arrowElement()).toBeNull();
    dispatchHeading(0);
    expect(arrowElement()).toBeNull();
    feedWatch(positionAt(0, 0));
    expect(arrowElement()).not.toBeNull();

    unmount();
    expect(removeListener.mock.calls.some(([type]) => type === 'deviceorientation')).toBe(true);
    expect(() => dispatchHeading(0)).not.toThrow();

    removeListener.mockRestore();
  });

  it('does not restart the GPS watch when the heading updates', () => {
    renderPuzzle(stopAt(0.01, 0));
    feedWatch(positionAt(0, 0));

    const watches = geo.watchPosition.mock.calls.length;
    const requests = geo.getCurrentPosition.mock.calls.length;

    dispatchHeading(0);
    dispatchHeading(45);
    dispatchHeading(90);

    expect(geo.watchPosition.mock.calls.length).toBe(watches);
    expect(geo.getCurrentPosition.mock.calls.length).toBe(requests);
  });

  it('clears the heading on a Stop change and attaches to the new Stop', () => {
    const stopA = stopAt(0.01, 0, 'stop-a');
    const stopB = stopAt(0.02, 0, 'stop-b');
    renderPuzzle(stopA);
    feedWatch(positionAt(0, 0));
    dispatchHeading(0);
    expect(arrowElement()).not.toBeNull();

    rerender(puzzleElement(stopB, vi.fn(), vi.fn()));

    expect(arrowElement()).toBeNull();

    feedWatch(positionAt(0, 0));
    dispatchHeading(0);

    expect(arrowElement()).not.toBeNull();
  });
});

describe('Puzzle permission recovery', () => {
  it('shows the recovery flow for PERMISSION_DENIED, but not for a timeout', () => {
    renderPuzzle();
    failWatch(1);

    expect(alertElement()).not.toBeNull();
    expect(alertElement()?.textContent).toContain('Location-nya approve dulu yaa');
    expect(screenText()).toContain('On hold');

    unmount();
    renderPuzzle();
    failWatch(3);

    expect(alertElement()).toBeNull();
    expect(screenText()).toContain("Your location isn't coming through right now.");
  });

  it('restores a Puzzle with its Stop and Boxes count, then clears the alert after a granted retry', async () => {
    const firstPuzzle = screens(stops).findIndex((screen) => screen.kind === 'puzzle');
    window.localStorage.setItem(storageKey, JSON.stringify({ version: storageVersion, at: firstPuzzle, boxes: 4 }));

    const originalPermissions = Object.getOwnPropertyDescriptor(navigator, 'permissions');
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: vi.fn(async ({ name }: { name: string }) => {
          if (name === 'geolocation') return { state: 'denied' };
          throw new TypeError('unsupported permission name');
        }),
      },
    });

    try {
      mount(<App />);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(alertElement()).not.toBeNull();
      expect(alertElement()?.textContent).toContain('Location-nya approve dulu yaa');
      expect(screenText()).toContain('4 boxes');
      expect(screenText()).toContain(stops[0].puzzle.phrase);

      const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}') as { at: number; boxes: number };
      expect(saved).toMatchObject({ at: firstPuzzle, boxes: 4 });

      click('Try again');
      await act(async () => {
        geo.requests[geo.requests.length - 1].success(positionAt(0, 0));
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(alertElement()).toBeNull();
      expect(screenText()).toContain('4 boxes');
      expect(screenText()).toContain(stops[0].puzzle.phrase);
    } finally {
      if (originalPermissions) Object.defineProperty(navigator, 'permissions', originalPermissions);
      else Reflect.deleteProperty(navigator, 'permissions');
      window.localStorage.clear();
    }
  });
});
