import { describe, expect, it } from 'vitest';
import { PAPER as P, station } from '../../../src/stations/data/chem/chem-paper-chromatography';
import { LANES, PaperModel, moved, rf } from '../../../src/stations/sims/chem/chem-paper-chromatography.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: PaperModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 50); i++) m.update(0.02);
};
/** A paper with its line and its four spots, hung over the solvent. */
const hung = (): PaperModel => {
  const m = new PaperModel();
  expect(m.drawLine('pencil', 2.1)).toBeNull();
  for (const l of LANES) expect(m.spot(l, l)).toBeNull();
  expect(m.hang()).toBeNull();
  return m;
};
/** The same paper, run and taken out. */
const out = (): PaperModel => {
  const m = hung();
  m.setDip(1);
  run(m, 40);
  expect(m.takeOut()).toBeNull();
  return m;
};

describe('paper chromatography', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('Which dyes are in the green ink?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    expect(station.enrichment).toBeFalsy();
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('works the numbers of the text: Rf = distance of the substance ÷ distance of the solvent front', () => {
    expect(P.stop).toBe(10);
    expect(moved('blue', 10)).toBeCloseTo(7.5, 12);
    expect(moved('yellow', 10)).toBeCloseTo(4, 12);
    expect(rf(7.5, 10)).toBeCloseTo(0.75, 12);
    expect(rf(4, 10)).toBeCloseTo(0.4, 12);
    const text = station.explain.join(' ');
    expect(text).toContain('7.5 ÷ 10.0 = 0.75');
    expect(text).toContain('4.0 ÷ 10.0 = 0.40');
    for (const v of Object.values(P.rf)) expect(v).toBeLessThan(1);
  });

  it('works both checks', () => {
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    expect(rf(7.8, 12)).toBeCloseTo(c.answer, 12);
    expect(c.feedback).toContain('7.8 ÷ 12.0 = 0.65');
    expect(markCheck(c, '0.65')).toBe(true);
    // upside down
    expect(markCheck(c, '1.54')).toBe(false);
    const d = station.checks[1];
    if (d.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(d.options[d.answer]).toMatch(/locating agent/);
  });

  it('keeps every dye the same share of the way, however far the solvent has come', () => {
    const m = hung();
    m.setDip(1);
    for (let i = 0; i < 12; i++) {
      run(m, 1);
      if (m.front > 0) for (const d of ['blue', 'yellow', 'red'] as const) expect(moved(d, m.front) / m.front).toBeCloseTo(P.rf[d], 12);
    }
    expect(m.front).toBeGreaterThan(0);
  });

  it('refuses ink for the start line and says why, and refuses a line that is too low or too high', () => {
    const m = new PaperModel();
    expect(m.drawLine('pen', 2)).toMatch(/Ink dissolves in the solvent/);
    expect(m.drawLine('pencil', 0.8)).toMatch(/Too low/);
    expect(m.drawLine('pencil', 6)).toMatch(/Too high/);
    expect(m.line).toBeNull();
    expect(m.spot('G', 'G')).toMatch(/start line first/);
    expect(m.hang()).toMatch(/start line/);
    m.drawLine('pencil', 2);
    expect(m.spot('G', 'B')).toMatch(/own letter, G/);
    m.spot('G', 'G');
    expect(m.hang()).toMatch(/blue dye has no spot yet/);
  });

  it('climbs only when the edge is in the solvent, and washes the spots off when the start line is under it', () => {
    const m = hung();
    run(m, 3);
    expect(m.wet).toBe(0);
    expect(m.step).toBe('dip');
    expect(m.takeOut()).toMatch(/not climbed the paper yet/);
    m.setDip(1);
    run(m, 1);
    expect(m.wet).toBeGreaterThan(0);
    m.setDip(2.4);
    run(m, 1.5);
    expect(m.step).toBe('washed');
    expect(m.again()).toBe(true);
    expect(m.step).toBe('hang');
    expect(m.washed).toBe(false);
  });

  it('loses the solvent front when the paper dries before it is marked', () => {
    const m = out();
    run(m, P.dries + 1);
    expect(m.step).toBe('faded');
    expect(m.markFront('pencil', m.wet)).toMatch(/cannot be seen/);
    expect(m.again()).toBe(true);
    expect(m.step).toBe('hang');
  });

  it('is solved by marking the front and reading three distances from the start line', () => {
    const m = out();
    expect(m.front).toBeCloseTo(10, 6);
    expect(m.markFront('pen', m.wet)).toMatch(/Use the pencil/);
    expect(m.markFront('pencil', 5)).toMatch(/not the solvent front/);
    expect(m.markFront('pencil', m.wet - 0.3)).toBeNull();
    // the zero at the bottom edge of the paper is the usual mistake
    expect(m.layRuler(-2)).toMatch(/zero of the ruler onto the start line/);
    expect(m.layRuler(0.2)).toBeNull();
    expect(m.read(5.6)).toBeTruthy();
    expect(m.read(10.1)).toBeNull();
    expect(m.read(7.4)).toBeNull();
    expect(m.solved).toBe(false);
    expect(m.read(4.1)).toBeNull();
    expect(m.measured).toEqual({ front: 10, blue: 7.5, yellow: 4 });
    expect(m.rfOf('blue')).toBeCloseTo(0.75, 12);
    expect(m.rfOf('yellow')).toBeCloseTo(0.4, 12);
    expect(m.solved).toBe(true);
  });
});
