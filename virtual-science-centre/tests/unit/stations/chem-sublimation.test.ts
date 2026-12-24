import { describe, expect, it } from 'vitest';
import { SUBLIME as F, station } from '../../../src/stations/data/chem/chem-sublimation';
import { SublimationModel, percentGone, rateAt, vapourPressure } from '../../../src/stations/sims/chem/chem-sublimation.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: SublimationModel, seconds: number, until?: () => boolean): void => {
  for (let i = 0; i < Math.round(seconds * 50) && !until?.(); i++) m.update(0.02);
};
const lit = (): SublimationModel => {
  const m = new SublimationModel();
  expect(m.cover()).toBeNull();
  expect(m.plug()).toBeNull();
  expect(m.light(true)).toBeNull();
  return m;
};
/** Under the dish until 108 °C, away until 85 °C, and so on. */
const gently = (m: SublimationModel): void => {
  for (let i = 0; i < 40 && m.step === 'heat'; i++) {
    m.move(1);
    run(m, 30, () => m.temp > 108 || m.empty);
    m.move(0);
    run(m, 30, () => m.temp < 85 || m.empty);
  }
};

describe('sublimation', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('How do you get iodine out of a mixture with sand?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('says that iodine has a melting point, and that ammonium chloride decomposes instead of only subliming', () => {
    const text = station.explain.join(' ');
    expect(Math.round(F.triple.t)).toBe(114);
    expect(text).toContain('Iodine does have a melting point, 114 °C');
    expect(text).toMatch(/Ammonium chloride .* decomposes into two gases, ammonia and hydrogen chloride/);
    expect(text).toContain('fume cupboard');
  });

  it('works both checks', () => {
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    expect(percentGone(6, 4.5)).toBeCloseTo(c.answer, 12);
    expect(c.feedback).toContain('6.0 − 4.5 = 1.5 g');
    expect(markCheck(c, '25')).toBe(true);
    // the percentage of sand
    expect(markCheck(c, '75')).toBe(false);
    const d = station.checks[1];
    if (d.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(d.options[d.answer]).toBe('Naphthalene and sodium chloride');
  });

  it('gives iodine the vapour pressure that is published for its melting point, and less below it', () => {
    expect(vapourPressure(F.triple.t)).toBeCloseTo(12.1, 10);
    // about 6 kPa at 100 °C, and only about 40 Pa at 25 °C
    expect(vapourPressure(100)).toBeGreaterThan(5.5);
    expect(vapourPressure(100)).toBeLessThan(6.5);
    expect(vapourPressure(25)).toBeGreaterThan(0.03);
    expect(vapourPressure(25)).toBeLessThan(0.06);
    expect(rateAt(100)).toBeCloseTo(F.rate, 12);
  });

  it('refuses to heat an open dish and to lift a hot funnel, and says why', () => {
    const m = new SublimationModel();
    expect(m.plug()).toMatch(/funnel over the dish first/);
    expect(m.light(true)).toMatch(/harmful to breathe in/);
    expect(m.scrape(0.5)).toMatch(/no crystals/);
    m.cover();
    expect(m.light(true)).toMatch(/cotton wool/);
    expect(m.lift()).toMatch(/Warm the dish first/);
    m.plug();
    m.light(true);
    m.move(1);
    run(m, 9);
    expect(m.lift()).toMatch(/violet vapour/);
    gently(m);
    expect(m.lift()).toMatch(/gas off/);
    m.light(false);
    expect(m.lift()).toMatch(/still hot/);
  });

  it('is solved by gentle heat, and loses no iodine from the account', () => {
    const m = lit();
    gently(m);
    expect(m.step).toBe('cool');
    expect(m.iodine + m.deposit + m.escaped).toBeCloseTo(F.iodine, 9);
    expect(m.light(false)).toBeNull();
    run(m, 30, () => m.temp < F.cool);
    expect(m.lift()).toBeNull();
    expect(m.step).toBe('scrape');
    m.scrape(0.6);
    expect(m.solved).toBe(false);
    m.scrape(0.6);
    expect(m.solved).toBe(true);
    expect(m.collected).toBeCloseTo(0.48, 9);
    // the sand is what was left out of the mixture from the start
    expect(percentGone(F.iodine + F.sand, F.sand)).toBeCloseTo(10, 9);
  });

  it('melts the iodine and loses too much vapour when the flame stays under the dish', () => {
    const m = lit();
    m.move(1);
    run(m, 60, () => m.molten);
    expect(m.temp).toBeGreaterThanOrEqual(F.triple.t);
    run(m, 60, () => m.lost);
    expect(m.step).toBe('lost');
    expect(m.again()).toBe(true);
    expect([m.iodine, m.temp, m.covered, m.step]).toEqual([F.iodine, F.room, false, 'cover']);
  });
});
