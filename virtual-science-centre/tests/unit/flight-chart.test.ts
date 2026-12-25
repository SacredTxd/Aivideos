// The axes of the graphs that draw themselves in the skydive and the balloon flight.
import { describe, expect, it } from 'vitest';
import { apart, rangeFor, stepFor, stepOn, timeEnd } from '../../src/minigames/flight/chart';

describe('the axes', () => {
  it('step by 1, 2 or 5 times a power of ten', () => {
    expect(stepFor(60, 4)).toBe(20);
    expect(stepFor(20, 5)).toBe(5);
    expect(stepFor(2500, 4)).toBe(1000);
    expect(stepFor(6, 6)).toBe(1);
  });
  it('an upright axis has at least two numbers, however low its pane', () => {
    // the balloon's velocity on a small phone: steps of 5 would leave the zero alone
    expect(stepOn(-4.6, 2.4, 2)).toBe(2);
    expect(stepOn(27_300, 32_400, 2)).toBe(2000);
    // where two fit already, nothing changes
    expect(stepOn(0, 60, 4)).toBe(20);
    expect(stepOn(0, 2500, 2)).toBe(2000);
    for (let low = -9.7; low < 9; low += 0.37)
      for (const span of [0.8, 3.1, 7, 26, 410]) {
        const s = stepOn(low, low + span, 2);
        expect(Math.floor((low + span) / s + 1e-6) - Math.ceil(low / s - 1e-6), `${low} to ${low + span}`).toBeGreaterThanOrEqual(1);
      }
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
  it('the letters over the bands never touch, stay in their order and move no farther than they must', () => {
    expect(apart([10, 60, 120], 20, 0, 200)).toEqual([10, 60, 120]);
    // three short bands at the start, as in a dive with a long glide after it
    expect(apart([4, 14, 27, 160], 20, 5, 200)).toEqual([5, 25, 45, 160]);
    // and pushed back from the far end
    expect(apart([150, 190, 199], 20, 0, 200)).toEqual([150, 180, 200]);
  });
});
