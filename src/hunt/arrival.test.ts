import { describe, expect, it } from 'vitest';
import { createArrivalStreak, qualifiesForArrival } from './arrival';
import { distanceMeters } from './geo';
import type { LocationReading, LocationSample } from './location';

const stop = { lat: 0, lng: 0 };
const good = atDistance(25);

function atDistance(distanceM: number, accuracyM = 5): LocationReading {
  return { lat: (distanceM / 6_371_000) * (180 / Math.PI), lng: 0, accuracyM };
}

function sample(reading: LocationReading | null, timestamp: number, sequence = timestamp): LocationSample {
  return { reading, timestamp, sequence };
}

describe('qualifiesForArrival', () => {
  it('accepts accuracy exactly 50 m and rejects anything above it', () => {
    expect(qualifiesForArrival(atDistance(25, 50), stop)).toBe(true);
    expect(qualifiesForArrival(atDistance(25, 50.0001), stop)).toBe(false);
  });

  it('rejects accuracy worse than 100 m even inside the radius', () => {
    expect(qualifiesForArrival(atDistance(25, 100.1), stop)).toBe(false);
  });

  it('accepts distance exactly equal to the default 50 m radius', () => {
    const reading = atDistance(50, 50);
    expect(distanceMeters(reading, stop)).toBe(50);
    expect(qualifiesForArrival(reading, stop)).toBe(true);
  });

  it('respects a custom radiusM', () => {
    const reading = atDistance(60);
    expect(qualifiesForArrival(reading, { ...stop, radiusM: 60 })).toBe(true);
    expect(qualifiesForArrival(reading, { ...stop, radiusM: 59.9 })).toBe(false);
  });

  it('rejects unusable coordinates and accuracy', () => {
    expect(qualifiesForArrival(null, stop)).toBe(false);
    expect(qualifiesForArrival({ lat: Number.NaN, lng: 0, accuracyM: 5 }, stop)).toBe(false);
    expect(qualifiesForArrival(atDistance(25, -1), stop)).toBe(false);
  });
});

describe('createArrivalStreak', () => {
  it('does not arrive on one qualifying reading', () => {
    const streak = createArrivalStreak();
    expect(streak.update(stop, sample(good, 1))).toBe(false);
  });

  it('arrives on two consecutive qualifying readings', () => {
    const streak = createArrivalStreak();
    streak.update(stop, sample(good, 1));
    expect(streak.update(stop, sample(good, 2))).toBe(true);
  });

  it('clears the streak on any non-qualifying reading', () => {
    for (const bad of [atDistance(51), atDistance(25, 50.1), atDistance(25, 150), null]) {
      const streak = createArrivalStreak();
      streak.update(stop, sample(good, 1));
      expect(streak.update(stop, sample(bad, 2))).toBe(false);
      expect(streak.update(stop, sample(good, 3))).toBe(false);
      expect(streak.update(stop, sample(good, 4))).toBe(true);
    }
  });

  it('never uses a retained good position when the latest reading is weak', () => {
    const streak = createArrivalStreak();
    streak.update(stop, sample(good, 1));
    streak.update(stop, sample(atDistance(25, 150), 2));
    expect(streak.update(stop, sample(good, 3))).toBe(false);
  });

  it('does not arrive below 50 m with poor accuracy', () => {
    const streak = createArrivalStreak();
    const poor = atDistance(10, 51);
    streak.update(stop, sample(poor, 1));
    expect(streak.update(stop, sample(poor, 2))).toBe(false);
  });

  it('does not arrive below 50 m with only one good reading', () => {
    const streak = createArrivalStreak();
    expect(streak.update(stop, sample(atDistance(10), 1))).toBe(false);
  });

  it('ignores duplicate and stale readings without counting them twice', () => {
    const streak = createArrivalStreak();
    const first = sample(good, 100, 1);
    expect(streak.update(stop, first)).toBe(false);
    expect(streak.update(stop, first)).toBe(false);
    expect(streak.update(stop, sample(good, 100, 2))).toBe(false);
    expect(streak.update(stop, sample(good, 99, 3))).toBe(false);
    expect(streak.update(stop, sample(good, 101, 4))).toBe(true);
  });

  it('does not let timestamp deduplication hide a different non-qualifying reading', () => {
    const streak = createArrivalStreak();
    streak.update(stop, sample(good, 100, 1));
    streak.update(stop, sample(atDistance(25, 150), 100, 2));
    expect(streak.update(stop, sample(good, 101, 3))).toBe(false);
    expect(streak.update(stop, sample(good, 102, 4))).toBe(true);
  });

  it('rejects a duplicate that returns after another same-timestamp reading', () => {
    const streak = createArrivalStreak();
    streak.update(stop, sample(good, 100, 1));
    streak.update(stop, sample(atDistance(25, 150), 100, 2));
    streak.update(stop, sample(good, 100, 3));
    expect(streak.update(stop, sample(good, 101, 4))).toBe(false);
    expect(streak.update(stop, sample(good, 102, 5))).toBe(true);
  });

  it('starts a fresh streak after reset', () => {
    const streak = createArrivalStreak();
    streak.update(stop, sample(good, 1));
    streak.reset();
    expect(streak.update(stop, sample(good, 2))).toBe(false);
    expect(streak.update(stop, sample(good, 3))).toBe(true);
  });

  it('triggers exactly once until reset', () => {
    const streak = createArrivalStreak();
    streak.update(stop, sample(good, 1));
    expect(streak.update(stop, sample(good, 2))).toBe(true);
    expect(streak.update(stop, sample(good, 3))).toBe(false);
  });
});
