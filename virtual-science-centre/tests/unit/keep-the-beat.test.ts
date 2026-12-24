import { describe, expect, it } from 'vitest';
import { minigames } from '../../src/game/halls/body';
import { BeatGame, BEATS, EXTRA, FULL, LEAD, LONG, partAt, pulseShape, qualityOf, rateAt, RATES, TOP, WINDOW } from '../../src/minigames/games/keep-the-beat.model';

const RULE = minigames.find((g) => g.id === 'keep-the-beat')!;

/** Play with an error for each beat, in seconds, and extra squeezes at the given times. */
function play(error: (i: number) => number | null, extras: number[] = []): BeatGame {
  const g = new BeatGame();
  const times = [...BEATS.map((b, i) => ({ t: b, e: error(i) })).filter((x) => x.e !== null).map((x) => x.t + x.e!), ...extras].sort((a, b) => a - b);
  const dt = 1 / 240;
  for (let i = 0; !g.done; i++) {
    g.tick(dt);
    while (times.length && times[0] <= g.t) {
      times.shift();
      g.squeeze();
    }
    if (i > 1e5) throw new Error('never over');
  }
  return g;
}

describe('the pulse rate', () => {
  it('starts at rest, rises for the sprint and falls again', () => {
    expect(rateAt(0)).toBe(70);
    expect(rateAt(9)).toBe(70);
    expect(rateAt(14)).toBeCloseTo((70 + 155) / 2, 9);
    expect(rateAt(23)).toBe(155);
    expect(rateAt(40)).toBe(85);
    expect(rateAt(33)).toBeLessThan(155);
    expect([0, 12, 23, 33].map(partAt)).toEqual(['rest', 'faster', 'sprint', 'slower']);
  });
  it('is the one the rules tell', () => {
    const text = RULE.rules.join(' ');
    expect(text).toContain(`${RATES.rest} beats per minute`);
    expect(text).toContain(`speeds up to ${RATES.sprint}`);
    expect(text).toContain(`loses ${EXTRA} points`);
    expect(RULE.seconds).toBe(LONG);
    expect(RULE.maxScore).toBe(TOP);
  });
  it('sets the time between the beats: 60 s shared by the beats of a minute', () => {
    expect(BEATS[0]).toBeCloseTo(LEAD, 2);
    expect(BEATS[1] - BEATS[0]).toBeCloseTo(60 / 70, 2);
    const fast = BEATS.filter((b) => b > 20 && b < 26.5);
    for (let i = 1; i < fast.length; i++) expect(fast[i] - fast[i - 1]).toBeCloseTo(60 / 155, 2);
    expect(BEATS[BEATS.length - 1]).toBeLessThanOrEqual(LONG);
    expect(BEATS.length).toBeGreaterThan(60);
    expect(BEATS.length).toBeLessThan(75);
  });
  it('never brings two beats so close that one squeeze could be meant for both', () => {
    for (let i = 1; i < BEATS.length; i++) expect(BEATS[i] - BEATS[i - 1]).toBeGreaterThan(2 * WINDOW);
  });
});

describe('the points', () => {
  it('are 1000 for every squeeze on the beat', () => {
    const g = play(() => 0);
    expect(g.score).toBe(1000);
    expect(g.onBeat).toBe(BEATS.length);
    expect(g.extras).toBe(0);
  });
  it('fall evenly with the distance from the line, early or late', () => {
    expect(qualityOf(0)).toBe(1);
    expect(qualityOf(FULL)).toBeCloseTo(1, 9);
    expect(qualityOf(-(FULL + WINDOW) / 2)).toBeCloseTo(0.5, 9);
    expect(qualityOf(WINDOW)).toBe(0);
    const late = play(() => 0.08).score;
    expect(late).toBeGreaterThan(RULE.medals.silver - 60);
    expect(late).toBeLessThan(RULE.medals.gold);
    expect(play((i) => (i % 2 ? 0.12 : -0.12)).score).toBeLessThan(RULE.medals.silver);
  });
  it('are nothing for beats that nobody squeezed for', () => {
    expect(play(() => null).score).toBe(0);
    expect(play(() => null).marks.every((m) => m.call === 'missed')).toBe(true);
    const half = play((i) => (i % 2 ? null : 0));
    expect(half.score / 1000).toBeCloseTo(half.hits / BEATS.length, 2);
  });
  it('are lost for extra squeezes, so hammering does not pay', () => {
    expect(play(() => 0, [BEATS[0] + 0.4, BEATS[1] + 0.4, BEATS[2] + 0.4]).score).toBe(1000 - 3 * EXTRA);
    const every = Array.from({ length: 400 }, (_, i) => i * 0.1);
    expect(play(() => null, every).score).toBeLessThan(RULE.medals.bronze);
  });
  it('are never below 0', () => {
    expect(play(() => null, Array.from({ length: 20 }, (_, i) => 0.1 + i * 0.1)).score).toBe(0);
  });
});

describe('the trace', () => {
  it('shows one tall pulse after each beat', () => {
    expect(pulseShape(-0.1)).toBe(0);
    expect(pulseShape(0.1)).toBeGreaterThan(0.95);
    expect(pulseShape(0.24)).toBeLessThan(0.45);
    expect(pulseShape(0.5)).toBeLessThan(0.02);
  });
});
