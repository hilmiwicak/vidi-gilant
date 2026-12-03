import { describe, expect, it } from 'vitest';
import { bearingDegrees, distanceMeters, normalizeDegrees } from './geo';

describe('distanceMeters', () => {
  it('returns zero for identical coordinates', () => {
    expect(distanceMeters({ lat: 12.34, lng: -56.78 }, { lat: 12.34, lng: -56.78 })).toBe(0);
  });

  it('measures one degree of latitude and longitude near the equator', () => {
    expect(distanceMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111_195, 0);
    expect(distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111_195, 0);
  });

  it('is symmetric', () => {
    const a = { lat: 12.34, lng: -56.78 };
    const b = { lat: 12.91, lng: -56.05 };
    expect(distanceMeters(a, b)).toBeCloseTo(distanceMeters(b, a), 6);
  });

  it('takes the short way across the antimeridian', () => {
    const metres = distanceMeters({ lat: 0, lng: 179.9 }, { lat: 0, lng: -179.9 });
    expect(metres).toBeCloseTo(22_239, 0);
  });

  it('keeps the unrounded value', () => {
    const metres = distanceMeters({ lat: 0, lng: 0 }, { lat: 0.000672, lng: 0 });
    expect(metres).toBeGreaterThan(74);
    expect(metres).toBeLessThan(75);
    expect(Number.isInteger(metres)).toBe(false);
  });
});

describe('bearingDegrees', () => {
  it('is 0 due north, 90 due east, 180 due south and 270 due west', () => {
    const origin = { lat: 0, lng: 0 };

    expect(bearingDegrees(origin, { lat: 1, lng: 0 })).toBeCloseTo(0, 5);
    expect(bearingDegrees(origin, { lat: 0, lng: 1 })).toBeCloseTo(90, 5);
    expect(bearingDegrees(origin, { lat: -1, lng: 0 })).toBeCloseTo(180, 5);
    expect(bearingDegrees(origin, { lat: 0, lng: -1 })).toBeCloseTo(270, 5);
  });

  it('wraps a target just west of north into the 359° side of the boundary', () => {
    const bearing = bearingDegrees({ lat: 0, lng: 0 }, { lat: 1, lng: -0.001 });

    expect(bearing).toBeGreaterThan(359);
    expect(bearing).toBeLessThan(360);
  });

  it('is symmetric across the equator for a due-north target', () => {
    const north = bearingDegrees({ lat: -6.2, lng: 106.8 }, { lat: -6.19, lng: 106.8 });
    const south = bearingDegrees({ lat: -6.2, lng: 106.8 }, { lat: -6.21, lng: 106.8 });

    expect(north).toBeCloseTo(0, 5);
    expect(south).toBeCloseTo(180, 5);
  });
});

describe('normalizeDegrees', () => {
  it('keeps 0 and 359 and wraps 360 and negatives', () => {
    expect(normalizeDegrees(0)).toBe(0);
    expect(normalizeDegrees(359)).toBe(359);
    expect(normalizeDegrees(360)).toBe(0);
    expect(normalizeDegrees(-1)).toBe(359);
    expect(normalizeDegrees(-90)).toBe(270);
  });
});
