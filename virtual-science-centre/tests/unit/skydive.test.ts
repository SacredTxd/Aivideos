// The skydive's model: the figures the game shows, worked by hand or run through, and the points of a dive.
import { describe, expect, it } from 'vitest';
import {
  callPoints, CLIMB, climbHeight, climbTime, DIVE, DiveModel, filling, landPoints, MAX_SCORE, momentAt, NEAR_TOP, openPoints, phases, resistance, RINGS, terminal, WEIGHT,
} from '../../src/minigames/games/skydive.model';

/** Fall and open at a height (null: never), until the ground. */
function dive(openAt: number | null): DiveModel {
  const d = new DiveModel();
  while (!d.down) {
    if (openAt !== null && !d.openedAt && d.h <= openAt) d.open();
    d.step(1 / 60);
  }
  return d;
}
const until = (d: DiveModel, done: () => boolean): void => {
  while (!done() && !d.down) d.step(1 / 60);
};

describe('the forces', () => {
  it('weighs 800 N: 80 kg × 10 N/kg', () => expect(WEIGHT).toBe(800));
  it('meets 800 N of air resistance at 50 m/s falling flat: 0.32 × 50²', () => {
    expect(resistance(DIVE.bFlat, 50)).toBeCloseTo(800, 6);
    expect(terminal(DIVE.bFlat)).toBeCloseTo(50, 6);
  });
  it('meets 800 N again at 5 m/s with the parachute open: 32 × 5²', () => {
    expect(resistance(DIVE.bOpen, 5)).toBeCloseTo(800, 6);
    expect(terminal(DIVE.bOpen)).toBeCloseTo(5, 6);
  });
  it('fills the parachute in 4 s: 0.32, 3.2 half way, then 32', () => {
    expect(filling(0)).toBeCloseTo(0.32, 6);
    expect(filling(2)).toBeCloseTo(3.2, 6);
    expect(filling(4)).toBeCloseTo(32, 6);
    expect(filling(9)).toBeCloseTo(32, 6);
  });
  it('gives the forces the captions quote: at 25 m/s 200 N of air resistance, 600 N left, 7.5 m/s²', () => {
    expect(resistance(DIVE.bFlat, 25)).toBeCloseTo(200, 6);
    expect((WEIGHT - 200) / DIVE.mass).toBeCloseTo(7.5, 6);
  });
});

describe('the fall', () => {
  it('starts with 10 m/s² and only the weight', () => {
    const d = new DiveModel();
    expect(d.acceleration).toBe(10);
    expect(d.resistance).toBe(0);
    expect(d.phase).toBe('A');
  });
  it('falls at 38 m/s after 5 s, 48 m/s after 10 s and 49.6 m/s after 14 s', () => {
    // by hand: v = 50 tanh(t ÷ 5)
    for (const [t, v] of [[5, 38.08], [10, 48.2], [14, 49.63]]) {
      const d = new DiveModel();
      until(d, () => d.t >= t);
      expect(Math.abs(d.v - v)).toBeLessThan(0.1);
      expect(d.v).toBeCloseTo(50 * Math.tanh(d.t / 5), 2);
    }
  });
  it('comes within 1% of 50 m/s after 13.2 s, and has fallen some 490 m', () => {
    const d = new DiveModel();
    until(d, () => d.topAt !== null);
    expect(d.topAt!).toBeCloseTo(13.24, 1);
    expect(DIVE.height - d.h).toBeGreaterThan(480);
    expect(DIVE.height - d.h).toBeLessThan(500);
    expect(NEAR_TOP).toBeCloseTo(49.5, 6);
  });
  it('opened at 500 m: air resistance peaks near 2260 N, and 4 s and 110 m later it falls at 6 m/s', () => {
    const d = new DiveModel();
    until(d, () => d.h <= 500);
    expect(d.v).toBeGreaterThan(49.9);
    d.open();
    until(d, () => d.v <= 6);
    expect(d.peak).toBeGreaterThan(2240);
    expect(d.peak).toBeLessThan(2280);
    expect(d.t - d.openedAt!.t).toBeCloseTo(4, 0);
    expect(d.openedAt!.h - d.h).toBeGreaterThan(105);
    expect(d.openedAt!.h - d.h).toBeLessThan(115);
  });
  it('never goes up: the velocity is downwards all the way', () => {
    const d = dive(500);
    for (let i = 1; i < d.samples.length; i++) expect(d.samples[i].h).toBeLessThanOrEqual(d.samples[i - 1].h);
    expect(Math.min(...d.samples.slice(1).map((s) => s.v))).toBeGreaterThan(0);
  });
});

