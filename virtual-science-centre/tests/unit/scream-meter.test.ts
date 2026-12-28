import { describe, expect, it } from 'vitest';
import { minigames, quests, visits } from '../../src/game/halls/fair';
import { decibels, drops, Meter, MOST, rideTime, RULES, ScreamModel, type How } from '../../src/minigames/games/scream-meter.model';
import { CoasterRun, trackAt } from '../../src/world/fair/rides.model';

const DT = 1 / 60;
/** One whole ride. `loud` is the meter's reading at a time (microphone); `press` the times of the presses (by hand). */
function ride(how: How, loud: (t: number) => number = () => 0, press: number[] = []): ScreamModel {
  const m = new ScreamModel(how);
  const left = [...press];
  for (let t = 0; t < rideTime(); t += DT) {
    m.step(DT, t, loud(t));
    while (left.length && left[0] <= t) {
      m.press();
      left.shift();
    }
  }
  return m;
}
const during = (t: number): boolean => drops().some((d) => t >= d.start && t <= d.end);

describe('the drops', () => {
  it('are the three stretches on which the track goes down, long enough to scream on and far enough apart to be counted down to', () => {
    const D = drops();
    expect(D).toHaveLength(3);
    D.forEach((d, i) => {
      expect(d.end - d.start).toBeGreaterThan(2);
      if (i) expect(d.start - D[i - 1].end).toBeGreaterThan(3 * RULES.beat + 0.5);
    });
    // on each the car loses more than 10 m of height and gains speed
    const run = new CoasterRun();
    const at = (time: number) => {
      while (run.time < time) run.step(DT);
      return { y: trackAt(run.s).y, v: run.v };
    };
    for (const d of D) {
      const [a, b] = [at(d.start), at(d.end)];
      expect(a.y - b.y).toBeGreaterThan(10);
      expect(b.v).toBeGreaterThan(a.v + 5);
    }
  });

  it('are worth 1000 points together, the most the game can score', () => {
    expect(drops().reduce((n, d) => n + d.points, 0)).toBe(MOST);
    expect(minigames.find((g) => g.id === 'scream-meter')!.maxScore).toBe(MOST);
  });
});

describe('the meter', () => {
  it('measures the level in decibels: ten times the amplitude is 20 dB more', () => {
    const tone = (a: number) => Array.from({ length: 2048 }, (_, i) => a * Math.sin((i / 2048) * Math.PI * 2 * 40));
    // the root mean square of a full sine wave is 1/√2 of its amplitude, which is 3 dB down
    expect(decibels(tone(1))).toBeCloseTo(-3.01, 1);
    expect(decibels(tone(0.1)) - decibels(tone(0.01))).toBeCloseTo(20, 3);
    expect(decibels([0, 0, 0])).toBe(-100);
  });

  it('listens to the room first, then reads 0 in a quiet room and 100 near the top of the microphone', () => {
    for (const room of [-75, -48, -35]) {
      const m = new Meter();
      for (let t = 0; t <= RULES.room; t += DT) expect(m.read(room, DT)).toBe(0);
      expect(m.ready).toBe(true);
      expect(m.read(room, DT)).toBe(0);
      expect(m.read(Meter.top, DT)).toBe(1);
      expect(m.read(0, DT)).toBe(1);
      const half = m.read((m.quiet + Meter.top) / 2, DT);
      expect(half).toBeCloseTo(0.5, 6);
    }
  });
});

describe('a ride with the microphone', () => {
  it('scores for loudness on the way down: louder scores more, and full loudness scores everything', () => {
    const at = (k: number) => ride('mic', (t) => (during(t) ? k : 0)).score;
    expect(at(0)).toBe(0);
    expect(at(1)).toBe(MOST);
    expect(at(0.5)).toBe(MOST / 2);
    expect(at(0.8)).toBeGreaterThan(at(0.7));
  });

  it('counts the loudest half second, so a short scream is as good as a long one, and a clap is not', () => {
    const short = ride('mic', (t) => (drops().some((d) => t > d.start + 0.5 && t < d.start + 1.1) ? 1 : 0));
    expect(short.score).toBeGreaterThan(MOST * 0.97);
    const clap = ride('mic', (t) => (drops().some((d) => t > d.start + 0.5 && t < d.start + 0.55) ? 1 : 0));
    expect(clap.score).toBeLessThan(MOST * 0.15);
  });

  it('gives nothing for a scream at the wrong time, and takes a little away, up to a limit', () => {
    const [first, second] = drops();
    const early = ride('mic', (t) => (during(t) ? 0.5 : t > first.start - 3 && t < first.start - 2 ? 1 : 0));
    expect(early.early).toBe(1);
    expect(early.score).toBe(MOST / 2 - RULES.early.cost);
    // on and on from beginning to end: the points of the drops, less the blunders
    const always = ride('mic', () => 1);
    expect(always.lost).toBeGreaterThan(0);
    expect(always.lost).toBeLessThanOrEqual(RULES.early.most);
    // a scream that rings on a moment after the drop is no blunder, nor is trying the meter out on the way up
    const kind = ride('mic', (t) => (t < first.start - RULES.watch - 1 || (t > first.start && t < first.end + 0.8) || (t > second.start && t < second.end + 0.8) ? 1 : 0));
    expect(kind.early).toBe(0);
    // and the score never goes below nothing
    expect(ride('mic', (t) => (during(t) ? 0 : 1)).score).toBeGreaterThanOrEqual(0);
  });
});

describe('a ride without a microphone', () => {
  it('scores for the moment of the press: at the edge the loudest, later less, for up to half the points', () => {
    const at = (off: number) => ride('hand', undefined, drops().map((d) => d.start + off));
    expect(at(0).score).toBe(MOST * RULES.hand);
    expect(at(0.3).score).toBeLessThan(at(0.1).score);
    expect(at(1.5).score).toBe(MOST * RULES.hand * RULES.least);
    expect(at(0).results.map((r) => r.loud)).toEqual([100, 100, 100]);
  });

  it('allows one scream for each drop, and pressing all the time does not pay', () => {
    const mash = ride('hand', undefined, Array.from({ length: 200 }, (_, i) => i * 0.25));
    expect(mash.early).toBeGreaterThan(3);
    expect(mash.score).toBeLessThan(MOST * RULES.hand * 0.8);
  });
});

describe('the cue', () => {
  it('counts 3, 2, 1 to every drop, and says scream for exactly as long as the car goes down', () => {
    const m = new ScreamModel('mic');
    const seen: string[] = [];
    for (let t = 0; t < rideTime(); t += DT) {
      m.step(DT, t, 0);
      const c = m.cue;
      const k = c.kind === 'count' ? String(c.n) : c.kind;
      if (seen[seen.length - 1] !== k) seen.push(k);
      if (Math.abs(t - drops()[0].start) > DT && t < drops()[2].end - DT) expect(c.kind === 'scream', `at ${t}`).toBe(drops().some((d) => t >= d.start && t < d.end));
    }
    expect(seen).toEqual(['wait', '3', '2', '1', 'scream', 'wait', '3', '2', '1', 'scream', 'wait', '3', '2', '1', 'scream', 'home']);
  });
});

it('has a quest that waits for its score', () => {
  expect(visits).toContain('mini-scream-meter');
  expect(quests.find((q) => q.id === 'fair-scream')!.steps[0].targets).toEqual(['mini-scream-meter']);
});
