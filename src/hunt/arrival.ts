import { distanceMeters } from './geo';
import type { LocationSample } from './location';
import type { Stop } from './types';

export const ARRIVAL_ACCURACY_M = 50;
export const DEFAULT_ARRIVAL_RADIUS_M = 50;

type ArrivalStop = Pick<Stop, 'lat' | 'lng' | 'radiusM'>;

/** Only the latest raw reading qualifies; the Pointer's retained reading is not evidence. */
export function qualifiesForArrival(reading: LocationSample['reading'], stop: ArrivalStop): boolean {
  if (
    !reading ||
    !Number.isFinite(reading.lat) ||
    !Number.isFinite(reading.lng) ||
    !Number.isFinite(reading.accuracyM) ||
    reading.accuracyM < 0 ||
    reading.accuracyM > ARRIVAL_ACCURACY_M
  ) {
    return false;
  }

  const radiusM = stop.radiusM ?? DEFAULT_ARRIVAL_RADIUS_M;
  if (!Number.isFinite(radiusM) || radiusM < 0) return false;

  const distanceM = distanceMeters(reading, stop);
  return Number.isFinite(distanceM) && distanceM <= radiusM;
}

export type ArrivalStreak = {
  /** Returns true only for the reading that completes two consecutive qualifying fixes. */
  update: (stop: ArrivalStop, sample: LocationSample | null) => boolean;
  /** Start a fresh acquisition lifecycle (Stop change, Refresh, resume or unmount). */
  reset: () => void;
};

function sameReading(a: LocationSample['reading'], b: LocationSample['reading']): boolean {
  if (a === null || b === null) return a === b;
  return a.lat === b.lat && a.lng === b.lng && a.accuracyM === b.accuracyM;
}

/**
 * Counts distinct tracker readings, not snapshot notifications. Repeated copies
 * of one fix and older timestamps are ignored without changing the streak.
 */
export function createArrivalStreak(): ArrivalStreak {
  let qualifying = 0;
  let lastSequence = -1;
  let lastTimestamp = -Infinity;
  const seenReadings = new Map<number, LocationSample['reading'][]>();
  let arrived = false;

  return {
    update(stop, sample) {
      if (arrived) return false;
      if (!sample) {
        qualifying = 0;
        return false;
      }
      if (sample.sequence <= lastSequence || sample.timestamp < lastTimestamp) return false;
      const atSameTimestamp = seenReadings.get(sample.timestamp);
      if (atSameTimestamp?.some((reading) => sameReading(reading, sample.reading))) return false;

      lastSequence = sample.sequence;
      lastTimestamp = sample.timestamp;
      if (atSameTimestamp) atSameTimestamp.push(sample.reading);
      else seenReadings.set(sample.timestamp, [sample.reading]);
      if (!qualifiesForArrival(sample.reading, stop)) {
        qualifying = 0;
        return false;
      }

      qualifying += 1;
      if (qualifying < 2) return false;

      arrived = true;
      return true;
    },

    reset() {
      qualifying = 0;
      lastSequence = -1;
      lastTimestamp = -Infinity;
      seenReadings.clear();
      arrived = false;
    },
  };
}
