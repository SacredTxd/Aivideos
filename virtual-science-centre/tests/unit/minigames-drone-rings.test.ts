import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { EACH, MAX, POINTS, RingsModel } from '../../src/minigames/games/drone-rings.model';
import { ROUNDS } from '../../src/stations/sims/sky/curves';

const game = MINIGAMES.find((g) => g.id === 'drone-rings')!;
const fly = (m: RingsModel, p: readonly number[]): void => {
  m.p = [...p];
  expect(m.fly()).toBe(true);
  for (let i = 0; m.phase === 'fly' && i < 1000; i++) m.step(1 / 30);
};

describe('drone rings', () => {
  it('the card says what the model does', () => {
    expect(game.rounds).toBe(ROUNDS.length);
    expect(game.maxScore).toBe(MAX);
    expect(game.rules.join(' ')).toContain('On the second 160, then 120 and 80');
    expect(POINTS).toEqual([200, 160, 120, 80]);
  });
  it('the right numbers at once give the most there is', () => {
    const m = new RingsModel();
    while (!m.over) {
      fly(m, m.course.answer);
      expect(m.phase).toBe('shown');
      m.next();
    }
    expect(m.score).toBe(MAX);
  });
  it('a flight that misses costs points, and the same numbers cannot be flown twice', () => {
    const m = new RingsModel();
    fly(m, [0.5, 5, 3]);
    expect([m.phase, m.left, m.canFly]).toEqual(['set', 3, 'same']);
    fly(m, m.course.answer);
    expect(m.points[0]).toBe(160);
  });
  it('after four flights the best one counts a little', () => {
    const m = new RingsModel();
    for (const k of [2, 3, 5, 6]) fly(m, [1, 4, k]);
    expect(m.phase).toBe('shown');
    expect(m.points[0]).toBe(m.best * EACH);
    expect(m.points[0]).toBeLessThan(POINTS[3]);
  });
  it('the buttons change the chosen number by its step and stop at its ends', () => {
    const m = new RingsModel();
    m.choose(1);
    m.turn(1);
    expect(m.p).toEqual([0.5, 5.5, 3]);
    for (let i = 0; i < 40; i++) m.turn(1);
    expect(m.p[1]).toBe(10);
    expect(m.canTurn(1)).toBe(false);
    m.choose(3);
    expect(m.chosen).toBe(1);
  });
});
