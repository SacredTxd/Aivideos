import { describe, expect, it } from 'vitest';
import { minigames, quests, visits } from '../../src/game/halls/beach';
import { BARS, ChoirModel, HZ, INTERVALS, makeRounds, POINTS, TUNES } from '../../src/minigames/games/campfire-choir.model';

const RULE = minigames.find((g) => g.id === 'campfire-choir')!;

/** Play a whole game. `reply` seconds pass before the first answer of a try and between two notes; `ear` is how often a first try is right. */
function play(seed: number, reply: number, between: number, right: (index: number, attempt: number) => boolean): ChoirModel {
  const m = new ChoirModel(seed, RULE.seconds!);
  m.start();
  let wait = reply;
  for (let i = 0; i < 20000 && m.phase !== 'over'; i++) {
    m.step(0.02);
    if (m.phase !== 'answer') {
      wait = reply;
      continue;
    }
    wait -= 0.02;
    if (wait > 0) continue;
    wait = between;
    const { kind, given, notes } = m.round;
    const want = notes[m.struck.length];
    // a wrong answer: the other side of the given bar, or the bar next to the right one
    const miss = kind === 'higher' ? given! - Math.sign(want - given!) : want === 0 ? 1 : want - 1;
    m.strike(right(m.index, m.attempt) ? want : miss);
  }
  return m;
}

describe('the notes', () => {
  it('are in equal temperament from A4 = 440 Hz', () => {
    const table = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
    HZ.forEach((f, i) => expect(f).toBeCloseTo(table[i], 2));
    expect(HZ[7] / HZ[0]).toBeCloseTo(2, 9);
    expect(INTERVALS[4]).toBe('a fifth');
    expect(HZ[4] / HZ[0]).toBeCloseTo(1.5, 2);
  });
});

describe('the rounds', () => {
  it('get harder: higher or lower, then a note to find, then tunes', () => {
    for (let seed = 1; seed < 200; seed++) {
      const rounds = makeRounds(seed);
      expect(rounds.slice(0, 3).every((r) => r.kind === 'higher')).toBe(true);
      expect(rounds.slice(0, 3).map((r) => Math.abs(r.notes[0] - r.given!))).toEqual([4, 2, 1]);
      expect(rounds.slice(0, 3).every((r) => r.given! > 0 && r.given! < BARS - 1)).toBe(true);
      expect(rounds.slice(3, 8).every((r) => r.kind === 'find' && r.given === 0 && r.notes[0] > 0)).toBe(true);
      expect(rounds.slice(3, 5).every((r) => r.notes[0] <= 2)).toBe(true);
      expect(rounds.slice(8).every((r) => r.kind === 'tune')).toBe(true);
      expect(rounds.slice(8, 11).every((r) => r.notes.length === 4)).toBe(true);
      expect(rounds.slice(11).every((r) => r.notes.length === 5)).toBe(true);
      for (const r of rounds) for (const n of [...r.notes, r.given ?? 0]) expect(n >= 0 && n < BARS).toBe(true);
    }
  });
  it('are the same for the same seed', () => {
    expect(makeRounds(7)).toEqual(makeRounds(7));
    expect(makeRounds(7)).not.toEqual(makeRounds(8));
  });
  it('has tunes of the right length', () => {
    expect(TUNES.four.every((t) => t.length === 4)).toBe(true);
    expect(TUNES.five.every((t) => t.length === 5)).toBe(true);
  });
});

describe('a round', () => {
  const ready = (seed: number, kind: 'higher' | 'find' | 'tune') => {
    const m = new ChoirModel(seed, 75);
    m.start();
    m.index = m.rounds.findIndex((r) => r.kind === kind);
    while (m.phase !== 'answer') m.step(0.02);
    m.heard();
    return m;
  };
  it('sings the notes one after another, and lights only the given one on a first try', () => {
    const m = new ChoirModel(3, 75);
    m.start();
    const heard = [];
    while (m.phase === 'singing') {
      m.step(0.02);
      heard.push(...m.heard());
    }
    expect(heard.map((h) => h.bar)).toEqual(m.line);
    expect(heard.map((h) => h.lit)).toEqual([true, false]);
  });
  it('takes any bar on the right side for higher or lower, and lets the given bar be struck to compare', () => {
    const m = ready(5, 'higher');
    const { given, notes } = m.round;
    m.strike(given!);
    expect(m.phase).toBe('answer');
    m.strike(notes[0] > given! ? 7 : 0);
    expect(m.outcome?.right).toBe(true);
    expect(m.score).toBe(POINTS.higher.base + POINTS.higher.quick);
  });
  it('shows the notes on the bars after a miss, and gives a second try for half the points', () => {
    const m = ready(5, 'tune');
    const want = m.round.notes;
    m.strike(want[0]);
    m.strike((want[1] + 1) % 8);
    expect(m.outcome?.right).toBe(false);
    const heard = [];
    while ((m.phase as string) !== 'answer') {
      m.step(0.02);
      heard.push(...m.heard());
    }
    expect(heard.filter((h) => h.by === 'singer').map((h) => h.bar)).toEqual(want);
    expect(heard.filter((h) => h.by === 'singer').every((h) => h.lit)).toBe(true);
    for (const n of want) m.strike(n);
    expect(m.outcome?.right).toBe(true);
    expect(m.score).toBe(POINTS.tune.second);
  });
  it('gives more points for a quick answer', () => {
    const slow = ready(5, 'find');
    for (let i = 0; i < 300; i++) slow.step(0.02);
    slow.strike(slow.round.notes[0]);
    expect(slow.score).toBe(POINTS.find.base);
    const quick = ready(5, 'find');
    quick.strike(quick.round.notes[0]);
    expect(quick.score).toBe(POINTS.find.base + POINTS.find.quick);
  });
});

describe('a game', () => {
  it('ends when the time is up', () => {
    const m = play(11, 1, 0.5, () => true);
    expect(m.phase).toBe('over');
    expect(m.timeLeft).toBe(0);
  });
  it('has medals within reach, and a highest score nobody can pass', () => {
    // an instant and faultless player; a good one who
    // misses one round in five; one who misses every other round; one who only guesses a first note and needs the bars to show the rest
    const scores = (reply: number, between: number, right: (i: number, a: number) => boolean) => Array.from({ length: 20 }, (_, s) => play(s + 1, reply, between, right).score);
    expect(Math.max(...scores(0.02, 0.02, () => true))).toBeLessThanOrEqual(RULE.maxScore);
    expect(Math.min(...scores(1.0, 0.45, (i) => i % 5 !== 4))).toBeGreaterThanOrEqual(RULE.medals.gold);
    expect(Math.min(...scores(1.4, 0.6, (i) => i % 2 === 0))).toBeGreaterThanOrEqual(RULE.medals.silver);
    expect(Math.min(...scores(1.6, 0.6, (i, a) => a === 2 || i === 0))).toBeGreaterThanOrEqual(RULE.medals.bronze);
    expect(RULE.medals.bronze).toBeLessThan(RULE.medals.silver);
    expect(RULE.medals.silver).toBeLessThan(RULE.medals.gold);
  });
});

describe('the hall', () => {
  it('opens the game once the campfire station is done', () => {
    expect(RULE.requires).toBe('beach-campfire');
  });
  it('says that the game is best with sound, and lists what its quests visit', () => {
    expect(RULE.rules.join(' ')).toMatch(/best with (the )?sound on/i);
    for (const q of quests) for (const s of q.steps) if (s.kind === 'visit') for (const t of s.targets) expect(visits).toContain(t);
  });
});
