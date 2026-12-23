import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-radiation';
import {
  ABSORBERS,
  IONISING,
  NATURE,
  PENETRATING,
  RAD,
  RadModel,
  SOURCES,
  STOPPED_BY,
  corrected,
  decayed,
  expected,
  poisson,
  remaining,
  setupOf,
  shortRate,
  through,
} from '../../../src/stations/sims/power/power-radiation.model';

/** a repeatable stand-in for Math.random, so the tests see the same counts every time */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const run = (m: RadModel, seconds: number) => {
  const events: string[] = [];
  let counts = 0;
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    const out = m.step(dt);
    counts += out.counts;
    events.push(...out.events);
  }
  return { events, counts };
};
/** real seconds one counted minute takes on the bench */
const MINUTE = RAD.minute / RAD.speed;

describe('radiation: the figures', () => {
  it('background is 20 counts in a minute, whatever is in the slot', () => {
    expect(RAD.background).toBe(20);
    for (const a of ABSORBERS) expect(expected(null, a)).toBe(20);
  });
  it('the table of average counts in one minute', () => {
    expect(SOURCES.map((s) => ABSORBERS.map((a) => expected(s, a)))).toEqual([
      [520, 20, 20, 20],
      [420, 400, 20, 20],
      [320, 320, 300, 95],
    ]);
  });
  it('paper stops alpha, aluminium stops beta, and lead reduces gamma without stopping it', () => {
    expect(STOPPED_BY).toEqual({ alpha: 'paper', beta: 'aluminium', gamma: 'lead' });
    expect(through('alpha', 'paper')).toBe(0);
    expect(through('beta', 'paper')).toBeCloseTo(0.95, 12);
    expect(through('beta', 'aluminium')).toBe(0);
    expect(through('gamma', 'paper')).toBe(1);
    expect(through('gamma', 'aluminium')).toBeCloseTo(280 / 300, 12);
    expect(through('gamma', 'lead')).toBe(0.25);
    expect(through('gamma', 'lead')).toBeGreaterThan(0);
    // corrected counts: the background taken off
    expect(corrected(520)).toBe(500);
    expect(corrected(95)).toBe(75);
    expect(corrected(412, 22)).toBe(390);
  });
  it('the nature of each, and the two rankings', () => {
    expect(NATURE.alpha).toContain('helium nucleus');
    expect(NATURE.alpha).toContain('two protons and two neutrons');
    expect(NATURE.beta).toContain('electron');
    expect(NATURE.gamma).toContain('electromagnetic wave');
    expect(IONISING).toEqual(['alpha', 'beta', 'gamma']);
    expect(PENETRATING).toEqual(['gamma', 'beta', 'alpha']);
    // the more penetrating the radiation, the more gets through each absorber
    for (const a of ['paper', 'aluminium', 'lead'] as const) {
      expect(through('gamma', a)).toBeGreaterThanOrEqual(through('beta', a));
      expect(through('beta', a)).toBeGreaterThanOrEqual(through('alpha', a));
    }
  });
  it('half-life: 800, 400, 200 and 100 counts per minute at 0, 30, 60 and 90 s', () => {
    expect(RAD.short.rate0).toBe(800);
    expect(RAD.short.halfLife).toBe(30);
    expect(remaining(0)).toBe(1);
    expect(remaining(1)).toBe(0.5);
    expect(remaining(3)).toBe(0.125);
    expect([0, 30, 60, 90].map(shortRate)).toEqual([800, 400, 200, 100]);
    expect(shortRate(120)).toBe(50);
    expect(decayed(800, 2, 6)).toBe(100);
  });
  it('the bench clock: a minute takes 4 s, a half-life 2 s', () => {
    expect(RAD.speed).toBe(15);
    expect(MINUTE).toBe(4);
    expect(RAD.short.halfLife / RAD.speed).toBe(2);
  });
});

