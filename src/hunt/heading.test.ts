import { describe, expect, it } from 'vitest';
import { arrowRotationDeg, headingFromOrientation } from './heading';

function orientation(
  fields: Partial<DeviceOrientationEvent> & { webkitCompassHeading?: number | null },
): DeviceOrientationEvent {
  return fields as unknown as DeviceOrientationEvent;
}

describe('headingFromOrientation', () => {
  it('uses webkitCompassHeading directly, including 0°', () => {
    expect(headingFromOrientation(orientation({ webkitCompassHeading: 0 }))).toBe(0);
    expect(headingFromOrientation(orientation({ webkitCompassHeading: 359 }))).toBe(359);
    expect(headingFromOrientation(orientation({ webkitCompassHeading: 360 }))).toBe(0);
    expect(headingFromOrientation(orientation({ webkitCompassHeading: -90 }))).toBe(270);
  });

  it('never uses relative alpha as a compass heading', () => {
    expect(headingFromOrientation(orientation({ alpha: 90, absolute: false }))).toBeNull();
    expect(headingFromOrientation(orientation({ alpha: 90 }))).toBeNull();
  });

  it('can convert an explicitly absolute alpha, which runs counter-clockwise', () => {
    expect(headingFromOrientation(orientation({ alpha: 90, absolute: true }))).toBe(270);
    expect(headingFromOrientation(orientation({ alpha: 0, absolute: true }))).toBe(0);
  });

  it('returns null when the event has no usable values', () => {
    expect(headingFromOrientation(orientation({}))).toBeNull();
    expect(headingFromOrientation(orientation({ alpha: Number.NaN, absolute: true }))).toBeNull();
  });
});

describe('arrowRotationDeg', () => {
  it('points up for a Stop due north when the screen faces north', () => {
    expect(arrowRotationDeg(0, 0, 0)).toBe(0);
  });

  it('points left for a Stop due north when the screen faces east', () => {
    expect(arrowRotationDeg(0, 90, 0)).toBe(270);
  });

  it('treats 0° as a real heading, not an empty value', () => {
    expect(arrowRotationDeg(90, 0, 0)).toBe(90);
  });

  it('handles the 359°/0° boundary without a full turn backwards', () => {
    expect(arrowRotationDeg(359, 0, 0)).toBe(359);
    expect(arrowRotationDeg(0, 359, 0)).toBe(1);
  });

  it('accounts for landscape rotation of the visible screen', () => {
    // Screen top points east, target is north: the arrow points left.
    expect(arrowRotationDeg(0, 0, 90)).toBe(270);
    // Screen top points west, target is north: the arrow points right.
    expect(arrowRotationDeg(0, 0, 270)).toBe(90);
  });

  it('normalizes a full turn back to 0', () => {
    expect(arrowRotationDeg(360, 0, 0)).toBe(0);
    expect(arrowRotationDeg(0, 0, 360)).toBe(0);
  });
});
