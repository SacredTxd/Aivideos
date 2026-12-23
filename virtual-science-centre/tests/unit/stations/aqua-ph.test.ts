import { describe, expect, it } from 'vitest';
import { AQUA_PH, station } from '../../../src/stations/data/aqua/aqua-ph';
import { AquaPhModel, DROPS, carbonAt, clockWords, co2Of, indicator, nearest, phOf, purePh, timesH } from '../../../src/stations/sims/aqua/aqua-ph.model';

/** Take a sample, add the drops and match it. */
function read(m: AquaPhModel): number {
  const s = m.dip()!;
  for (let i = 0; i < DROPS; i++) expect(m.drop()).toBe(true);
  expect(m.match(nearest(s.pH))).toBe(0);
  return s.read!;
}

describe('sea water', () => {
  it('more dissolved carbon dioxide means a lower pH', () => {
    let last = 9;
    for (let c = 2.1e-3; c < 2.7e-3; c += 1e-4) {
      expect(phOf(c)).toBeLessThan(last);
      last = phOf(c);
    }
    expect(phOf(carbonAt(8.2))).toBeCloseTo(8.2, 6);
    expect(co2Of(carbonAt(7.8))).toBeGreaterThan(2.5 * co2Of(carbonAt(8.2)));
  });
  it('in balance with the air it is a little above pH 8, as in the text', () => {
    let [a, b] = [7, 9];
    for (let i = 0; i < 40; i++) {
      const p = (a + b) / 2;
      if (co2Of(carbonAt(p)) > AQUA_PH.balance) a = p;
      else b = p;
    }
    expect(a).toBeGreaterThan(8);
    expect(a).toBeLessThan(8.2);
  });
});

describe('a night in the tank', () => {
  it('the pH falls from 8.2 at 7 pm to 7.8 at 7 am and is back at 7 pm', () => {
    const m = new AquaPhModel();
    expect(clockWords(m.t)).toBe('7 pm');
    const before = m.carbon;
    m.run(m.toChange);
    expect(clockWords(m.t)).toBe('7 am');
    expect(m.pH).toBeGreaterThan(7.75);
    expect(m.pH).toBeLessThan(7.85);
    // still alkaline
    expect(m.pH).toBeGreaterThan(7);
    // the same carbon dioxide in pure water would give about pH 5
    expect(purePh(m.carbon - before)).toBeCloseTo(5, 1);
    m.run(m.toChange);
    expect(clockWords(m.t)).toBe('7 pm');
    expect(m.pH).toBeCloseTo(8.2, 1);
  });
  it('the steps of the clock do not matter', () => {
    const [a, b] = [new AquaPhModel(), new AquaPhModel()];
    a.run(12);
    for (let i = 0; i < 120; i++) b.run(0.1);
    expect(b.pH).toBeCloseTo(a.pH, 3);
    expect(b.night!.morning).toBeCloseTo(a.night!.morning, 3);
  });
  it('air keeps it between 8.0 and 8.4, half-open air does not', () => {
    for (const [air, good] of [[1, true], [0.5, false], [0, false]] as const) {
      const m = new AquaPhModel();
      m.run(12);
      m.air = air;
      m.run(24);
      expect(m.night!.good).toBe(good);
    }
  });
  it('the night lamp works for a night, but by the next evening the pH is too high', () => {
    const m = new AquaPhModel();
    m.run(12);
    m.nightLamp = true;
    m.run(24);
    expect(m.night!.good).toBe(true);
    m.run(12);
    expect(m.pH).toBeGreaterThan(AQUA_PH.high);
    m.run(12);
    expect(m.night!.good).toBe(false);
    const both = new AquaPhModel();
    both.nightLamp = true;
    both.air = 1;
    both.run(60);
    expect(both.night!.good).toBe(true);
    expect(both.pH).toBeLessThan(AQUA_PH.high);
  });
});

describe('the indicator and the chart', () => {
  it('goes from yellow to purple, one step of the chart after the other', () => {
    const colours = AQUA_PH.chart.map(indicator);
    for (let i = 1; i < colours.length; i++) {
      expect(colours[i][0]).toBeLessThan(colours[i - 1][0]);
      expect(colours[i][2]).toBeGreaterThan(colours[i - 1][2]);
    }
  });
  it('a sample needs drops, and says on which side a wrong colour is', () => {
    const m = new AquaPhModel();
    const s = m.dip()!;
    expect(m.match(4)).toBeNull();
    for (let i = 0; i < DROPS; i++) m.drop();
    expect(m.drop()).toBe(false);
    expect(m.match(2)).toBe(1);
    expect(m.match(6)).toBe(-1);
    expect(s.read).toBeNull();
    expect(m.match(4)).toBe(0);
    expect(s.read).toBe(8.2);
  });
  it('the evening and the morning reading switch the meter on, whatever was sampled before', () => {
    const m = new AquaPhModel();
    m.run(5);
    for (let i = 0; i < 4; i++) expect(read(m)).toBe(8);
    expect(m.meter).toBe(false);
    m.run(7);
    expect(read(m)).toBe(7.8);
    m.run(12);
    expect(read(m)).toBe(8.2);
    expect(m.meter).toBe(true);
    expect(m.solved).toBe(false);
    m.air = 1;
    m.run(12);
    expect(m.solved).toBe(true);
  });
});

describe('aqua-ph: the numbers in the text and the checks', () => {
  it('H⁺ ions: 100 times from pH 8 to 6, about 2.5 times from 8.2 to 7.8, about a quarter more from 8.2 to 8.1', () => {
    const q = station.checks[1];
    if (q.kind !== 'number') throw new Error('expected a number');
    expect(q.answer).toBeCloseTo(timesH(6, 8), 9);
    expect(timesH(7.8, 8.2)).toBeCloseTo(2.51, 2);
    expect(timesH(8.1, 8.2)).toBeCloseTo(1.26, 2);
  });
  it('writes the time as on a clock', () => {
    expect([0, 7, 12, 19.5, 31].map(clockWords)).toEqual(['12 am', '7 am', '12 pm', '7.30 pm', '7 am']);
  });
});