describe('the landing', () => {
  it.each([[500, 5], [300, 5], [120, 5]])('opened at %i m: down at %i m/s, safe', (h, v) => {
    const d = dive(h);
    expect(d.v).toBeCloseTo(v, 1);
    expect(d.landedSafely).toBe(true);
  });
  it.each([[100, 14], [80, 28], [40, 45]])('opened at %i m: down at %i m/s, a crash', (h, v) => {
    const d = dive(h);
    expect(Math.abs(d.v - v)).toBeLessThan(1.2);
    expect(d.landedSafely).toBe(false);
  });
  it('never opened: down at 50 m/s', () => {
    const d = dive(null);
    expect(d.v).toBeCloseTo(50, 1);
    expect(d.landedSafely).toBe(false);
  });
  it('stops on a roof as on the ground', () => {
    const d = new DiveModel(100);
    d.open();
    while (!d.down) d.step(0.1, 9);
    expect(d.h).toBe(9);
  });
});

describe('the graph', () => {
  it('has the five parts A to E in order, and they join up', () => {
    const p = phases(dive(500));
    expect(p.map((x) => x.phase)).toEqual(['A', 'B', 'C', 'D', 'E']);
    for (let i = 1; i < p.length; i++) expect(p[i].from).toBe(p[i - 1].to);
    // A: the first 1.6 s, while air resistance is less than 80 N
    expect(p[0].to).toBeGreaterThan(1.5);
    expect(p[0].to).toBeLessThan(1.8);
    // D: from the handle to within 5% of 5 m/s
    expect(p[3].to - p[3].from).toBeGreaterThan(4);
    expect(p[3].to - p[3].from).toBeLessThan(4.8);
  });
  it('gives the moment between two points', () => {
    const m = momentAt([{ t: 0, v: 0 }, { t: 2, v: 10 }], 0.5);
    expect(m.v).toBeCloseTo(2.5, 9);
  });
});

describe('the climb', () => {
  it('takes 43 s on the screen to 1500 m, at 7.5 m/s shown five times faster', () => {
    expect(climbTime()).toBeCloseTo(43, 6);
    expect(CLIMB.speed * CLIMB.clock).toBe(37.5);
    expect(climbHeight(0)).toBe(0);
    expect(climbHeight(climbTime())).toBeCloseTo(1500, 6);
    expect(climbHeight(20) - climbHeight(19)).toBeCloseTo(37.5, 6);
    for (let t = 1; t <= 43; t++) expect(climbHeight(t)).toBeGreaterThan(climbHeight(t - 1));
  });
});

describe('the points', () => {
  it('are best for a call close to 50 m/s', () => {
    expect(callPoints(49.8)).toBe(300);
    expect(callPoints(48)).toBe(220);
    expect(callPoints(45)).toBe(140);
    expect(callPoints(38)).toBe(60);
    expect(callPoints(30)).toBe(0);
    expect(callPoints(50, 30)).toBe(200);
  });
  it('are best for opening above the line and landing in the middle', () => {
    expect([openPoints(620), openPoints(450), openPoints(150)]).toEqual([300, 150, 40]);
    expect([landPoints(2, true), landPoints(5, true), landPoints(8, true), landPoints(11, true), landPoints(30, true), landPoints(90, false)]).toEqual([200, 170, 140, 110, 60, 0]);
    expect(RINGS.map((r) => r.r)).toEqual([3, 6, 9, 12]);
  });
  it('add up to 1000', () => expect(MAX_SCORE).toBe(1000));
});
