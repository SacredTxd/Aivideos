import { describe, expect, it } from 'vitest';
import { METALS as M, station } from '../../../src/stations/data/chem/chem-metals';
import { FRESH, MetalsModel, ORDER, REFILL, displaces, gasIn, hydrogenFrom, reactsWithAcid } from '../../../src/stations/sims/chem/chem-metals.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: MetalsModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
};
/** All four strips in acid. */
const dropped = (): MetalsModel => {
  const m = new MetalsModel();
  ORDER.forEach((metal, i) => expect(m.drop(metal, i)).toBeNull());
  return m;
};
/** The gas tested and the metals in order, with the tubes refilled. */
const changed = (): MetalsModel => {
  const m = dropped();
  m.join(0);
  run(m, 11);
  expect(m.pop()).toBe(true);
  ORDER.forEach((metal, i) => m.rank(metal, i));
  expect(m.change()).toBeNull();
  return m;
};

describe('metals in acid', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('Which metal reacts fastest with acid?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 8], ['K324', 6]]);
    expect(station.enrichment).toBeUndefined();
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
    expect(station.explain[1]).toMatch(/Potassium and sodium .* must never be put into acid/);
  });

  it('puts the metals in the order of the reactivity series, with copper below hydrogen', () => {
    expect(ORDER).toEqual(['magnesium', 'zinc', 'iron', 'copper']);
    expect(ORDER.map(reactsWithAcid)).toEqual([true, true, true, false]);
    // the model's gas volumes keep that order, and copper gives none
    expect(ORDER.map((m) => +gasIn(m, M.seconds).toFixed(6))).toEqual([24, 8, 2, 0]);
    expect(gasIn('magnesium', M.seconds)).toBeLessThanOrEqual(M.tube);
  });

  it('works the number check from the equation Mg + 2HCl → MgCl₂ + H₂', () => {
    const c = station.checks[1];
    if (c.kind !== 'number') throw new Error('the second check should be a number');
    expect(0.12 / M.magnesiumAr).toBeCloseTo(0.005, 12);
    expect(hydrogenFrom(0.12)).toBeCloseTo(c.answer, 9);
    expect(markCheck(c, '120')).toBe(true);
    expect(markCheck(c, '240')).toBe(false);
  });

  it('places metal X of the first check between zinc and iron', () => {
    const c = station.checks[0];
    if (c.kind !== 'mcq') throw new Error('the first check should be multiple choice');
    expect(c.options[c.answer]).toBe('Between zinc and iron');
  });

  it('takes one strip to a tube, and collects no gas from the copper', () => {
    const m = new MetalsModel();
    expect(m.join(0)).toMatch(/no metal in that tube/);
    m.drop('copper', 0);
    expect(m.drop('zinc', 0)).toMatch(/One strip to a tube/);
    expect(m.drop('copper', 1)).toMatch(/already/);
    m.drop('zinc', 1);
    m.drop('iron', 2);
    m.drop('magnesium', 3);
    expect(m.join(0)).toBeNull();
    run(m, 11);
    expect(m.gas).toBe(0);
    expect(m.measured.copper).toBe(0);
    expect(m.whyNoTest()).toMatch(/No gas has come from the copper/);
    expect(m.step).toBe('join');
  });

  it('needs enough gas for the test: iron gives too little in 10 s', () => {
    const m = dropped();
    m.join(2);
    expect(m.step).toBe('collect');
    expect(m.whyNoTest()).toMatch(/10 s/);
    run(m, 11);
    expect(m.gas).toBeCloseTo(2, 9);
    expect(m.whyNoTest()).toMatch(/Only 2 cm³/);
    expect(m.step).toBe('join');
    m.join(1);
    run(m, 11);
    expect(m.gas).toBeCloseTo(8, 9);
    expect(m.step).toBe('test');
    expect(m.pop()).toBe(true);
    expect(m.step).toBe('rank');
  });

  it('accepts only the right order, and says which pair to look at again', () => {
    const m = dropped();
    m.join(0);
    run(m, 11);
    m.pop();
    m.rank('magnesium', 0);
    m.rank('iron', 1);
    m.rank('zinc', 2);
    expect(m.rank('copper', 3)).toMatch(/iron and the zinc/);
    expect(m.ranked).toBe(false);
    expect(m.change()).toMatch(/in order first/);
    // a card put where another hangs changes places with it
    expect(m.rank('zinc', 1)).toBeNull();
    expect(m.slots).toEqual(ORDER);
    expect(m.step).toBe('change');
  });

  it('lets a metal displace only a less reactive one', () => {
    expect(displaces('zinc', 'copper')).toBe(true);
    expect(displaces('iron', 'copper')).toBe(true);
    expect(displaces('iron', 'zinc')).toBe(false);
    expect(displaces('copper', 'zinc')).toBe(false);
  });

  it('is solved once all four clean strips have shown what they do', () => {
    const m = changed();
    expect(m.dip(0, 2)).toMatch(/holds zinc ions already/);
    expect(m.dip(3, 0)).toMatch(/holds copper ions already/);
    expect(m.dip(1, 0)).toBeNull();
    expect(m.dip(2, 1)).toMatch(/other solution/);
    for (const k of [0, 2, 3]) expect(m.dip(k, m.tubeFor(k)), FRESH[k]).toBeNull();
    expect(m.step).toBe('watch');
    run(m, M.fade + 0.2);
    expect(m.solved).toBe(true);
    const reacts = m.dips.map((d, i) => displaces(d!.metal, REFILL[i]));
    expect(reacts).toEqual([true, true, false, false]);
    expect(reacts.map((_, i) => m.shown(i) > 0)).toEqual(reacts);
  });
});
