import { describe, expect, it } from 'vitest';
import { TLC as F, station } from '../../../src/stations/data/chem/chem-tlc';
import { LANES, TlcModel, distance } from '../../../src/stations/sims/chem/chem-tlc.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: TlcModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 50); i++) m.update(0.02);
};
const inJar = (): TlcModel => {
  const m = new TlcModel();
  for (const l of LANES) expect(m.spot(l, l)).toBeNull();
  expect(m.openLid()).toBeNull();
  expect(m.lower()).toBeNull();
  return m;
};
/** Run with the lid on, taken out and marked. */
const marked = (): TlcModel => {
  const m = inJar();
  expect(m.closeLid()).toBeNull();
  run(m, 20);
  expect(m.openLid()).toBeNull();
  expect(m.takeOut()).toBeNull();
  expect(m.markFront(m.front - 0.2)).toBeNull();
  return m;
};

describe('thin-layer chromatography', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('Which medicine is in the mystery tablet?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    expect(station.enrichment).toBe(true);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('works the distances on the plate and the number check', () => {
    expect(distance(F.rf.aspirin, F.stop)).toBeCloseTo(2.7, 12);
    expect(distance(F.rf.paracetamol, F.stop)).toBeCloseTo(1.5, 12);
    expect(distance(F.rf.caffeine, F.stop)).toBeCloseTo(0.6, 12);
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    expect(distance(0.25, 8)).toBeCloseTo(c.answer, 12);
    expect(c.feedback).toContain('0.25 × 8.0 = 2.0 cm');
    expect(markCheck(c, '2.0')).toBe(true);
    expect(markCheck(c, '32')).toBe(false);
    const d = station.checks[1];
    if (d.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(d.options[d.answer]).toMatch(/^No, because the Rf value depends on the solvent/);
  });

  it('keeps the solvent below the start line and the front on the plate', () => {
    expect(F.depth).toBeLessThan(F.line);
    expect(F.line + F.stop).toBeLessThan(F.h);
  });

  it('refuses a wrong lane, a wrong moment and a lid that comes off too early, and says why', () => {
    const m = new TlcModel();
    expect(m.spot('T', 'P')).toMatch(/own letter, T/);
    expect(m.openLid()).toMatch(/until the plate is ready/);
    expect(m.lower()).toMatch(/tablet has no spot yet/);
    expect(m.shine({ x: 0, y: 3 })).toMatch(/lamp comes after that/);
    for (const l of LANES) m.spot(l, l);
    expect(m.lower()).toMatch(/lid off first/);
    m.openLid();
    expect(m.closeLid()).toMatch(/plate in first/);
    m.lower();
    m.closeLid();
    expect(m.openLid()).toMatch(/while the solvent climbs/);
    expect(m.takeOut()).toMatch(/not climbed far enough/);
  });

  it('climbs four times slower with the lid off, and is uneven if it ends like that', () => {
    const open = inJar();
    const shut = inJar();
    shut.closeLid();
    run(shut, 2);
    run(open, 8);
    expect(open.front).toBeCloseTo(shut.front, 1);
    run(open, 80);
    expect(open.step).toBe('uneven');
    expect(open.again()).toBe(true);
    expect([open.step, open.lid, open.uneven]).toEqual(['open', true, false]);
    // the lid put back in time saves the run
    shut.update(20);
    expect(shut.uneven).toBe(false);
  });

  it('loses the front when the plate dries', () => {
    const m = inJar();
    m.closeLid();
    run(m, 20);
    m.openLid();
    m.takeOut();
    run(m, F.dries + 1);
    expect(m.step).toBe('dried');
    expect(m.markFront(F.stop)).toMatch(/cannot be seen/);
  });

  it('shows a spot only where the lamp shines', () => {
    const m = marked();
    const s = m.plate[0];
    expect(m.circle(s)).toBe(false);
    expect(m.shine({ x: 0, y: 5.6 })).toBeNull();
    expect(m.circle(s)).toBe(false);
    m.shine({ x: 0, y: 2.7 });
    expect(m.plate.every((p) => m.lit(F.lanes[p.lane], F.line + p.d))).toBe(true);
    expect(m.circle(s)).toBe(true);
    expect(m.circle(s)).toBe(false);
  });

  it('is solved by matching both spots of the tablet with a reference on the same plate', () => {
    const m = marked();
    m.shine({ x: 0, y: 2.7 });
    for (const s of m.plate) m.circle(s);
    expect(m.lamp).toBeNull();
    expect(m.plate).toHaveLength(5);
    expect(m.step).toBe('name');
    expect(m.name('aspirin', 'upper')).toBe('Aspirin moved 2.7 cm on this plate. The upper spot of the tablet moved 1.5 cm.');
    expect(m.name('caffeine', 'upper')).toMatch(/0\.6 cm/);
    expect(m.name('paracetamol', 'upper')).toBeNull();
    expect(m.solved).toBe(false);
    expect(m.name('caffeine', 'lower')).toBeNull();
    expect(m.solved).toBe(true);
    expect(Object.values(m.named)).not.toContain('aspirin');
  });
});
