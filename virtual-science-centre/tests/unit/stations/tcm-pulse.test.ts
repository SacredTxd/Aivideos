import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PULSE, station } from '../../../src/stations/data/tcm/tcm-pulse';
import { DEPTH, PulseModel, beatShape, clearness, perBreath, perMinute, speedWord, under } from '../../../src/stations/sims/tcm/tcm-pulse.model';
import { ANCHORS } from '../../../src/world/tcm/layout';
import { ringOf } from '../../../src/core/anchor';

const run = (m: PulseModel, seconds: number, dt = 1 / 60): number => {
  let beats = 0;
  for (let t = 0; t < seconds - 1e-9; t += dt) beats += m.step(dt);
  return beats;
};
const lay = (m: PulseModel) => {
  m.place = { along: PULSE.guan, across: PULSE.artery };
  m.depth = DEPTH.medium;
};
/** counts one pulse from the stopwatch's start to its end, whatever the moment it is pressed */
const count = (m: PulseModel): number => {
  expect(m.start()).toBe(true);
  for (let i = 0; i < 60 * 40 && m.stage === 'count'; i++) m.step(1 / 60);
  expect(m.stage).toBe('set');
  return m.clock.beats;
};

describe('the pulse: the figures', () => {
  it('36 beats in 30 s is 72 a minute, and 33 beats in 15 s is 132 a minute', () => {
    expect(perMinute(36, 30)).toBe(72);
    expect(36 * 2).toBe(PULSE.rest);
    expect(perMinute(33, 15)).toBe(132);
    expect(33 * 4).toBe(PULSE.stairs);
    expect(station.explain[1]).toContain('36 × 2 = 72 beats per minute');
    expect(station.explain[1]).toContain('33 × 4 = 132 beats per minute');
    expect(PULSE.stairs - PULSE.rest).toBe(60);
  });
  it('72 beats and 16 breaths a minute make 4.5 beats to a breath, inside the traditional four to five', () => {
    expect(perBreath(PULSE.rest, PULSE.breaths)).toBe(4.5);
    expect(station.explain[2]).toContain('72 ÷ 16 = 4.5 beats to a breath');
    // the traditional bounds in beats a minute lie close to four and to five and a half beats of the same breath
    expect(PULSE.slow / PULSE.breaths).toBeCloseTo(3.75, 9);
    expect(PULSE.rapid / PULSE.breaths).toBeCloseTo(5.6, 1);
    expect([speedWord(59), speedWord(60), speedWord(72), speedWord(90), speedWord(91), speedWord(132)]).toEqual(['slow', 'normal', 'normal', 'normal', 'rapid', 'rapid']);
  });
  it('the check: 35 in 30 s is 70, 31 in 15 s is 124, a rise of 54', () => {
    expect(perMinute(35, 30)).toBe(70);
    expect(perMinute(31, 15)).toBe(124);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(124 - 70);
    expect(check.feedback).toContain('124 − 70 = 54');
  });
  it('the diagram shows the same working, and its two traces hold the beats of 5 s', () => {
    const svg = readFileSync('src/stations/diagrams/tcm-pulse.svg', 'utf8');
    for (const s of ['36 × 2 = 72 beats per minute', '33 × 4 = 132 beats per minute', '36 beats in 30 s', '33 beats in 15 s']) expect(svg).toContain(s);
    expect((5 * PULSE.rest) / 60).toBe(6);
    expect((5 * PULSE.stairs) / 60).toBe(11);
    const [rest, stairs] = [...svg.matchAll(/<path d="(M[^"]+)" stroke="#(?:0b6f8c|c23a2b)"\/>/g)].map((m) => m[1].slice(1).split('L').map((p) => p.split(' ').map(Number)));
    const peaks = (pts: number[][], top: number) => pts.filter((p, i) => p[1] < top && (pts[i - 1]?.[1] ?? 999) >= p[1] && (pts[i + 1]?.[1] ?? 999) > p[1]).length;
    expect(peaks(rest, 180)).toBe(6);
    expect(peaks(stairs, 225)).toBe(11);
  });
});

