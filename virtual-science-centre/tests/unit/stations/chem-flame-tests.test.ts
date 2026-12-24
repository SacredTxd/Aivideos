import { describe, expect, it } from 'vitest';
import { FLAMES, HIDDEN, SALTS, station } from '../../../src/stations/data/chem/chem-flame-tests';
import { FlameModel, POTS, both, saltOf, type Powder } from '../../../src/stations/sims/chem/chem-flame-tests.model';
import { StationSchema } from '../../../src/stations/types';

/** A burner with its air hole open and a clean wire. */
const ready = (): FlameModel => {
  const m = new FlameModel();
  m.air = true;
  expect(m.clean()).toBeNull();
  return m;
};
/** One fair test: clean the wire, dip it, hold it in the flame. */
const test = (m: FlameModel, p: Powder) => {
  if (m.wire !== 'wet') expect(m.clean()).toBeNull();
  expect(m.dip(p)).toBeNull();
  return m.hold();
};

describe('flame tests', () => {
  it('keeps to the station schema and the house style, and is marked as beyond the syllabus', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('Which metal is hiding in the powder?');
    expect(station.enrichment).toBe(true);
    expect(station.syllabus[0].note).toMatch(/^Beyond the syllabus/);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('gives each metal its accepted flame colour', () => {
    expect(SALTS.map((s) => [FLAMES[s].ion, FLAMES[s].colour])).toEqual([
      ['Li⁺', 'crimson red'],
      ['Na⁺', 'yellow'],
      ['K⁺', 'lilac'],
      ['Ca²⁺', 'orange-red'],
      ['Cu²⁺', 'blue-green'],
      ['Ba²⁺', 'pale green'],
    ]);
    // the formulae balance the charges: one chloride ion for each + on the metal ion
    for (const s of SALTS) expect(FLAMES[s].formula.endsWith('₂')).toBe(FLAMES[s].ion.includes('²'));
    for (const s of SALTS) expect(station.explain[0]).toContain(FLAMES[s].colour);
  });

  it('hides every colour in the yellow flame of a shut air hole', () => {
    const m = new FlameModel();
    expect(m.step).toBe('air');
    expect(m.hold()).toEqual({ kind: 'yellow' });
    expect(m.clean()).toMatch(/Open the air hole/);
  });

  it('starts with traces of sodium on the wire, which cleaning removes', () => {
    const m = new FlameModel();
    m.air = true;
    expect(m.step).toBe('clean');
    expect(m.hold()).toEqual({ kind: 'trace', salt: 'sodium' });
    m.clean();
    expect(m.hold()).toEqual({ kind: 'none' });
    expect(m.step).toBe('dip');
  });

  it('shows the colour of the salt on a clean wire, for all eight powders', () => {
    const m = ready();
    for (const p of POTS) expect(test(m, p)).toEqual({ kind: 'salt', salt: saltOf(p) });
    expect([...m.seen]).toEqual([...POTS]);
  });

  it('lets the yellow of sodium hide the rest on a wire that was not cleaned, and does not count that test', () => {
    expect(both('sodium', 'potassium')).toEqual({ kind: 'salt', salt: 'sodium' });
    expect(both('potassium', 'sodium')).toEqual({ kind: 'salt', salt: 'sodium' });
    expect(both('lithium', 'copper')).toEqual({ kind: 'mixed', first: 'lithium', second: 'copper' });
    const m = ready();
    test(m, 'sodium');
    m.dip('potassium');
    expect(m.hold()).toEqual({ kind: 'salt', salt: 'sodium' });
    expect(m.seen.has('potassium')).toBe(false);
    // the same powder again needs no cleaning
    const n = ready();
    test(n, 'barium');
    n.dip('barium');
    expect(n.soiled).toBe(false);
    // but an unknown on a wire with traces of a known salt is not a fair test, even if the colours agree
    test(n, 'calcium');
    n.dip('X');
    n.hold();
    expect(n.seen.has('X')).toBe(false);
  });

  it('names the unknowns only when both colours have been seen and agree', () => {
    expect(HIDDEN).toEqual({ X: 'calcium', Y: 'potassium' });
    const m = ready();
    expect(m.name('X', 'calcium')).toMatch(/Test powder X first/);
    test(m, 'X');
    expect(m.name('X', 'lithium')).toMatch(/Test the lithium chloride as well/);
    test(m, 'lithium');
    expect(m.name('X', 'lithium')).toMatch(/orange-red, but lithium chloride gives crimson red/);
    test(m, 'calcium');
    expect(m.step).toBe('name');
    expect(m.name('X', 'calcium')).toBeNull();
    expect(m.solved).toBe(false);
    test(m, 'potassium');
    test(m, 'Y');
    expect(m.name('Y', 'potassium')).toBeNull();
    expect(m.solved).toBe(true);
    expect(m.step).toBe('done');
  });
});
