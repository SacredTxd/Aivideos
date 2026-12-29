import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/sky/sky-curves';
import { clampTo, FAMILIES, Flight, inFrame, LESSONS, num, passes, ROUNDS, shows, SIZE, valueAt } from '../../../src/stations/sims/sky/curves';

const fly = (c: (typeof ROUNDS)[number], p: readonly number[]): Flight => {
  const f = new Flight(c, p);
  let n = 0;
  while (!f.over && n++ < 2000) f.step(1 / 30);
  expect(f.over).toBe(true);
  return f;
};

describe('the courses', () => {
  it.each([...LESSONS, ...ROUNDS].map((c, i) => [i, c] as const))('course %i: its answer passes every ring, its first numbers do not, and the sliders can reach it', (_, c) => {
    const { params } = FAMILIES[c.kind];
    expect(c.answer.length).toBe(params.length);
    for (const p of [c.answer, c.from]) p.forEach((v, i) => expect(clampTo(params[i], v)).toBeCloseTo(v, 9));
    expect(fly(c, c.answer).all).toBe(true);
    expect(fly(c, c.from).all).toBe(false);
    for (const r of c.rings) {
      expect(inFrame(r.y)).toBe(true);
      expect(r.x).toBeGreaterThan(0);
      expect(r.x).toBeLessThanOrEqual(SIZE);
      expect(valueAt(c.kind, c.answer, r.x)).toBeCloseTo(r.y, 1);
    }
  });
  it('the rings carry the names of their places', () => {
    expect(ROUNDS[3].rings.map((r) => r.name)).toEqual(['(π/4, 4)', '(3π/4, 8)', '(9π/4, 4)']);
    expect(LESSONS[1].rings[1].name).toBe('(π, 5)');
    for (const c of [...LESSONS, ...ROUNDS])
      for (const r of c.rings) {
        const m = /^\((.*), (.*)\)$/.exec(r.name)!;
        const x = m[1].includes('π') ? (Number(m[1].split('π')[0] || 1) * Math.PI) / Number(m[1].split('/')[1] ?? 1) : Number(m[1]);
        expect(x).toBeCloseTo(r.x, 9);
        expect(Number(m[2])).toBeCloseTo(r.y, 2);
      }
  });
  it('one step beside the answer misses a ring', () => {
    const c = ROUNDS[0];
    expect(fly(c, [1, 4.5, 1]).all).toBe(false);
    expect(fly(c, [1, 4, 1.5]).all).toBe(false);
    expect(passes(c, [1, 4, 1.5], c.rings[1])).toBe(false);
  });
  it('a graph that leaves the frame is flown only where it is inside', () => {
    const f = new Flight(ROUNDS[0], [1, 4, 1]);
    f.step(1 / 30);
    // y = (x − 4)² + 1 comes into the frame at x = 1
    expect(f.x).toBeGreaterThan(0.95);
    expect(f.x).toBeLessThan(1.2);
    expect(shows('quadratic', [2, 10, 10])).toBe(true);
    expect(shows('sine', [0, 1, 10])).toBe(true);
    expect(shows('quadratic', [-2, 0, 0])).toBe(true);
  });
});

describe('the equations as they are written', () => {
  it('leaves out what need not be there', () => {
    const q = FAMILIES.quadratic.write;
    expect([q([1, 4, 1]), q([-1, 0, 0]), q([-0.25, 6, 9]), q([0, 3, 2])]).toEqual(['y = (x − 4)² + 1', 'y = −x²', 'y = −0.25(x − 6)² + 9', 'y = 2']);
    const s = FAMILIES.sine.write;
    expect([s([4, 1, 5]), s([-2, 2, 6]), s([1, 0.5, 0]), s([-1, 1, 3])]).toEqual(['y = 4 sin x + 5', 'y = −2 sin 2x + 6', 'y = sin 0.5x', 'y = −sin x + 3']);
    const b = FAMILIES.bell.write;
    expect([b([5, 0.5, 5, 4]), b([1, 1, 0, 0]), b([2, 1, 3, 3]), b([-3, 2, 0, 9])]).toEqual(['y = 5 f(0.5(x − 5)) + 4', 'y = f(x)', 'y = 2 f(x − 3) + 3', 'y = −3 f(2x) + 9']);
    expect(num(-1.25)).toBe('−1.25');
  });
});

describe('the explanation', () => {
  it('its numbers are right', () => {
    for (const x of [0, 1, 3.7]) expect(0.5 * x * x - 5 * x + 14.5).toBeCloseTo(0.5 * (x - 5) ** 2 + 2, 9);
    expect(LESSONS[0].answer).toEqual([0.5, 5, 2]);
    expect(LESSONS[1].answer).toEqual([3, 1, 5]);
    expect(Math.exp(-1)).toBeCloseTo(0.37, 2);
    expect(4 + 5 / Math.E).toBeCloseTo(5.84, 2);
    expect(Math.PI).toBeCloseTo(3.14, 2);
    const c = station.checks[0];
    let top = -Infinity;
    for (let x = 0; x <= 6; x += 0.01) top = Math.max(top, -2 * (x - 3) ** 2 + 7);
    expect(c.kind === 'number' && c.answer).toBeCloseTo(top, 3);
  });
});