describe('radiation: random counts', () => {
  it('a Poisson count averages its mean, with a spread of about its square root', () => {
    for (const mean of [0.3, 5, 20, 400]) {
      const rng = seeded(7);
      const n = 4000;
      let sum = 0;
      let squares = 0;
      for (let i = 0; i < n; i++) {
        const k = poisson(mean, rng);
        expect(Number.isInteger(k)).toBe(true);
        expect(k).toBeGreaterThanOrEqual(0);
        sum += k;
        squares += k * k;
      }
      const average = sum / n;
      const variance = squares / n - average * average;
      expect(Math.abs(average - mean)).toBeLessThan(4 * Math.sqrt(mean / n) + 0.02);
      expect(variance / mean).toBeGreaterThan(0.85);
      expect(variance / mean).toBeLessThan(1.15);
    }
    expect(poisson(0, seeded(1))).toBe(0);
  });
  it('two minutes of the same set-up seldom give the same count', () => {
    const m = new RadModel(seeded(3));
    m.place('beta');
    const counts: number[] = [];
    for (let i = 0; i < 6; i++) {
      run(m, MINUTE);
      counts.push(m.last!.count);
    }
    expect(new Set(counts).size).toBeGreaterThan(1);
    for (const c of counts) expect(Math.abs(c - 420)).toBeLessThan(5 * Math.sqrt(420));
  });
  it('over many minutes each set-up averages its figure in the table', () => {
    for (const s of SOURCES)
      for (const a of ABSORBERS) {
        const m = new RadModel(seeded(11));
        m.place(s);
        m.slide(a);
        let sum = 0;
        const minutes = 60;
        for (let i = 0; i < minutes; i++) {
          expect(run(m, MINUTE).events).toEqual(['minute']);
          sum += m.last!.count;
        }
        const mean = expected(s, a);
        expect(m.last!.setup).toBe(setupOf(s, a));
        expect(Math.abs(sum / minutes - mean)).toBeLessThan(4 * Math.sqrt(mean / minutes));
      }
  });
});

describe('radiation: the counter', () => {
  it('counts the background with no source, in one-minute runs', () => {
    const m = new RadModel(seeded(5));
    expect(m.backgroundDone).toBe(false);
    expect(run(m, MINUTE - 0.2).events).toEqual([]);
    expect(run(m, 0.3).events).toEqual(['minute']);
    expect(m.backgroundDone).toBe(true);
    expect(Math.abs(m.table.background! - 20)).toBeLessThan(5 * Math.sqrt(20));
    expect(m.last).toEqual({ setup: 'background', count: m.table.background });
  });
  it('a change of source or absorber starts the minute again', () => {
    const m = new RadModel(seeded(5));
    run(m, MINUTE - 0.5);
    m.place('alpha');
    expect(m.clock).toBe(0);
    expect(m.count).toBe(0);
    expect(run(m, MINUTE - 0.5).events).toEqual([]);
    m.slide('paper');
    expect(m.clock).toBe(0);
    expect(run(m, MINUTE + 0.1).events).toEqual(['minute']);
    expect(m.table['alpha:paper']).toBeDefined();
    expect(m.table['alpha:none']).toBeUndefined();
    expect(m.backgroundDone).toBe(false);
  });
  it('a source is matched once it is counted alone and behind what stops it', () => {
    const m = new RadModel(seeded(9));
    m.place('gamma');
    run(m, MINUTE + 0.1);
    expect(m.matched('gamma')).toBe(false);
    m.slide('aluminium');
    run(m, MINUTE + 0.1);
    expect(m.matched('gamma')).toBe(false);
    m.slide('lead');
    run(m, MINUTE + 0.1);
    expect(m.matched('gamma')).toBe(true);
    expect(m.matched('alpha')).toBe(false);
    // lead cuts the count to about 95: well below 320, well above the background
    expect(m.table['gamma:lead']!).toBeGreaterThan(40);
    expect(m.table['gamma:lead']!).toBeLessThan(160);
    expect(m.table['gamma:none']!).toBeGreaterThan(230);
  });
});

