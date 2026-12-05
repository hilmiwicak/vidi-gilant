import { describe, expect, it } from 'vitest';
import { stops } from './data/stops';
import { formatDistance, shortStopName } from './format';

describe('shortStopName', () => {
  it('keeps the name before the first comma', () => {
    expect(shortStopName('Lot 17 parking lot, SCBD')).toBe('Lot 17 parking lot');
    expect(shortStopName('Winglok, Bintaro')).toBe('Winglok');
  });

  it('keeps a name without a comma whole', () => {
    expect(shortStopName('Salt & Sizzle')).toBe('Salt & Sizzle');
  });

  it('gives every Placeholder Stop a non-empty short name', () => {
    for (const stop of stops) expect(shortStopName(stop.name)).not.toBe('');
  });
});

describe('formatDistance', () => {
  it('keeps showing a numeric distance below 50 m', () => {
    expect(formatDistance(0)).toBe('0 m');
    expect(formatDistance(24.5)).toBe('25 m');
    expect(formatDistance(48.7)).toBe('49 m');
    expect(formatDistance(49.5)).toBe('50 m');
  });

  it('rounds metres to the nearest whole metre, with halfway values rounding up', () => {
    expect(formatDistance(74)).toBe('74 m');
    expect(formatDistance(437.4)).toBe('437 m');
    expect(formatDistance(437.5)).toBe('438 m');
    expect(formatDistance(437.6)).toBe('438 m');
    expect(formatDistance(999.6)).toBe('1000 m');
  });

  it('chooses the unit from the unrounded distance at 1000 m', () => {
    expect(formatDistance(999.4)).toBe('999 m');
    expect(formatDistance(999.5)).toBe('1000 m');
    expect(formatDistance(999.9)).toBe('1000 m');
    expect(formatDistance(1000)).toBe('1.0 km');
    expect(formatDistance(1000.1)).toBe('1.0 km');
  });

  it('rounds kilometres to one decimal place, with halfway values rounding up', () => {
    expect(formatDistance(1049)).toBe('1.0 km');
    expect(formatDistance(1049.9)).toBe('1.0 km');
    expect(formatDistance(1050)).toBe('1.1 km');
    expect(formatDistance(1050.1)).toBe('1.1 km');
    expect(formatDistance(1051)).toBe('1.1 km');
    expect(formatDistance(1149)).toBe('1.1 km');
    expect(formatDistance(1150)).toBe('1.2 km');
    expect(formatDistance(1176)).toBe('1.2 km');
  });

  it('keeps trailing zeros in kilometres', () => {
    expect(formatDistance(2000)).toBe('2.0 km');
    expect(formatDistance(10_000)).toBe('10.0 km');
  });
});
