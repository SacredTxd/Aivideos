import { describe, expect, it } from 'vitest';
import { FILTRATION as F, station } from '../../../src/stations/data/chem/chem-filtration';
import { CLINGS, CONE, FiltrationModel, HOLDS, SATURATED, STRENGTH, levelIn, lipAngle, pourRate } from '../../../src/stations/sims/chem/chem-filtration.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: FiltrationModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
};
/** Everything in its place, ready to pour. */
const ready = (): FiltrationModel => {
  const m = new FiltrationModel();
  expect(m.put('funnel', 'ring')).toBeNull();
  m.fold();
  m.fold();
  expect(m.put('paper', 'ring')).toBeNull();
  expect(m.put('flask', 'base')).toBeNull();
  expect(m.put('rod', 'ring')).toBeNull();
  return m;
};
/** Pour as a careful student does: a little, then wait. */
const pourAll = (m: FiltrationModel): void => {
  for (let i = 0; i < 40 && m.left > 0; i++) {
    m.tiltMore();
    run(m, 2);
  }
  run(m, 15);
};

describe('filtration', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('How do you get the sand out of salt water?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    const all = JSON.stringify(station);
    for (const term of ['residue', 'filtrate', 'soluble', 'insoluble', 'saturated']) expect(all).toContain(term);
    expect(all).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('works the percentage of the number check', () => {
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    const salt = 12.0 - 7.5;
    expect(salt).toBeCloseTo(4.5, 12);
    expect((salt / 12.0) * 100).toBeCloseTo(c.answer, 12);
    expect(c.feedback).toContain('12.0 − 7.5 = 4.5 g');
    expect(c.feedback).toContain('4.5 ÷ 12.0 × 100% = 37.5%');
    expect(markCheck(c, '37.5')).toBe(true);
    expect(markCheck(c, '62.5')).toBe(false);
  });

  it('asks for crystallisation where heating to dryness would spoil the crystals', () => {
    const c = station.checks[1];
    if (c.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(c.options[c.answer]).toMatch(/until it is saturated, let it cool/);
    expect(c.feedback).toMatch(/water of crystallisation/);
  });

  it('works the cone from the size of the paper: folded in quarters it opens to a 60 degree cone', () => {
    // half of the circle goes round the cone, so its rim is half the circle's circumference
    expect(2 * Math.PI * CONE.r).toBeCloseTo((Math.PI * F.paper) / 2, 10);
    expect(CONE.slant).toBe(5.5);
    expect(CONE.r).toBe(2.75);
    expect(CONE.height).toBeCloseTo(4.763, 3);
    expect((2 * Math.asin(CONE.r / CONE.slant) * 180) / Math.PI).toBeCloseTo(60, 10);
    expect(HOLDS).toBeCloseTo(37.7, 1);
    expect(levelIn(HOLDS)).toBeCloseTo(1, 12);
    expect(levelIn(HOLDS / 8)).toBeCloseTo(0.5, 12);
  });

  it('works the salt: 6.0 g in 60 cm³, 0.4 g of it on the wet sand, saturated at about 15 cm³', () => {
    expect(STRENGTH).toBeCloseTo(0.1, 12);
    expect(CLINGS).toBeCloseTo(0.4, 12);
    // 39 g dissolves in 100 g of water at 100 °C, so 6.0 g needs 6.0 ÷ 39 × 100 = 15.4 g
    expect(SATURATED).toBeCloseTo(15.38, 2);
  });

  it('refuses a wrong place and says why', () => {
    const m = new FiltrationModel();
    expect(m.put('funnel', 'base')).toMatch(/ring of the stand/);
    expect(m.put('paper', 'ring')).toMatch(/funnel in the ring first/);
    expect(m.put('flask', 'ring')).toMatch(/under the stem/);
    m.put('funnel', 'ring');
    expect(m.put('paper', 'ring')).toMatch(/Fold it in half/);
    expect(m.put('beaker', 'ring')).toMatch(/no filter paper/);
    expect(m.put('beaker', 'base')).toMatch(/through the filter paper/);
    m.fold();
    m.fold();
    expect(m.fold()).toBe(false);
    m.put('paper', 'ring');
    expect(m.put('beaker', 'ring')).toMatch(/Nothing stands under/);
    m.put('flask', 'base');
    expect(m.put('beaker', 'ring')).toMatch(/glass rod/);
    expect(m.put('wash', 'ring')).toMatch(/Pour all of the mixture/);
    expect(m.light()).toMatch(/dish is empty/);
    m.setTilt(80);
    expect(m.tilt).toBe(0);
  });

  it('pours nothing until the beaker is tilted far enough, and more the further it is tilted', () => {
    expect(lipAngle(F.solution)).toBe(50);
    expect(lipAngle(0)).toBe(90);
    expect(pourRate(49, F.solution)).toBe(0);
    expect(pourRate(60, F.solution)).toBeCloseTo(15, 12);
    expect(pourRate(110, F.solution)).toBe(F.tilt.most);
    expect(pourRate(80, 0)).toBe(0);
  });

  it('goes over the edge when it is poured all at once, and can be filtered again', () => {
    const m = ready();
    m.setTilt(110);
    run(m, 3);
    expect(m.spilled).toBe(true);
    expect(m.step).toBe('spilled');
    expect(m.flaskText).toMatch(/cloudy with sand/);
    expect(m.put('wash', 'ring')).toMatch(/Filter the mixture again/);
    expect(m.again()).toBe(true);
    expect([m.left, m.inPaper, m.filtrate, m.tilt]).toEqual([F.solution, 0, 0, 0]);
    pourAll(m);
    expect(m.spilled).toBe(false);
    expect(m.step).toBe('wash');
  });

  it('gives 56 cm³ of filtrate, 66 cm³ with the washings, and all 6.0 g of salt when it is dry', () => {
    const m = ready();
    pourAll(m);
    expect(m.filtrate).toBeCloseTo(F.solution - F.held, 6);
    expect(m.sand).toBe(1);
    expect(m.put('wash', 'ring')).toBeNull();
    run(m, 15);
    expect(m.filtrate).toBeCloseTo(66, 6);
    expect(m.step).toBe('label');
    expect(m.fillDish()).toBe(false);
    expect(m.label('residue', 'flask')).toMatch(/That makes it the filtrate/);
    expect(m.label('filtrate', 'paper')).toMatch(/residue/);
    expect(m.label('residue', 'paper')).toBeNull();
    expect(m.label('filtrate', 'flask')).toBeNull();
    expect(m.fillDish()).toBe(true);
    expect(m.light()).toBeNull();
    run(m, 4);
    expect(m.saturated).toBe(false);
    expect(m.crystals).toBe(0);
    run(m, 1.5);
    expect(m.saturated).toBe(true);
    expect(m.crystals).toBeGreaterThan(0);
    expect(m.solved).toBe(false);
    run(m, 2);
    expect(m.solved).toBe(true);
    expect(m.lit).toBe(false);
    expect(m.flaskText).toBe('dry: 6.0 g of salt');
  });

  it('shows how far the liquid is below the edge of the paper', () => {
    const m = ready();
    m.inPaper = HOLDS / 8;
    expect(m.gap).toBeCloseTo(CONE.height / 2, 10);
    expect(m.levelText).toBe("2.4 cm below the paper's edge");
  });
});
