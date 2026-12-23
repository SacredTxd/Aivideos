import { describe, expect, it } from 'vitest';
import { AQUA_MINERALS as M, station } from '../../../src/stations/data/aqua/aqua-minerals';
import { AquaMineralsModel, REAGENTS, SALTS_PER_DM3, TESTS, densityOf, inOneDm3, massToAdd, rise, saltFor, shown, volumeOf } from '../../../src/stations/sims/aqua/aqua-minerals.model';
import { wording } from '../../../src/stations/sims/chem/chem-ion-tests.model';

/** The cylinder with this much salt weighed, tipped in, stirred until it is gone, and the reading of the hydrometer. */
function made(grams: number): AquaMineralsModel {
  const m = new AquaMineralsModel();
  m.addSalt(grams);
  expect(m.tip()).toBe(true);
  for (let i = 0; i < 100; i++) m.stir(1, 0.05);
  expect(m.solid).toBe(0);
  m.float();
  return m;
}

describe('making sea water', () => {
  it('35 g in every kg is 35.9 g in every dm³, and 71.8 g for the 2.0 dm³ cylinder', () => {
    expect(SALTS_PER_DM3).toBeCloseTo(35.875, 9);
    expect(SALTS_PER_DM3.toFixed(1)).toBe('35.9');
    expect(saltFor(M.jug)).toBeCloseTo(71.75, 9);
    expect(35.9 * 2).toBeCloseTo(71.8, 9);
  });
  it('the hydrometer shows 1.025 for the right mass and tells too little from too much', () => {
    expect(shown(densityOf(0))).toBe('0.998');
    expect(shown(densityOf(SALTS_PER_DM3))).toBe('1.025');
    expect(made(71.8).salted).toBe(true);
    expect(made(72).salted).toBe(true);
    expect(made(69)).toMatchObject({ salted: false, reading: '1.024' });
    expect(made(80)).toMatchObject({ salted: false, reading: '1.028' });
  });
  it('floats higher in salt water, by a few centimetres', () => {
    const up = rise(1.025) - rise(0.998);
    expect(up).toBeGreaterThan(0.02);
    expect(up).toBeLessThan(0.06);
  });
  it('undissolved salt does not count, and more can be added', () => {
    const m = new AquaMineralsModel();
    m.addSalt(60);
    m.tip();
    expect(m.float()).toBe('0.998');
    for (let i = 0; i < 100; i++) m.stir(1, 0.05);
    m.addSalt(12);
    m.tip();
    for (let i = 0; i < 100; i++) m.stir(1, 0.05);
    expect(m.float()).toBe('1.025');
    m.emptyJug();
    expect(m.float()).toBe('0.998');
  });
  it('the ions on the screen: grams in 1 kg times the density', () => {
    expect((['chloride', 'sodium', 'sulfate', 'magnesium'] as const).map((i) => inOneDm3(i).toFixed(1))).toEqual(['19.8', '11.0', '2.8', '1.3']);
    expect(inOneDm3('calcium').toFixed(2)).toBe('0.42');
    expect(inOneDm3('potassium').toFixed(2)).toBe('0.41');
    const sum = Object.values(M.ions).reduce((a, b) => a + b, 0);
    expect(sum).toBeGreaterThan(34.7);
    expect(sum).toBeLessThan(M.perKg);
  });
});

describe('testing the top-up solution', () => {
  it('uses the same words for calcium as the wet laboratory', () => {
    expect(TESTS.naoh.precipitate).toBe(true);
    expect(wording('calcium', 'naoh')).toMatch(/white precipitate/);
    expect(wording('calcium', 'naoh')).toMatch(/insoluble in excess/);
    expect(TESTS.ammonia.precipitate).toBe(false);
    expect(wording('calcium', 'ammonia')).toMatch(/no precipitate/);
  });
  it('the tests for anions need acid, the tests for cations must not have it', () => {
    const m = new AquaMineralsModel();
    expect(m.test('naoh', 2)).toBe('plain');
    expect(m.test('silver', 0)).toBe('acid');
    expect(m.test('naoh', 0)).toBe(true);
    expect(m.test('ammonia', 0)).toBe('used');
    expect(m.test('naoh', 1)).toBe('done');
    // the button finds a fitting tube for each of the others
    for (let n = m.nextTest; n; n = m.nextTest) expect(m.test(n.r, n.i)).toBe(true);
    expect(m.tested).toBe(true);
    expect([...m.tubes].sort()).toEqual([...REAGENTS].sort());
  });
});

describe('dosing calcium', () => {
  it('the reef tank needs 120 g, which is 3.0 dm³ of the solution', () => {
    expect(massToAdd(M.tank, M.now, M.wanted)).toBeCloseTo(120, 9);
    expect(volumeOf(120, M.stock)).toBe(3);
    // 1.0 mol/dm³ of calcium chloride: 40 g of calcium ions in 1 dm³
    expect(M.stock).toBe(40);
  });
  it('is right at 3 dm³, not before and not after, and only once the solution is known', () => {
    const m = made(71.8);
    m.dose(3);
    expect(m.dosed).toBe(0);
    for (let n = m.nextTest; n; n = m.nextTest) m.test(n.r, n.i);
    const settle = (): void => {
      for (let i = 0; i < 200; i++) m.update(0.05);
    };
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      m.dose(1);
      expect(m.solved).toBe(false);
      settle();
      seen.push(m.calcium.toFixed(2));
      expect(m.solved).toBe(i === 2);
    }
    expect(seen).toEqual(['0.38', '0.40', '0.42', '0.44']);
    m.undo();
    expect(m.calcium).toBe(M.now);
  });
  it('check: 500 dm³ from 0.38 to 0.42 g/dm³ needs 20 g', () => {
    const q = station.checks[0];
    if (q.kind !== 'number') throw new Error('expected a number');
    expect(q.answer).toBeCloseTo(massToAdd(M.check.tank, M.check.from, M.check.to), 9);
  });
});
