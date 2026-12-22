import { describe, expect, it } from 'vitest';
import { campusStations } from '../../src/stations/data/campus';
import { loadStations } from '../../src/stations/registry';
import { SIMS } from '../../src/stations/sims';
import { StationSchema, markCheck, type Check } from '../../src/stations/types';
import { LAYOUT } from '../../src/world/campus/layout';

describe('station data', () => {
  it('every station file passes the schema', () => {
    for (const s of campusStations) expect(() => StationSchema.parse(s)).not.toThrow();
    expect(loadStations().length).toBe(campusStations.length);
  });
  it('every station names a simulation that exists', () => {
    for (const s of loadStations()) expect(SIMS[s.sim], s.id).toBeTypeOf('function');
  });
  it('every station sits inside the campus bounds', () => {
    const b = LAYOUT.bounds;
    for (const s of loadStations().filter((x) => x.hall === 'campus')) {
      expect(s.position[0]).toBeGreaterThan(b.minX);
      expect(s.position[0]).toBeLessThan(b.maxX);
      expect(s.position[2]).toBeGreaterThan(b.minZ);
      expect(s.position[2]).toBeLessThan(b.maxZ);
    }
  });
  it('rejects a station whose mcq answer is not one of its options', () => {
    const bad = structuredClone(campusStations[0]);
    const mcq = bad.checks.find((c) => c.kind === 'mcq') as Extract<Check, { kind: 'mcq' }>;
    mcq.answer = 9;
    expect(() => StationSchema.parse(bad)).toThrow();
  });
  it('the seesaw checks agree with the formula', () => {
    const [number, mcq] = campusStations[0].checks;
    expect(number.kind === 'number' && number.answer).toBe(200 * 1.5);
    expect(mcq.kind === 'mcq' && mcq.options[mcq.answer]).toContain(String((100 * 3.0) / 600));
  });
});

describe('marking', () => {
  const number: Check = { kind: 'number', prompt: 'What is the moment?', answer: 300, tolerance: 0.5, unit: 'N m', feedback: 'Moment = force x distance.' };
  const mcq: Check = { kind: 'mcq', prompt: 'Which one is right?', options: ['a', 'b', 'c'], answer: 1, feedback: 'It is b because it is.' };
  it('accepts a number within the tolerance, typed with a point or a comma', () => {
    expect(markCheck(number, '300')).toBe(true);
    expect(markCheck(number, ' 300.4 ')).toBe(true);
    expect(markCheck(number, '300,4')).toBe(true);
    expect(markCheck(number, 299.5)).toBe(true);
  });
  it('rejects a wrong or empty answer', () => {
    expect(markCheck(number, '301')).toBe(false);
    expect(markCheck(number, '')).toBe(false);
    expect(markCheck(number, 'abc')).toBe(false);
  });
  it('marks a multiple-choice answer by its index', () => {
    expect(markCheck(mcq, 1)).toBe(true);
    expect(markCheck(mcq, 0)).toBe(false);
  });
});