describe('the pulse: what the fingers find', () => {
  it('a beat is felt only over the artery, on the side of the thumb', () => {
    expect(under(PULSE.guan, PULSE.artery)).toBe('artery');
    expect(under(PULSE.guan, 0)).toBe('tendons');
    expect(under(PULSE.guan, 2.7)).toBe('bone');
    expect(under(PULSE.guan, -1.8)).toBe('little');
    expect(under(0, PULSE.artery)).toBe('hand');
    expect(under(5, PULSE.artery)).toBe('muscle');
    expect(under(PULSE.guan, 5)).toBe('off');
    const m = new PulseModel();
    expect(m.felt).toBe(0);
    m.place = { along: PULSE.guan, across: 0 };
    m.depth = DEPTH.medium;
    expect(m.felt).toBe(0);
    lay(m);
    expect(m.felt).toBe(1);
  });
  it('it is clearest at medium pressure, faint under a light touch and nearly gone when the artery is squeezed shut', () => {
    expect(clearness(DEPTH.medium)).toBe(1);
    expect(clearness(DEPTH.light)).toBeGreaterThan(0.35);
    expect(clearness(DEPTH.light)).toBeLessThan(0.6);
    expect(clearness(DEPTH.hard)).toBeLessThan(0.2);
    expect(beatShape(0.12)).toBeCloseTo(1, 1);
    expect(beatShape(0.9)).toBeLessThan(0.02);
  });
  it('the stopwatch does not start without a clear beat', () => {
    const m = new PulseModel();
    expect(m.start()).toBe(false);
    lay(m);
    m.depth = DEPTH.light;
    expect(m.start()).toBe(false);
    m.depth = DEPTH.hard;
    expect(m.start()).toBe(false);
    m.depth = DEPTH.medium;
    expect(m.start()).toBe(true);
  });
  it('exactly 36 and 33 beats fall in the counting time, whenever the stopwatch is pressed', () => {
    for (const wait of [0, 0.13, 0.4, 0.71, 1.02, 3.3]) {
      const m = new PulseModel();
      lay(m);
      run(m, wait);
      expect(count(m), `rest, after ${wait} s`).toBe(36);
      m.dial = 72;
      expect(m.check()).toBe('right');
      m.climb(1);
      expect(m.rate).toBe(132);
      run(m, wait);
      expect(count(m), `stairs, after ${wait} s`).toBe(33);
    }
  });
  it('a count breaks off if the fingers lose the beat', () => {
    const m = new PulseModel();
    lay(m);
    m.start();
    run(m, 5);
    m.depth = DEPTH.hard;
    run(m, 0.1);
    expect(m.stage).toBe('feel');
    expect(m.clock.t).toBe(0);
  });
});

describe('the pulse: the rate on the dial', () => {
  const ready = () => {
    const m = new PulseModel();
    lay(m);
    count(m);
    return m;
  };
  it('takes a count that is one beat out, but not two', () => {
    const m = ready();
    for (const [dial, want] of [[70, 'right'], [72, 'right'], [74, 'right'], [69, 'low'], [75, 'high'], [36, 'count'], [35, 'count'], [40, 'low']] as const) {
      m.dial = dial;
      expect(m.verdict(), String(dial)).toBe(want);
    }
  });
  it('one beat out in 15 s is four beats a minute', () => {
    expect(perMinute(PULSE.tolerance, 15)).toBe(4);
    const m = ready();
    m.dial = 72;
    m.check();
    m.climb(1);
    count(m);
    for (const [dial, want] of [[128, 'right'], [136, 'right'], [127, 'low'], [137, 'high'], [33, 'count']] as const) {
      m.dial = dial;
      expect(m.verdict(), String(dial)).toBe(want);
    }
  });
  it('the whole way: find, count, set, climb, count, set, explain', () => {
    const m = ready();
    expect(m.check()).toBe('low');
    m.again();
    expect(m.stage).toBe('feel');
    count(m);
    m.turn(12);
    expect(m.dial).toBe(72);
    expect(m.check()).toBe('right');
    expect(m.found).toEqual({ rest: 72, stairs: null });
    expect(m.stage).toBe('climb');
    m.climb(0.5);
    expect(m.rate).toBe(102);
    m.climb(0.2);
    expect(m.climbed).toBe(0.5);
    m.climb(1);
    expect(m.felt).toBeCloseTo(PULSE.stronger, 9);
    count(m);
    m.turn(60);
    expect(m.check()).toBe('right');
    expect(m.stage).toBe('why');
    expect(m.explain(0)).toBe(false);
    expect(m.solved).toBe(false);
    expect(m.explain(PULSE.reason)).toBe(true);
    expect(m.solved).toBe(true);
    expect(PULSE.reasons[PULSE.reason]).toContain('oxygen and glucose');
  });
});

describe('the pulse table in the hall', () => {
  it('keeps its ring 2.4 m clear of every other ring in the hall', () => {
    const [x, , z] = ringOf(ANCHORS['tcm-pulse']);
    for (const [id, a] of Object.entries(ANCHORS)) {
      if (id === 'tcm-pulse') continue;
      const [x2, , z2] = ringOf(a);
      expect(Math.hypot(x - x2, z - z2), id).toBeGreaterThan(2.4);
    }
  });
  it('says nothing with a semicolon or a long dash', () => {
    const text = [station.title, station.tryIt, ...station.explain, ...station.checks.flatMap((c) => [c.prompt, c.feedback, ...(c.kind === 'mcq' ? c.options : [])]), ...PULSE.reasons].join(' ');
    expect(text).not.toMatch(/[;—]/);
  });
});
