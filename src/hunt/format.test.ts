import { describe, expect, it } from 'vitest';
import { stops } from './data/stops';
import { formatDistance, shortStopName } from './format';

describe('shortStopName', () => {
  it('keeps the name before the first comma', () => {
    expect(shortStopName('Lot 17 parking lot, SCBD')).toBe('Lot 17 parking lot');
    expect(shortStopName('Cold Moo, Dharmawangsa')).toBe('Cold Moo');
  });

  it('keeps a name without a comma whole', () => {
    expect(shortStopName('Supagetti')).toBe('Supagetti');
  });

  it('gives every Placeholder Stop a non-empty short name', () => {
    for (const stop of stops) expect(shortStopName(stop.name)).not.toBe('');
  });
});

describe('formatDistance', () => {
  it('uses a distinct near state below 50 m', () => {
    expect(formatDistance(0)).toEqual({ kind: 'near' });
    expect(formatDistance(49.9)).toEqual({ kind: 'near' });
    expect(formatDistance(50)).toEqual({ kind: 'distance', text: '50 m' });
  });

  it('rounds to the nearest 50 m, with halfway values rounding up', () => {
    expect(formatDistance(74)).toEqual({ kind: 'distance', text: '50 m' });
    expect(formatDistance(75)).toEqual({ kind: 'distance', text: '100 m' });
    expect(formatDistance(124)).toEqual({ kind: 'distance', text: '100 m' });
    expect(formatDistance(125)).toEqual({ kind: 'distance', text: '150 m' });
  });

  it('uses metres up to and including 1000 m', () => {
    expect(formatDistance(999)).toEqual({ kind: 'distance', text: '1000 m' });
    expect(formatDistance(1000)).toEqual({ kind: 'distance', text: '1000 m' });
  });

  it('uses kilometres above 1000 m, keeping 50 m steps', () => {
    expect(formatDistance(1000.5)).toEqual({ kind: 'distance', text: '1 km' });
    expect(formatDistance(1001)).toEqual({ kind: 'distance', text: '1 km' });
    expect(formatDistance(1025)).toEqual({ kind: 'distance', text: '1.05 km' });
    expect(formatDistance(1050)).toEqual({ kind: 'distance', text: '1.05 km' });
    expect(formatDistance(1075)).toEqual({ kind: 'distance', text: '1.1 km' });
    expect(formatDistance(1100)).toEqual({ kind: 'distance', text: '1.1 km' });
    expect(formatDistance(1125)).toEqual({ kind: 'distance', text: '1.15 km' });
    expect(formatDistance(1150)).toEqual({ kind: 'distance', text: '1.15 km' });
    expect(formatDistance(1200)).toEqual({ kind: 'distance', text: '1.2 km' });
  });

  it('trims unnecessary trailing zeros in kilometres', () => {
    expect(formatDistance(2000)).toEqual({ kind: 'distance', text: '2 km' });
    expect(formatDistance(10_000)).toEqual({ kind: 'distance', text: '10 km' });
  });
});
