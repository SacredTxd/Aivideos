import { describe, expect, it } from 'vitest';
import { heightAt, INWARDS, OMEGA, pushAt, RIDE, SPEED, WheelRun } from '../../src/world/fair/bigwheel.model';
import { BIG_WHEEL } from '../../src/world/fair/layout';

describe('the big wheel', () => {
  it('a 50 kg student weighs 500 N; the seat pushes with 462 N at the top and 538 N at the bottom', () => {
    expect(OMEGA).toBeCloseTo(0.262, 3);
    expect(SPEED).toBeCloseTo(2.88, 2);
    expect(INWARDS).toBeCloseTo(0.754, 3);
    expect(pushAt(0)).toBeCloseTo(538, 0);
    expect(pushAt(Math.PI)).toBeCloseTo(462, 0);
    expect(pushAt(Math.PI / 2)).toBeCloseTo(500, 6);
    expect(heightAt(Math.PI)).toBe(2 * BIG_WHEEL.radius);
  });
  it('a ride goes twice round, starts and ends at rest at the bottom, and never jumps', () => {
    const r = new WheelRun();
    let [last, tops, top] = [0, 0, 0];
    while (!r.done) {
      r.step(1 / 60);
      expect(r.angle - last).toBeGreaterThanOrEqual(-1e-9);
      expect(r.angle - last).toBeLessThan((OMEGA / 60) * 1.05);
      if (Math.floor((r.angle + Math.PI) / (2 * Math.PI)) > tops) tops++;
      top = Math.max(top, r.height);
      last = r.angle;
    }
    expect(r.angle).toBeCloseTo(RIDE.turns * 2 * Math.PI, 6);
    expect(r.omega).toBeCloseTo(0, 6);
    expect(tops).toBe(2);
    expect(top).toBeCloseTo(22, 1);
    expect(r.length).toBeCloseTo(52, 6);
  });
  it('the cabins clear the ground', () => {
    // a cabin's floor hangs 2.05 m under the rims
    expect(BIG_WHEEL.hub - BIG_WHEEL.radius - 2.05).toBeGreaterThan(0.2);
  });
});
