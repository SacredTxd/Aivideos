import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/main/main-pendulum';
import { GRACE, LENGTHS, MASSES, PendulumModel, PULLS, SAME, period, stretch, SWINGS } from '../../../src/stations/sims/main/main-pendulum.model';

const DT = 1 / 60;
const run = (m: PendulumModel, seconds: number) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) m.step(DT);
};
/** let go from a mark and time ten swings, stopping the clock `late` seconds after the tenth */
function timed(m: PendulumModel, o: { mass?: number; length?: number; pull?: number; late?: number } = {}) {
  if (o.length !== undefined) m.setLength(o.length);
  if (o.mass !== undefined) m.setMass(o.mass);
  m.hold(-(o.pull ?? 10));
  m.release();
  m.press();
  run(m, SWINGS * m.period + (o.late ?? 0));
  return m.press();
}

describe('the period of the pendulum', () => {
  it('is 2π√(l/g) with g = 10 N/kg: 1.99 s, 2.98 s and 3.97 s for the three strings', () => {
    expect(LENGTHS.map((l) => period(l).toFixed(2))).toEqual(['1.99', '2.98', '3.97']);
    expect(period(1)).toBeCloseTo(2 * Math.PI * Math.sqrt(0.1), 12);
  });
  it('makes ten swings 19.9 s, 29.8 s and 39.7 s long, as the station says', () => {
    const ten = LENGTHS.map((l) => (SWINGS * period(l)).toFixed(1));
    expect(ten).toEqual(['19.9', '29.8', '39.7']);
    for (const t of ten) expect(station.explain[2]).toContain(`${t} s`);
  });
  it('doubles for a string four times as long', () => {
    expect(LENGTHS[2] / LENGTHS[0]).toBe(4);
    expect(period(LENGTHS[2]) / period(LENGTHS[0])).toBeCloseTo(2, 12);
  });
  it('leaves out the size of the ball: 0.8 % at most, for the shortest string', () => {
    const more = LENGTHS.map((l) => (Math.sqrt(1 + (2 * 0.2 ** 2) / (5 * l ** 2)) - 1) * 100);
    expect(more[0]).toBeCloseTo(0.8, 1);
    expect(more[1]).toBeCloseTo(0.16, 2);
    expect(more[2]).toBeCloseTo(0.05, 2);
  });
  it('would be 0.19 % longer at 10° in the full theory, too little to notice: 0.008 s in the longest swing', () => {
    expect((stretch(10) - 1) * 100).toBeCloseTo(0.19, 2);
    expect((stretch(10) - 1) * period(4)).toBeLessThan(0.008);
    expect((stretch(10) - 1) * period(4) * SWINGS).toBeLessThan(0.1);
  });
});

describe('the swinging ball', () => {
  it('is back where it was let go after one period, and at the other end after half of one', () => {
    const m = new PendulumModel();
    m.setLength(2.25);
    m.hold(-10);
    m.release();
    expect(m.angle).toBeCloseTo(-10, 9);
    run(m, m.period / 2);
    expect(m.angle).toBeGreaterThan(9.8);
    run(m, m.period / 2);
    expect(m.angle).toBeLessThan(-9.8);
  });
  it('swings the same whatever its mass', () => {
    const angles = MASSES.map((mass) => {
      const m = new PendulumModel();
      m.setMass(mass);
      m.hold(10);
      m.release();
      run(m, 7.3);
      return m.angle;
    });
    expect(new Set(angles.map((a) => a.toFixed(9))).size).toBe(1);
  });
  it('is let go from the nearer mark, never from more than 10°, and only hangs if it was hardly moved', () => {
    const m = new PendulumModel();
    m.hold(-40);
    expect(m.angle).toBe(-PULLS[1]);
    m.hold(-6);
    m.release();
    expect(m.pull).toBe(-PULLS[0]);
    m.hold(1);
    m.release();
    expect(m.state).toBe('rest');
  });
  it('has lost only a little of its swing after ten swings of the longest string', () => {
    const m = new PendulumModel();
    m.hold(10);
    m.release();
    run(m, 39.7);
    expect(m.angle).toBeGreaterThan(8);
  });
});

