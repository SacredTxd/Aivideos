import { describe, expect, it } from 'vitest';
import { area, HOLDS, ORDERS, PopcornModel, SHEETS, size, value, volume } from '../../../src/stations/sims/dome/dome-popcorn.model';

describe('the boxes', () => {
  it.each(ORDERS.map((o) => [o.id, o] as const))('%s: the best place is a step of the slider, and no other place is as good', (_, o) => {
    expect((o.best - o.min) / o.step).toBeCloseTo(Math.round((o.best - o.min) / o.step), 9);
    const s = o.card ? 1 : -1;
    for (let x = o.min; x <= o.max + 1e-9; x += 0.05) if (Math.abs(x - o.best) > 0.01) expect(s * value(o, x)).toBeLessThan(s * value(o, o.best));
    for (const v of size(o, o.max)) expect(v).toBeGreaterThan(0);
    expect(o.from).not.toBe(o.best);
  });
  it('the numbers of the explanation', () => {
    expect(volume(30, 30, 5)).toBe(2000);
    expect(volume(48, 30, 6)).toBe(3888);
    expect(size(ORDERS[1], 6)).toEqual([36, 18, 6]);
    expect(area(20)).toBe(1200);
    expect(size(ORDERS[2], 20)).toEqual([20, 20, HOLDS / 400]);
    for (const x of [1, 3, 7.5]) {
      expect(4 * x ** 3 - 120 * x ** 2 + 900 * x).toBeCloseTo(volume(30, 30, x), 6);
      expect(4 * x ** 3 - 156 * x ** 2 + 1440 * x).toBeCloseTo(volume(48, 30, x), 6);
      expect(12 * x * x - 240 * x + 900).toBeCloseTo(12 * (x - 5) * (x - 15), 6);
      expect(12 * x * x - 312 * x + 1440).toBeCloseTo(12 * (x - 6) * (x - 20), 6);
      // the gradient, measured
      const h = 1e-4;
      expect((volume(30, 30, x + h) - volume(30, 30, x - h)) / (2 * h)).toBeCloseTo(12 * (x - 5) * (x - 15), 3);
      expect((area(x + h) - area(x - h)) / (2 * h)).toBeCloseTo(2 * x - 16000 / x ** 2, 2);
    }
    expect(24 * 5 - 240).toBe(-120);
  });
  it('the check: 12 cm by 12 cm', () => {
    let best = 0;
    for (let x = 0; x <= 6; x += 0.001) best = Math.max(best, volume(12, 12, x));
    expect(best).toBeCloseTo(128, 3);
    expect(volume(12, 12, 2)).toBe(128);
  });
});

describe('the stand', () => {
  it('is done when both cards were folded in the best way, and never runs out of card', () => {
    const m = new PopcornModel();
    for (let i = 0; i < SHEETS + 2; i++) {
      m.set(1 + i);
      if (1 + i === 5) continue;
      expect(m.make()).toBe(true);
      expect(m.make()).toBe(false);
    }
    expect(m.packs).toBe(1);
    expect(m.best).toEqual({ x: 6, v: 1944 });
    m.set(5);
    m.make();
    expect([m.done[0], m.solved]).toEqual([true, false]);
    m.begin(1);
    m.set(6);
    m.make();
    expect(m.solved).toBe(true);
    m.begin(2);
    m.make();
    m.set(20);
    m.make();
    expect(m.best!.v).toBe(1200);
  });
});
