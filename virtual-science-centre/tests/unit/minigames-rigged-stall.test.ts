import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { LETTERS, MAX, percent, POINTS, ROUNDS, STALLS, StallsModel, TOKENS } from '../../src/minigames/games/rigged-stall.model';
import { SECTORS } from '../../src/world/fair/stalls';
import { winners } from '../../src/world/fair/prizewheel';

const game = MINIGAMES.find((g) => g.id === 'rigged-stall')!;
const go = (m: StallsModel, stall: number): boolean => {
  const s = m.spin(stall)!;
  m.count(stall, s.win);
  return s.win;
};
/** tests every stall `each` times and names the one with the fewest wins */
const play = (seed: number, each: number): number => {
  const m = new StallsModel(seed);
  while (!m.over) {
    for (let i = 0; i < each; i++) for (let s = 0; s < STALLS; s++) go(m, s);
    const least = m.tally.reduce((a, t, i) => (t.wins < m.tally[a].wins ? i : a), 0);
    expect(m.name(least)).toBe(true);
    m.next();
  }
  return m.score;
};
const mean = (each: number): number => Array.from({ length: 300 }, (_, i) => play(i + 1, each)).reduce((a, b) => a + b, 0) / 300;

describe('which stall is rigged', () => {
  it('the card says what the model does', () => {
    expect(game.rounds).toBe(ROUNDS.length);
    expect(game.maxScore).toBe(MAX);
    expect(MAX).toBe(924);
    expect(game.rules.join(' ')).toContain(`${TOKENS} tokens`);
    expect(game.rules.join(' ')).toContain(`worth ${POINTS.right} points, and ${POINTS.token} more`);
    expect(ROUNDS.map((r) => `1 in ${SECTORS / r.winning}`)).toEqual(ROUNDS.map((r) => r.says));
    for (const r of ROUNDS) expect(r.cheat).toBeLessThan(r.winning / SECTORS / 2);
  });
  it('honest stalls give the chance they say, and the rigged one far less', () => {
    const wins = [0, 0];
    const spins = [0, 0];
    for (let seed = 1; seed <= 200; seed++) {
      const m = new StallsModel(seed);
      for (let i = 0; i < TOKENS; i++) {
        const s = i % 3;
        const k = s === m.cheat ? 1 : 0;
        spins[k]++;
        if (go(m, s)) wins[k]++;
      }
      expect(m.canSpin).toBe(false);
      expect(m.spin(0)).toBeNull();
    }
    expect(wins[0] / spins[0]).toBeCloseTo(0.5, 1);
    expect(wins[1] / spins[1]).toBeCloseTo(ROUNDS[0].cheat, 1);
  });
  it('a wheel stops on a sector that fits its result', () => {
    const m = new StallsModel(5);
    const w = winners(SECTORS, m.now.winning);
    for (let i = 0; i < TOKENS; i++) {
      const s = m.spin(i % 3)!;
      expect(w[s.sector]).toBe(s.win);
    }
  });
  it('every stall must be tried before one is named, and tokens left are points', () => {
    const m = new StallsModel(9);
    go(m, 0);
    go(m, 1);
    expect(m.name(m.cheat)).toBe(false);
    go(m, 2);
    expect(m.name(m.cheat)).toBe(true);
    expect(m.score).toBe(200 + 4 * 27);
    m.next();
    expect([m.round, m.tokens, m.phase]).toEqual([1, TOKENS, 'play']);
    for (let s = 0; s < 3; s++) go(m, s);
    m.name((m.cheat + 1) % 3);
    expect(m.points[1]).toBe(0);
  });
  it('testing pays: a few spins beat a guess, and careful play reaches silver', () => {
    expect(mean(5)).toBeGreaterThan(mean(1) + 100);
    expect(mean(6)).toBeGreaterThan(560);
    expect(game.medals.silver).toBe(3 * POINTS.right);
    // gold: all three right with no more than 18 or 19 tokens spent a round
    expect(game.medals.gold).toBeLessThanOrEqual(3 * (200 + 4 * 12));
  });
  it('tells how often an honest wheel does as badly', () => {
    const m = new StallsModel(1);
    m.tally[0] = { spins: 10, wins: 1 };
    // round 1: (1 + 10) / 1024
    expect(m.luck(0)).toBeCloseTo(11 / 1024, 9);
    expect([percent(11 / 1024), percent(0.2), percent(0.0005), percent(0.75 ** 6)]).toEqual(['1.1%', '20%', 'less than 0.1%', '18%']);
    expect(LETTERS.length).toBe(STALLS);
  });
});
