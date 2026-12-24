// The axes of the graphs that draw themselves in the skydive and the balloon flight.
import { describe, expect, it } from 'vitest';
import { rangeFor, stepFor, timeEnd } from '../../src/minigames/flight/chart';

describe('the axes', () => {
  it('step by 1, 2 or 5 times a power of ten', () => {
    expect(stepFor(60, 4)).toBe(20);
    expect(stepFor(20, 5)).toBe(5);
    expect(stepFor(2500, 4)).toBe(1000);
    expect(stepFor(6, 6)).toBe(1);
  });
  it('the time axis always reaches past the present', () => {
    for (let t = 0; t < 400; t += 0.7) expect(timeEnd(t)).toBeGreaterThan(t);
    expect(timeEnd(3)).toBe(20);
    expect(timeEnd(3, 40)).toBe(40);
  });
  it('take in everything that was measured, in whole steps, and never shrink below the least', () => {
    expect(rangeFor([0, 60], 0, 49.9)).toEqual([0, 60]);
    const [low, high] = rangeFor([-3, 3], -7.3, 2.6);
    expect(low).toBeLessThanOrEqual(-7.3);
    expect(high).toBe(3);
    const [, top] = rangeFor([0, 1000], 0, 2260);
    expect(top).toBeGreaterThanOrEqual(2260);
  });
});
