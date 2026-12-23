import { describe, expect, it } from 'vitest';
import { optionOrder } from '../../src/stations/order';
import { loadStations } from '../../src/stations/registry';

describe('the order a check shows its options in', () => {
  it('is a rearrangement of the options, and the same every time', () => {
    for (const n of [2, 3, 4, 5]) {
      const order = optionOrder('plane-seesaw', 1, n);
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, k) => k));
      expect(optionOrder('plane-seesaw', 1, n)).toEqual(order);
    }
  });

  it('differs from check to check', () => {
    const seen = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => optionOrder(id, 0, 4).join('')));
    expect(seen.size).toBeGreaterThan(3);
  });

  it('spreads the right answers over the places: none holds more than 4 in 10 of them', () => {
    const places = [0, 0, 0, 0, 0];
    let total = 0;
    for (const s of loadStations()) {
      s.checks.forEach((c, i) => {
        if (c.kind !== 'mcq') return;
        places[optionOrder(s.id, i, c.options.length).indexOf(c.answer)]++;
        total++;
      });
    }
    expect(total).toBeGreaterThan(60);
    for (const n of places) expect(n / total).toBeLessThan(0.4);
    // as written in the station files, the right option is the first one for about half of the checks
    expect(places[0] / total).toBeLessThan(0.35);
  });
});