describe('radiation: the short-lived sample', () => {
  it('is followed for 120 s in ten-second counts, twelve points in all', () => {
    const m = new RadModel(seeded(21));
    m.place('short');
    expect(m.following).toBe(true);
    const { events } = run(m, RAD.short.runFor / RAD.speed + 0.1);
    expect(events.filter((e) => e === 'point')).toHaveLength(12);
    expect(events.filter((e) => e === 'run-done')).toHaveLength(1);
    expect(m.graphReady).toBe(true);
    const points = m.run!.points;
    expect(points.map((p) => p.t)).toEqual([5, 15, 25, 35, 45, 55, 65, 75, 85, 95, 105, 115]);
    // each point scatters about the smooth curve, as a ten-second count must
    for (const p of points) {
      const spread = 6 * Math.sqrt((shortRate(p.t) + RAD.background) / 6);
      expect(Math.abs(p.rate - shortRate(p.t))).toBeLessThan(5 * spread + 10);
    }
    // and it falls
    expect(points[0].rate).toBeGreaterThan(points[11].rate * 4);
  });
  it('the points average the curve over many runs', () => {
    const sums = new Array<number>(12).fill(0);
    const runs = 80;
    const rng = seeded(33);
    for (let r = 0; r < runs; r++) {
      const m = new RadModel(rng);
      m.place('short');
      run(m, RAD.short.runFor / RAD.speed + 0.1);
      m.run!.points.forEach((p, i) => (sums[i] += p.rate));
    }
    sums.forEach((sum, i) => {
      const t = i * 10 + 5;
      // the average rate over ten seconds is within half a per cent of the rate at the middle
      expect(Math.abs(sum / runs - shortRate(t))).toBeLessThan(0.06 * shortRate(t) + 12);
    });
  });
  it('an absorber, or taking the sample away, stops the run', () => {
    const m = new RadModel(seeded(2));
    m.place('short');
    run(m, 2);
    expect(m.run!.points.length).toBeGreaterThan(1);
    m.place(null);
    expect(m.run).toBeNull();
    m.slide('paper');
    m.place('short');
    expect(m.following).toBe(false);
    m.slide('none');
    expect(m.following).toBe(true);
    expect(m.run!.points).toHaveLength(0);
  });
  it('the cursor reads the half-life off the curve: 400 at 30 s and 200 at 60 s', () => {
    const m = new RadModel(seeded(4));
    m.place('short');
    // the cursor starts at 0 s, and nothing is read while it rests there
    run(m, RAD.short.runFor / RAD.speed + 2);
    expect(m.graphReady).toBe(true);
    expect(m.cursor).toBe(0);
    expect(m.cursorRate).toBe(800);
    expect(m.found.size).toBe(0);
    m.setCursor(20);
    expect(m.cursorRate).toBeCloseTo(504, 0);
    expect(run(m, 1.2).events).toEqual([]);
    m.setCursor(30);
    expect(m.cursorRate).toBe(400);
    expect(run(m, RAD.cursorDwell - 0.2).events).toEqual([]);
    expect(run(m, 0.4).events).toEqual(['halving']);
    expect(m.halfLifeDone).toBe(false);
    m.setCursor(61);
    expect(run(m, 1).events).toEqual(['halving']);
    expect([...m.found].sort()).toEqual([1, 2]);
    expect(m.halfLifeDone).toBe(true);
    m.setCursor(500);
    expect(m.cursor).toBe(120);
    m.setCursor(-3);
    expect(m.cursor).toBe(0);
  });
  it('the whole goal', () => {
    const m = new RadModel(seeded(8));
    run(m, MINUTE + 0.1);
    for (const s of SOURCES) {
      m.slide('none');
      m.place(s);
      run(m, MINUTE + 0.1);
      m.slide(STOPPED_BY[s]);
      run(m, MINUTE + 0.1);
      expect(m.matched(s)).toBe(true);
    }
    expect(m.solved).toBe(false);
    m.slide('none');
    m.place('short');
    run(m, RAD.short.runFor / RAD.speed + 0.1);
    m.setCursor(30);
    run(m, 1);
    m.setCursor(60);
    run(m, 1);
    expect(m.solved).toBe(true);
  });
});

describe('radiation: the station’s wording and checks', () => {
  it('prints the model’s figures', () => {
    const text = station.explain.join(' ');
    expect(text).toContain('about 20 counts in a minute');
    expect(text).toContain('alpha source 520, falling to 20');
    expect(text).toContain('beta source 420, then 400 behind paper and 20 behind 5 mm of aluminium');
    expect(text).toContain('gamma source 320, then 320 behind paper, 300 behind the aluminium and 95 behind 5 cm of lead');
    expect(text).toContain('800, 400, 200 and 100 counts per minute at 0 s, 30 s, 60 s and 90 s');
    expect(text).toContain(`runs ${RAD.speed} times faster`);
    expect(text).toContain('helium nucleus: two protons and two neutrons');
  });
  it('check 1: little change behind paper, background behind aluminium, so beta', () => {
    const check = station.checks[0];
    if (check.kind !== 'mcq') throw new Error('check 1 should be multiple choice');
    expect(check.options[check.answer]).toBe('Beta');
    // the same pattern as the model's beta source
    expect(through('beta', 'paper')).toBeGreaterThan(0.9);
    expect(through('beta', 'aluminium')).toBe(0);
    expect(through('alpha', 'paper')).toBe(0);
    expect(through('gamma', 'aluminium')).toBeGreaterThan(0.9);
  });
  it('check 2: 800 counts per minute after three half-lives is 100', () => {
    const check = station.checks[1];
    if (check.kind !== 'number') throw new Error('check 2 should be a number check');
    expect(6 / 2).toBe(3);
    expect(check.answer).toBe(decayed(800, 2, 6));
    expect(check.answer).toBe(800 * remaining(3));
    expect(check.unit).toBe('counts per minute');
  });
});
