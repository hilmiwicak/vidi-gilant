import { describe, expect, it } from 'vitest';
import { distanceMeters } from './geo';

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
