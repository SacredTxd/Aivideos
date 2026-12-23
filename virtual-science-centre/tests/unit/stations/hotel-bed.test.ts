import { describe, expect, it } from 'vitest';
import { ringOf } from '../../../src/core/anchor';
import { station } from '../../../src/stations/data/hotel/hotel-bed';
import { BEDS, BedModel, GENTLE, IN_LINE, PARTS, TABLE, WEIGHT, contactArea, hardest, inLine, judge, meanPressure, pressure, sag, type Bed } from '../../../src/stations/sims/hotel/hotel-bed.model';
import { StationSchema, markCheck } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/hotel/layout';

describe('mattress room: the figures', () => {
  it('shares out the whole weight and no more on every bed', () => {
    for (const b of BEDS) expect(PARTS.reduce((a, p) => a + TABLE[b][p].force, 0)).toBe(WEIGHT);
    expect(WEIGHT).toBe(60 * 10); // 60 kg at g = 10 N/kg
  });

  it('works out the mean pressures', () => {
    expect(BEDS.map(contactArea)).toEqual([0.12, 0.3, 0.4]);
    expect(BEDS.map(meanPressure)).toEqual([5000, 2000, 1500]);
  });

  it('works out the pressure under each part', () => {
    const all = (b: Bed) => PARTS.map((p) => Math.round(pressure(b, p)));
    expect(all('board')).toEqual([6000, 5000, 0, 7000, 1733, 8000]);
    expect(all('medium')).toEqual([2667, 2200, 1333, 2500, 1333, 2500]);
    expect(all('soft')).toEqual([2000, 1600, 1200, 1800, 1051, 1333]);
    expect(BEDS.map(hardest)).toEqual(['heels', 'head', 'head']);
  });

  it('knows which beds keep the spine in line', () => {
    expect(BEDS.map(sag)).toEqual([0, 0.01, 0.08]);
    expect(BEDS.map(inLine)).toEqual([true, true, false]);
    expect([IN_LINE, GENTLE]).toEqual([0.02, 3000]);
    expect(BEDS.map(judge)).toEqual(['hard', 'best', 'sag']);
  });
});

describe('mattress room: the station', () => {
  it('gives the ribbon only after all three beds, and is solved by the medium one', () => {
    const m = new BedModel();
    expect(m.on).toBe('board');
    expect(m.give('medium')).toBeNull();
    m.lift();
    m.lay('medium');
    expect(m.ready).toBe(false);
    m.lay('soft');
    expect(m.ready).toBe(true);
    expect(m.give('soft')).toBe('sag');
    expect(m.solved).toBe(false);
    m.takeBack();
    expect(m.ribbon).toBeNull();
    expect(m.give('board')).toBe('hard');
    expect(m.give('medium')).toBe('best');
    expect(m.solved).toBe(true);
    m.takeBack();
    expect(m.ribbon).toBe('medium');
  });

  it('is a valid station at its ring', () => {
    expect(StationSchema.safeParse(station).success).toBe(true);
    expect(station.position).toEqual(ringOf(ANCHORS['hotel-bed']));
    expect(station.syllabus.map((s) => s.topic)).toEqual([5]);
  });

  it('writes the figures of the model in its text', () => {
    const [a, b, c] = station.explain;
    for (const bed of BEDS) {
      expect(a).toContain(`${contactArea(bed).toFixed(2)} m²`);
      expect(a).toContain(`${meanPressure(bed)} Pa`);
    }
    const line = (bed: Bed, p: 'heels' | 'hips') => `${TABLE[bed][p].force} N ÷ ${TABLE[bed][p].area.toFixed(3)} m² = ${Math.round(pressure(bed, p))} Pa`;
    for (const t of [line('board', 'heels'), line('board', 'hips'), line('medium', 'hips')]) expect(b).toContain(t);
    expect(c).toContain(`the hips sank ${TABLE.soft.hips.sink * 100} cm and the shoulders ${TABLE.soft.shoulders.sink * 100} cm`);
    expect(c).toContain(`sagged by ${sag('soft') * 100} cm`);
  });

  it('marks its checks by the model', () => {
    expect(markCheck(station.checks[0], WEIGHT / 0.25)).toBe(true);
    expect(markCheck(station.checks[0], WEIGHT * 0.25)).toBe(false);
    expect(markCheck(station.checks[1], 2)).toBe(true);
    expect(pressure('board', 'heels')).toBeGreaterThan(pressure('board', 'hips'));
  });

  it('keeps to plain punctuation', () => {
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((x) => [x.prompt, x.feedback, ...(x.kind === 'mcq' ? x.options : [])])].join(' ');
    expect(text).not.toMatch(/[;—!]/);
  });
});
