import { describe, expect, it } from 'vitest';
import { AREA, station } from '../../../src/stations/data/body/body-villi';
import { absorbedBy, FOODS, GOES, PASSING, percentOf, surfaceOf, times, VilliModel } from '../../../src/stations/sims/body/body-villi.model';

/** pour the meal on the wall as it stands, and let it pass */
const meal = (m: VilliModel): void => {
  expect(m.pour()).toBe(true);
  for (let t = 0; t < PASSING + 0.2; t += 0.05) m.update(0.05);
};

describe('the surface of the wall', () => {
  it('grows by 1.6, 6.5 and 13 times, 135.2 times in all', () => {
    expect([0, 1, 2, 3].map(surfaceOf).map((a) => +a.toFixed(4))).toEqual([1, 1.6, 10.4, 135.2]);
    const [number] = station.checks;
    expect(number.kind === 'number' && number.answer).toBeCloseTo(AREA.folds * AREA.villi * AREA.microvilli, 6);
    // the numbers in the question are the ones of the model
    for (const n of [AREA.folds, AREA.villi, AREA.microvilli]) expect(number.prompt).toContain(String(n));
  });
  it('gives about 30 m² for a tube 2.91 m long and 2.5 cm across', () => {
    const area = Math.PI * 0.025 * 2.91 * surfaceOf(3);
    expect(area).toBeGreaterThan(29);
    expect(area).toBeLessThan(32);
    expect(station.explain.join(' ')).toContain('30 m²');
  });
  it('is written with one decimal place below 100', () => expect([1, 1.6, 10.4, 135.2].map(times)).toEqual(['1', '1.6', '10.4', '135']));
});

describe('what a wall absorbs', () => {
  it('is 2, 3, 19 and 93 particles in a hundred', () => expect([0, 1, 2, 3].map(percentOf)).toEqual([2, 3, 19, 93]));
  it('is the surface times as much for a small surface, and never the whole meal', () => {
    expect(absorbedBy(1) / absorbedBy(0)).toBeCloseTo(1.6, 1);
    expect(absorbedBy(3)).toBeLessThan(1);
    // the same as 1 - e^(-kA)
    expect(absorbedBy(2)).toBeCloseTo(1 - Math.exp(Math.log(1 - AREA.flat) * 10.4), 9);
  });
});

describe('the experiment', () => {
  it('needs a meal on every wall before the next step is built', () => {
    const m = new VilliModel();
    expect(m.build()).toBe(false);
    for (let i = 0; i < 4; i++) {
      expect(m.stage).toBe(i);
      meal(m);
      expect(m.results[i]).toBe(percentOf(i));
      expect(m.pour()).toBe(false);
      expect(m.build()).toBe(i < 3);
    }
    expect(m.allPoured).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('counts up while the meal passes', () => {
    const m = new VilliModel();
    m.pour();
    m.update(PASSING / 2);
    expect(m.absorbed).toBeCloseTo(1, 6);
    expect(m.build()).toBe(false);
  });
  it('sends glucose and amino acids into the capillaries and fats into the lacteal', () => {
    expect(GOES).toEqual({ glucose: 'capillary', amino: 'capillary', fat: 'lacteal' });
    const m = new VilliModel();
    expect(m.put('glucose', 'capillary')).toBe(false); // not before the four meals
    for (let i = 0; i < 4; i++) {
      meal(m);
      m.build();
    }
    expect(m.put('glucose', 'lacteal')).toBe(false);
    expect(m.wrong).toBe('glucose');
    for (const f of FOODS) expect(m.put(f, GOES[f])).toBe(true);
    expect(m.wrong).toBeNull();
    expect(m.solved).toBe(true);
  });
  it('the right answer about fats names the lacteal', () => {
    const c = station.checks[1];
    expect(c.kind === 'mcq' && c.options[c.answer]).toMatch(/lacteal/);
  });
});