describe('timing', () => {
  it('counts complete swings from the moment the clock is started', () => {
    const m = new PendulumModel();
    m.hold(-10);
    m.release();
    expect(m.press()).toBeNull();
    expect(m.swings).toBe(0);
    run(m, m.period * 3 + 0.05);
    expect(m.swings).toBe(3);
  });
  it('gives the period as a tenth of the time for ten swings', () => {
    const r = timed(new PendulumModel(), { length: 1, mass: 10 })!;
    expect(r).toMatchObject({ mass: 10, length: 1, pull: 10, ten: 19.9 });
    expect(r.one).toBeCloseTo(1.99, 12);
  });
  it('shares a reaction time of 0.3 s between the ten swings', () => {
    const r = timed(new PendulumModel(), { length: 1, late: 0.3 })!;
    expect(r.one - period(1)).toBeLessThan(0.04);
  });
  it('turns down a clock stopped a swing early or late', () => {
    const m = new PendulumModel();
    expect(timed(m, { length: 1, late: -period(1) })).toBeNull();
    expect(m.slip).toBe('early');
    expect(timed(m, { length: 1, late: period(1) })).toBeNull();
    expect(m.slip).toBe('late');
    expect(m.runs).toHaveLength(0);
  });
  it('shows ten swings for a clock stopped just before the end of the tenth, and nine for one that does not count', () => {
    const m = new PendulumModel();
    expect(timed(m, { length: 4, late: -0.2 })).not.toBeNull();
    expect(m.swings).toBe(SWINGS);
    expect(timed(m, { length: 4, late: -GRACE - 0.3 })).toBeNull();
    expect(m.swings).toBe(SWINGS - 1);
  });
  it('skips by whole swings, so the ball stays where it is on its path', () => {
    const m = new PendulumModel();
    m.hold(-10);
    m.release();
    m.press();
    run(m, 1.3);
    const before = m.angle / m.pull;
    expect(m.skip()).toBe(true);
    expect(m.swings).toBe(SWINGS - 1);
    expect(Math.sign(m.angle / m.pull)).toBe(Math.sign(before));
    expect(Math.abs(m.angle / m.pull - before)).toBeLessThan(0.15 * Math.abs(before) + 1e-6);
    expect(m.skip()).toBe(false);
  });
});

describe('what the timings show', () => {
  it('two timings of the same pendulum by hand can never differ by more than counts as the same', () => {
    // each is off by at most the grace and the rounding of the clock, over ten swings
    expect((2 * (GRACE + 0.05)) / SWINGS).toBeLessThan(SAME);
    // and the closest two lengths differ by far more
    expect(period(2.25) - period(1) - (2 * (GRACE + 0.05)) / SWINGS).toBeGreaterThan(SAME);
  });
  it('is solved by changing the ball and then the string, one at a time', () => {
    const m = new PendulumModel();
    timed(m, { mass: 5, length: 4, late: 0.2 });
    expect(m.solved).toBe(false);
    timed(m, { mass: 20, late: -0.2 });
    expect([...m.found]).toEqual(['mass']);
    timed(m, { length: 1 });
    expect(m.found.has('length')).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('says nothing when two things were changed at once', () => {
    const m = new PendulumModel();
    timed(m, { mass: 5, length: 4 });
    timed(m, { mass: 10, length: 1 });
    expect(m.found.size).toBe(0);
    expect(m.mixed).toBe(true);
  });
  it('also shows that a pull of 5° or 10° takes the same time', () => {
    const m = new PendulumModel();
    timed(m, { pull: 10 });
    timed(m, { pull: 5 });
    expect([...m.found]).toEqual(['pull']);
  });
});

describe('the checks', () => {
  it('29.8 s for ten swings is a period of 2.98 s, the string of 2.25 m', () => {
    const c = station.checks[0];
    expect(c.kind === 'number' && c.answer).toBeCloseTo(29.8 / 10, 12);
    expect(period(2.25)).toBeCloseTo(2.98, 2);
  });
  it('a longer string is what makes the period longer', () => {
    const c = station.checks[1];
    expect(c.kind === 'mcq' && c.options[c.answer]).toBe('Use a longer string');
  });
  it('the text for students has no semicolon and no em dash', () => {
    const all = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((c) => [c.prompt, c.feedback, ...(c.kind === 'mcq' ? c.options : [])])].join(' ');
    expect(all).not.toMatch(/[;—]/);
  });
});
