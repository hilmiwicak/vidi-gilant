import { describe, expect, it } from 'vitest';
import type { LocationSnapshot } from './location';
import { pointerView } from './pointer';

const stop = { lat: 0.01, lng: 0 };

function snapshot(overrides: Partial<LocationSnapshot>): LocationSnapshot {
  return { status: 'ready', reading: null, permissionDenied: false, ...overrides };
}

describe('pointerView', () => {
  it('gives the distance and a north bearing from the last usable reading', () => {
    const view = pointerView(snapshot({ reading: { lat: 0, lng: 0, accuracyM: 5 } }), stop);

    expect(view.kind).toBe('distance');
    if (view.kind !== 'distance') return;
    expect(view.distanceM).toBeCloseTo(1_111.95, 1);
    expect(view.weak).toBe(false);
    expect(view.bearingDeg).toBeCloseTo(0, 5);
  });

  it('computes an east bearing, not GPS direction of travel', () => {
    const view = pointerView(snapshot({ reading: { lat: 0, lng: 0, accuracyM: 5 } }), { lat: 0, lng: 0.01 });

    expect(view.kind).toBe('distance');
    if (view.kind !== 'distance') return;
    expect(view.bearingDeg).toBeCloseTo(90, 5);
  });

  it('keeps a weak reading as distance plus the weak flag, using the last usable bearing', () => {
    const view = pointerView(snapshot({ status: 'weak', reading: { lat: 0, lng: 0, accuracyM: 150 } }), stop);

    expect(view.kind).toBe('distance');
    if (view.kind !== 'distance') return;
    expect(view.weak).toBe(true);
    expect(view.bearingDeg).not.toBeNull();
  });

  it('has no bearing when the position coincides with the Stop', () => {
    const view = pointerView(snapshot({ reading: { lat: 0.01, lng: 0, accuracyM: 5 } }), stop);

    expect(view.kind).toBe('distance');
    if (view.kind !== 'distance') return;
    expect(view.distanceM).toBe(0);
    expect(view.bearingDeg).toBeNull();
  });

  it('keeps no distance and no bearing when the first reading is weak', () => {
    expect(pointerView(snapshot({ status: 'weak', reading: null }), stop)).toEqual({ kind: 'weak' });
  });

  it('keeps the last bearing while a fresh position is updating', () => {
    const view = pointerView(snapshot({ status: 'updating', reading: { lat: 0, lng: 0, accuracyM: 5 } }), stop);

    expect(view.kind).toBe('updating');
    if (view.kind !== 'updating') return;
    expect(view.bearingDeg).toBeCloseTo(0, 5);
  });

  it('has no bearing before the first reading', () => {
    expect(pointerView(snapshot({ status: 'updating', reading: null }), stop)).toEqual({
      kind: 'updating',
      bearingDeg: null,
    });
  });

  it('keeps the unavailable state without a bearing', () => {
    expect(pointerView(snapshot({ status: 'unavailable', reading: null }), stop)).toEqual({ kind: 'unavailable' });
  });
});
