import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-dark-matter';
import { G, GalaxyModel, haloInside, MARKS, MEASURED, neededInside, NEEDED, orbit, reach, RIM, seenInside, VISIBLE, WEIGHTS } from '../../../src/stations/sims/camp/camp-dark-matter.model';

const text = station.explain.join(' ');

describe('the model galaxy', () => {
  it('uses the right constant', () => {
    // G = 6.674e-11 N m²/kg², solar mass 1.98841e30 kg, kiloparsec 3.08568e19 m, km²/s²
    expect((6.6743e-11 * 1.98841e30) / 3.08568e19 / 1e6).toBeCloseTo(G, 9);
    // 100 000 light years in kiloparsecs
    expect(100000 / 3261.56).toBeCloseTo(30.66, 2);
  });
  it('can hold only 92 km/s at the rim with what we see, and 225 with five times as much dark matter', () => {
    expect(Math.round(orbit(RIM, 0))).toBe(92);
    expect(orbit(RIM, NEEDED)).toBeCloseTo(MEASURED, 6);
    expect((225 / 92) ** 2).toBeCloseTo(5.98, 2);
    expect(neededInside(RIM)).toBeCloseTo(6, 1);
    // by hand: v² = G M / r
    expect(Math.sqrt((4.30091e-6 * VISIBLE) / 30.66)).toBeCloseTo(91.7, 0);
    expect([1, 2, 3, 4, 5, 6].map((n) => Math.round(orbit(RIM, n)))).toEqual([130, 159, 184, 205, 225, 243]);
  });
  it('has the measured speed at every distance with five weights, and slower expected speeds farther out', () => {
    for (let r = 10; r <= RIM; r += 5) expect(orbit(r, NEEDED)).toBeCloseTo(MEASURED, 6);
    const seen = MARKS.map((r) => orbit(r, 0));
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeLessThan(seen[i - 1]);
    // near the middle what we see is almost enough
    expect(seen[0]).toBeGreaterThan(0.95 * MEASURED);
  });
  it('has mass that only grows outwards', () => {
    for (let r = 10; r < RIM; r += 1) {
      expect(seenInside(r + 1)).toBeGreaterThan(seenInside(r));
      expect(haloInside(r + 1)).toBeGreaterThan(haloInside(r));
      expect(haloInside(r)).toBeGreaterThan(0);
    }
    expect(seenInside(RIM)).toBeCloseTo(1, 3);
    expect(haloInside(RIM)).toBeCloseTo(1, 1);
  });
});

describe('what becomes of the stars', () => {
  it('lets the rim fly off with up to one weight, swing with three or four, and keep its circle with five', () => {
    expect(reach(RIM, 0)).toBeNull();
    expect(reach(RIM, 1)).toBeNull();
    expect(reach(RIM, 2)).toBeNull();
    expect(reach(RIM, 3)!).toBeGreaterThan(2);
    expect(reach(RIM, 4)!).toBeCloseTo(1.5, 1);
    expect(reach(RIM, NEEDED)!).toBeCloseTo(1, 6);
    expect(reach(RIM, 6)!).toBeLessThan(0.8);
    // the innermost stars of the disc stay even without dark matter
    expect(reach(10, 0)!).toBeLessThan(1.2);
    expect(reach(20, 0)).not.toBe(1);
  });
  it('follows the energy of an orbit', () => {
    // a star that starts square to its radius r at speed v round a mass with circular speed c: check that energy and
    // angular momentum are the same at the far end
    const c = orbit(RIM, 4);
    const far = reach(RIM, 4)!;
    const v2 = MEASURED / far;
    expect(MEASURED ** 2 / 2 - c ** 2).toBeCloseTo(v2 ** 2 / 2 - c ** 2 / far, 6);
  });
});

describe('the station', () => {
  it('needs four measurements and exactly five weights for a while', () => {
    const m = new GalaxyModel();
    expect(m.hang(0, true)).toBe(false);
    expect(m.slide(8)).toBe(false);
    expect(m.slide(25)).toBe(true);
    expect([...m.measured]).toEqual([10, 20]);
    m.slide(100);
    expect(m.step).toBe('hold');
    for (let i = 0; i < 6; i++) m.hang(i, true);
    m.tick(5);
    expect(m.solved).toBe(false);
    m.hang(5, false);
    m.tick(1);
    expect(m.solved).toBe(false);
    m.tick(2);
    expect(m.solved).toBe(true);
    expect(WEIGHTS).toBeGreaterThan(NEEDED);
  });
  it('gives the numbers of the text', () => {
    for (const s of ['225 km/s', '92 km/s', '(225 ÷ 92)² is about 6', '5 % is ordinary matter', '27 % is dark matter', '68 % is dark energy']) expect(text).toContain(s);
    expect(5 + 27 + 68).toBe(100);
    expect(26.6 / 4.9).toBeCloseTo(5.4, 1);
    expect(3 ** 2).toBe(9);
  });
});
