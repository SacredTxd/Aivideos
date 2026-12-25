import { describe, expect, it } from 'vitest';
import { campusStations } from '../../src/stations/data/campus';
import { loadStations } from '../../src/stations/registry';
import { SIMS } from '../../src/stations/sims';
import { StationSchema, markCheck, readNumber, type Check } from '../../src/stations/types';
import { LAYOUT } from '../../src/world/campus/layout';

describe('station data', () => {
  it('every station file passes the schema', () => {
    const all = loadStations();
    for (const s of all) expect(() => StationSchema.parse(s), s.id).not.toThrow();
    for (const s of campusStations) expect(all.map((x) => x.id)).toContain(s.id);
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
  });
  it('every station names a simulation that exists', () => {
    for (const s of loadStations()) expect(SIMS[s.sim], s.id).toBeTypeOf('function');
  });
  it('station numbers are not repeated within a hall', () => {
    for (const hall of ['campus', ...LAYOUT.halls.map((h) => h.id)]) {
      const numbers = loadStations().filter((s) => s.hall === hall).map((s) => s.number);
      expect(new Set(numbers).size, hall).toBe(numbers.length);
    }
  });
  it('every station sits on its own hall\'s ground', () => {
    const b = LAYOUT.bounds;
    for (const s of loadStations()) {
      const area = s.hall === 'campus' ? b : LAYOUT.halls.find((h) => h.id === s.hall)!.area;
      expect(s.position[0], s.id).toBeGreaterThan(area.minX);
      expect(s.position[0], s.id).toBeLessThan(area.maxX);
      expect(s.position[2], s.id).toBeGreaterThan(area.minZ);
      expect(s.position[2], s.id).toBeLessThan(area.maxZ);
    }
  });
  it('every check has feedback that explains, and number checks have a unit and a tolerance', () => {
    for (const s of loadStations())
      for (const c of s.checks) {
        expect(c.feedback.length, s.id).toBeGreaterThan(20);
        if (c.kind === 'number') {
          // a quantity with no unit (a refractive index) may leave it out, but its feedback has to say so
          if (!c.unit) expect(c.feedback, s.id).toMatch(/has no unit/);
          expect(c.tolerance, s.id).toBeGreaterThanOrEqual(0);
        }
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
  it('reads thousands set apart by blanks or commas, as the stations and the textbooks print them', () => {
    const big: Check = { ...number, answer: 12_000, tolerance: 100 } as Check;
    for (const t of ['12000', '12 000', '12\u00a0000', '12\u202f000', '12,000', '12,000.0', ' 12 050 ']) expect(markCheck(big, t), t).toBe(true);
    for (const t of ['12', '12.000', '1 200', '120,00', '12 00', '1,2,000']) expect(markCheck(big, t), t).toBe(false);
    expect(markCheck({ ...number, answer: 1_500_000 } as Check, '1 500 000')).toBe(true);
    expect(markCheck({ ...number, answer: 1.6, tolerance: 0.01 } as Check, '1,600')).toBe(true);
    expect(markCheck({ ...number, answer: -4 } as Check, '\u22124')).toBe(true);
    expect(['', ' ', 'abc', '1 2', '1,2,3', '12 N'].map((t) => readNumber(t).length)).toEqual([0, 0, 0, 0, 0, 0]);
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
