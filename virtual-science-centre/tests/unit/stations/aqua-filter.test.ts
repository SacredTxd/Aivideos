import { describe, expect, it } from 'vitest';
import { AQUA_FILTER, station } from '../../../src/stations/data/aqua/aqua-filter';
import { AquaFilterModel, after, isClean, isSafe, lookWords, mg, nitrateFrom, nitrify, reading, settle, start, type Medium } from '../../../src/stations/sims/aqua/aqua-filter.model';

/** A model with these layers poured in, one after the other, and the valve opened until water has run through. */
function ran(order: Medium[]): AquaFilterModel {
  const m = new AquaFilterModel();
  for (const l of order) {
    expect(m.pour(l)).toBe(true);
    m.update(AQUA_FILTER.pourSeconds + 0.1);
  }
  m.setValve(1);
  m.update(AQUA_FILTER.washSeconds);
  m.update(AQUA_FILTER.runSeconds);
  expect(m.through).toBe(true);
  return m;
}

describe('filter column: the layers', () => {
  it('what lies below the gravel is washed out, and nothing holds without gravel', () => {
    expect(settle(['sand', 'gravel', 'carbon'])).toEqual({ kept: ['gravel', 'carbon'], lost: ['sand'], turned: false });
    expect(settle(['sand', 'carbon'])).toEqual({ kept: [], lost: ['sand', 'carbon'], turned: false });
  });
  it('the first wash sorts sand below carbon in whatever order they went in', () => {
    expect(settle(['gravel', 'sand', 'carbon'])).toEqual({ kept: ['gravel', 'sand', 'carbon'], lost: [], turned: false });
    expect(settle(['gravel', 'carbon', 'sand'])).toEqual({ kept: ['gravel', 'sand', 'carbon'], lost: [], turned: true });
  });
  it('sand takes out the bits, carbon the colour, and ammonia goes through all of it', () => {
    expect(lookWords(after(['gravel']))).toBe('cloudy, yellow');
    expect(lookWords(after(['gravel', 'sand']))).toBe('clear, yellow');
    expect(lookWords(after(['gravel', 'carbon']))).toBe('a little cloudy, colourless');
    expect(lookWords(after(['gravel', 'sand', 'carbon']))).toBe('clear, colourless');
    const m = ran(['gravel', 'sand', 'carbon']);
    const [a, b] = [m.sample('tank')!, m.sample('filter')!];
    expect(isClean(a.look)).toBe(false);
    expect(isClean(b.look)).toBe(true);
    expect(reading(a.n, 'ammonia')).toBe('1.7');
    expect(reading(b.n, 'ammonia')).toBe('1.7');
  });
  it('a layer can be added when the valve is shut', () => {
    const m = ran(['gravel', 'carbon']);
    expect(m.pour('sand')).toBe(false);
    m.setValve(0);
    expect(m.pour('sand')).toBe(true);
    m.update(2);
    m.setValve(1);
    m.update(3);
    m.update(3);
    expect(m.stack).toEqual(['gravel', 'sand', 'carbon']);
  });
  it('no water comes out of the later taps before it has run through', () => {
    const m = new AquaFilterModel();
    expect(m.sample('filter')).toBeNull();
    expect(m.sample('living')).toBeNull();
    expect(m.sample('tank')).not.toBeNull();
  });
});

describe('living filter', () => {
  it('ammonia becomes nitrite and then nitrate, and no nitrogen is lost', () => {
    let n = start();
    let top = 0;
    for (let i = 0; i < 400; i++) {
      n = nitrify(n, 0.05);
      top = Math.max(top, n.nitrite);
      expect(n.ammonia + n.nitrite + n.nitrate).toBeCloseTo(AQUA_FILTER.ammonia, 12);
    }
    expect(top).toBeGreaterThan(0.3 * AQUA_FILTER.ammonia);
    expect(isSafe(n)).toBe(true);
    // 0.0001 mol/dm³: 1.7 mg of ammonia in 1 dm³ gives 6.2 mg of nitrate ions
    expect(mg(start(), 'ammonia')).toBeCloseTo(1.7, 9);
    expect(reading(n, 'nitrate')).toBe('6.2');
  });
  it('works only with water, wheels and air', () => {
    for (const [basket, air, works] of [[false, false, false], [true, false, false], [false, true, false], [true, true, true]] as const) {
      const m = ran(['gravel', 'sand', 'carbon']);
      m.setBasket(basket);
      m.air = air;
      for (let i = 0; i < 300; i++) m.update(0.05);
      expect(isSafe(m.n)).toBe(works);
      if (!works) expect(reading(m.n, 'ammonia')).toBe('1.7');
    }
    const dry = new AquaFilterModel();
    dry.setBasket(true);
    dry.air = true;
    dry.update(20);
    expect(reading(dry.n, 'ammonia')).toBe('1.7');
  });
  it('is solved by the three samples, not by the plant alone', () => {
    const m = ran(['gravel', 'sand', 'carbon']);
    m.sample('tank');
    m.sample('filter');
    m.sample('living');
    expect(m.solved).toBe(false);
    m.setBasket(true);
    m.air = true;
    for (let i = 0; i < 300; i++) m.update(0.05);
    expect(m.solved).toBe(false);
    m.sample('living');
    expect(m.solved).toBe(true);
  });
});

describe('aqua-filter: the numbers in the checks', () => {
  it('3.4 g of ammonia gives 12.4 g of nitrate ions', () => {
    const q = station.checks[1];
    if (q.kind !== 'number') throw new Error('expected a number');
    expect(14 + 3 * 1).toBe(AQUA_FILTER.molar.ammonia);
    expect(14 + 3 * 16).toBe(AQUA_FILTER.molar.nitrate);
    expect(14 + 2 * 16).toBe(AQUA_FILTER.molar.nitrite);
    expect(AQUA_FILTER.checkAmmonia / AQUA_FILTER.molar.ammonia).toBeCloseTo(0.2, 9);
    expect(q.answer).toBeCloseTo(nitrateFrom(AQUA_FILTER.checkAmmonia), 9);
  });
});
