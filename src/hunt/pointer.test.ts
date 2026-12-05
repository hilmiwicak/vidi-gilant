import { describe, expect, it } from 'vitest';
import { formatDistance } from './format';
import { reduce, screens } from './state';
import type { LocationSnapshot } from './location';
import { stops } from './data/stops';
import { pointerView, type PointerCompass } from './pointer';

const stop = { lat: 0.01, lng: 0 };
const compass: PointerCompass = { headingDeg: 0, ready: true, screenAngleDeg: 0 };
const noCompass: PointerCompass = { headingDeg: null, ready: true, screenAngleDeg: 0 };
const goodReading = { lat: 0, lng: 0, accuracyM: 5 };
const almostOneKilometre = { lat: stop.lat - 999.6 / 111_195, lng: stop.lng, accuracyM: 5 };

function snapshot(overrides: Partial<LocationSnapshot>): LocationSnapshot {
  return { status: 'ready', reading: null, latestSample: null, permissionDenied: false, ...overrides };
}

function distanceView(location: Partial<LocationSnapshot> = {}, heading: PointerCompass = noCompass) {
  const view = pointerView(snapshot({ reading: goodReading, ...location }), stop, heading);
  expect(view.kind).toBe('distance');
  if (view.kind !== 'distance') throw new Error('Expected a distance Pointer');
  return view;
}

describe('pointerView', () => {
  it('shows a formatted distance and north arrow with usable GPS and compass', () => {
    const view = distanceView({}, compass);

    expect(view.distanceM).toBeCloseTo(1_111.95, 1);
    expect(view.distanceText).toBe('1.1 km');
    expect(view.arrowRotationDeg).toBeCloseTo(0, 5);
    expect(view.weak).toBe(false);
  });

  it('keeps the distance but removes the arrow without a usable heading', () => {
    const view = distanceView();

    expect(view.distanceText).toBe('1.1 km');
    expect(view.arrowRotationDeg).toBeNull();
  });

  it('calculates an east bearing from the GPS position, not direction of travel', () => {
    const view = pointerView(snapshot({ reading: goodReading }), { lat: 0, lng: 0.01 }, compass);
    expect(view).toMatchObject({ kind: 'distance', arrowRotationDeg: 90 });
  });

  it('keeps the last good distance and bearing when a weak reading arrives', () => {
    const view = distanceView({ status: 'weak', reading: goodReading }, compass);

    expect(view.distanceText).toBe('1.1 km');
    expect(view.weak).toBe(true);
    expect(view.arrowRotationDeg).toBeCloseTo(0, 5);
  });

  it('has no distance or direction when the first reading is weak', () => {
    expect(pointerView(snapshot({ status: 'weak' }), stop, compass)).toEqual({ kind: 'weak' });
  });

  it('dims an existing arrow during acquisition without showing a distance', () => {
    const view = pointerView(snapshot({ status: 'updating', reading: goodReading }), stop, compass);
    expect(view).toMatchObject({ kind: 'updating', arrowRotationDeg: 0 });
    expect(view).not.toHaveProperty('distanceM');
  });

  it('cannot create an updating arrow from a heading that arrives after acquisition began', () => {
    const headingDuringRefresh = { headingDeg: 90, ready: false, screenAngleDeg: 0 };
    const view = pointerView(snapshot({ status: 'updating', reading: goodReading }), stop, headingDuringRefresh);
    expect(view).toEqual({ kind: 'updating', arrowRotationDeg: null });
  });

  it('has no arrow before the first GPS reading, even with compass data', () => {
    expect(pointerView(snapshot({ status: 'updating' }), stop, compass)).toEqual({
      kind: 'updating',
      arrowRotationDeg: null,
    });
  });

  it('prioritizes no usable location over compass data and a retained invalid reading', () => {
    const invalidReading = { ...goodReading, accuracyM: -1 };
    expect(pointerView(snapshot({ status: 'ready', reading: invalidReading }), stop, compass)).toEqual({
      kind: 'unavailable',
    });
  });

  it('prioritizes updating over no location and weak status', () => {
    expect(pointerView(snapshot({ status: 'updating' }), stop, compass).kind).toBe('updating');
    expect(pointerView(snapshot({ status: 'updating', reading: goodReading }), stop, noCompass)).toEqual({
      kind: 'updating',
      arrowRotationDeg: null,
    });
  });

  it('does not invent a direction when the position coincides with the Stop', () => {
    const view = distanceView({ reading: { lat: stop.lat, lng: stop.lng, accuracyM: 5 } }, compass);
    expect(view.distanceM).toBe(0);
    expect(view.distanceText).toBe('0 m');
    expect(view.arrowRotationDeg).toBeNull();
  });

  it('uses the unrounded distance for units and the approved over-1-km copy', () => {
    expect(distanceView().far).toBe(true);
    const almostView = distanceView({ reading: almostOneKilometre });
    expect(almostView.distanceM).toBeLessThan(1000);
    expect(almostView.distanceText).toBe(formatDistance(almostView.distanceM));
    expect(almostView.far).toBe(false);
    const overView = distanceView({ reading: { lat: stop.lat - 1000.1 / 111_195, lng: stop.lng, accuracyM: 5 } });
    expect(overView.distanceM).toBeGreaterThan(1000);
    expect(overView.distanceText).toBe('1.0 km');
    expect(overView.far).toBe(true);
  });

  it('uses the visible screen angle when calculating arrow rotation', () => {
    const view = distanceView({}, { ...compass, screenAngleDeg: 90 });
    expect(view.arrowRotationDeg).toBe(270);
  });

  it('keeps distances below 50 m numeric and never advances the Hunt', () => {
    const view = distanceView({ reading: { lat: 0.0098, lng: 0, accuracyM: 5 } }, compass);
    expect(view.distanceM).toBeLessThan(50);
    expect(view.distanceText).toBe('22 m');
    expect(view).not.toHaveProperty('arrived');

    const at = screens(stops).findIndex((screen) => screen.kind === 'puzzle');
    expect(stops).not.toHaveLength(0);
    const state = { at, boxes: 4 };
    expect(reduce(state, { type: 'advance' }, stops)).toBe(state);
  });
});
