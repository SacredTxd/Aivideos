import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { BalanceRushModel, RUSH, candidates, levelOf, type Round } from '../../src/minigames/balanceRushModel';

const GAME = { ...MINIGAMES.find((g) => g.id === 'balance-rush')!, seconds: 90 };
const onMark = (d: number) => Math.abs(d * 10 - Math.round(d * 10)) < 1e-9;

/** Plays a game with a perfect player who needs `think` seconds a round. Returns the rounds it saw. */
function play(seed: number, think: number, wrongFirst = false): { model: BalanceRushModel; rounds: Round[] } {
  const model = new BalanceRushModel(seed, GAME.seconds);
  model.start();
  const rounds: Round[] = [];
  let waited = 0;
  let seen = 0;
  for (let i = 0; i < 60 * 200 && !model.over; i++) {
    if (model.roundNumber !== seen) {
      seen = model.roundNumber;
      rounds.push(model.round);
      waited = 0;
    }
    if (model.canRelease) {
      waited += 1 / 60;
      if (waited >= think) {
        if (wrongFirst && model.tries === 0) {
          model.setMine(model.round.answer + (model.round.answer > 1 ? -0.1 : 0.1));
          model.release();
        } else {
          model.setMine(model.round.answer);
          model.release();
        }
      }
    }
    model.step(1 / 60);
  }
  return { model, rounds };
}

describe('Balance rush rounds', () => {
  it('gives the same rounds for the same seed, and others for another', () => {
    const a = play(7, 2).rounds;
    const b = play(7, 2).rounds;
    const c = play(8, 2).rounds;
    expect(a.length).toBeGreaterThan(10);
    expect(b).toEqual(a);
    expect(c).not.toEqual(a);
  });

  it('has an answer on a mark and within the beam for every round a level allows', () => {
    for (const level of [0, 1, 2])
      for (const fixed of ['heavy', 'light'] as const) {
        const list = candidates(level, fixed);
        expect(list.length).toBeGreaterThan(5);
        for (const c of list) {
          const mine = fixed === 'heavy' ? 'light' : 'heavy';
          expect(c.weights.heavy).toBeGreaterThan(c.weights.light);
          expect(c.weights.heavy % 10).toBe(0);
          expect(c.weights.light % 10).toBe(0);
          expect(Number.isInteger(c.fixedMarks) && Number.isInteger(c.answerMarks)).toBe(true);
          expect(c.answerMarks * RUSH.step).toBeGreaterThanOrEqual(RUSH.min - 1e-9);
          expect(c.answerMarks * RUSH.step).toBeLessThanOrEqual(RUSH.max[mine] + 1e-9);
          expect(c.fixedMarks * RUSH.step).toBeLessThanOrEqual(RUSH.max[fixed] + 1e-9);
          // the principle of moments: clockwise moment = anticlockwise moment
          expect(c.weights[fixed] * c.fixedMarks).toBe(c.weights[mine] * c.answerMarks);
        }
      }
  });

  it('starts easy, gets harder, alternates the fixed side and never repeats a pair of weights', () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const { rounds } = play(seed, 1);
      rounds.forEach((r, i) => {
        expect(r.level).toBe(levelOf(i + 1));
        expect(r.fixed).toBe(i % 2 ? 'heavy' : 'light');
        expect(onMark(r.answer) && onMark(r.fixedDistance)).toBe(true);
        expect(r.weights[r.fixed] * r.fixedDistance).toBeCloseTo(r.weights[r.fixed === 'heavy' ? 'light' : 'heavy'] * r.answer, 9);
        if (i) expect([r.weights.heavy, r.weights.light]).not.toEqual([rounds[i - 1].weights.heavy, rounds[i - 1].weights.light]);
      });
      // the first rounds use half-metre marks and one crate twice the weight of the other
      for (const r of rounds.slice(0, 2)) {
        expect(r.weights.heavy).toBe(r.weights.light * 2);
        expect((r.answer * 2) % 1).toBe(0);
        expect((r.fixedDistance * 2) % 1).toBe(0);
      }
    }
  });

  it('never sets a round that is balanced before the player has done anything', () => {
    for (const seed of [4, 5, 6]) {
      const model = new BalanceRushModel(seed, GAME.seconds);
      model.start();
      for (let i = 0; i < 40; i++) {
        expect(model.distance(model.mine)).not.toBeCloseTo(model.round.answer, 9);
        model.step(RUSH.ready);
        model.setMine(model.round.answer);
        model.release();
        model.step(RUSH.balanced + 0.01);
        if (model.over) break;
      }
    }
  });
});

describe('Balance rush scoring and clock', () => {
  it('gives 15 for a beam balanced at the first let-go and 10 after a wrong one', () => {
    const model = new BalanceRushModel(3, GAME.seconds);
    model.start();
    expect(model.release()).toBeNull(); // still sliding into place
    model.step(RUSH.ready + 0.01);
    model.setMine(model.round.answer);
    expect(model.release()).toEqual({ balanced: true, turns: null, points: 15 });
    expect(model.score).toBe(15);
    expect(model.release()).toBeNull(); // the beam is still being shown
    model.step(RUSH.balanced + RUSH.ready + 0.02);
    expect(model.roundNumber).toBe(2);

    // too far out on the clockwise side: it turns clockwise, and the next try is worth 10
    const far = model.round.answer + 0.2 <= RUSH.max[model.mine];
    model.setMine(model.round.answer + (far ? 0.2 : -0.2));
    const wrong = model.release()!;
    expect(wrong.balanced).toBe(false);
    expect(wrong.turns).toBe(model.clockwise > model.anticlockwise ? 'clockwise' : 'anticlockwise');
    expect(model.mine).toBe('light');
    expect(wrong.turns).toBe(far ? 'clockwise' : 'anticlockwise');
    expect(model.score).toBe(15);
    model.setMine(model.round.answer); // cannot move while the beam is tipping
    expect(model.distance(model.mine)).not.toBeCloseTo(model.round.answer, 9);
    model.step(RUSH.tip + RUSH.reset + 0.02);
    expect(model.phase).toBe('placing');
    model.setMine(model.round.answer);
    expect(model.release()!.points).toBe(10);
    expect(model.score).toBe(25);
    expect(model.solved).toBe(2);
  });

  it('keeps the crate on the marks and within its limits', () => {
    const model = new BalanceRushModel(1, GAME.seconds);
    model.start();
    model.setMine(1.234);
    expect(model.distance('heavy')).toBeCloseTo(1.2, 9);
    model.setMine(9);
    expect(model.distance('heavy')).toBeCloseTo(RUSH.max.heavy, 9);
    expect(model.canNudge(1)).toBe(false);
    model.setMine(0);
    expect(model.distance('heavy')).toBeCloseTo(RUSH.min, 9);
    expect(model.canNudge(-1)).toBe(false);
    model.nudge(3);
    expect(model.distance('heavy')).toBeCloseTo(RUSH.min + 0.3, 9);
  });

  it('runs for the game length and lets a beam already let go play through', () => {
    const idle = new BalanceRushModel(2, GAME.seconds);
    idle.start();
    idle.step(GAME.seconds - 0.5);
    expect(idle.over).toBe(false);
    expect(idle.timeLeft).toBeCloseTo(0.5, 6);
    idle.step(0.6);
    expect(idle.over).toBe(true);
    expect(idle.score).toBe(0);
    idle.setMine(1);
    expect(idle.release()).toBeNull();

    const late = new BalanceRushModel(2, GAME.seconds);
    late.start();
    late.step(GAME.seconds - 0.2);
    late.setMine(late.round.answer);
    expect(late.release()!.points).toBe(15);
    late.step(0.5);
    expect(late.over).toBe(false); // the clock is out, the balanced beam is still being shown
    late.step(RUSH.balanced);
    expect(late.over).toBe(true);
    expect(late.score).toBe(15);
    expect(late.roundNumber).toBe(1);
  });

  it('cannot beat the maximum score, however fast the player is', () => {
    let best = 0;
    for (const seed of [1, 2, 3, 4, 5]) best = Math.max(best, play(seed, 0).model.score);
    expect(best).toBeGreaterThan(GAME.medals.gold);
    expect(best).toBeLessThanOrEqual(GAME.maxScore);
    // the fastest possible round is the slide into place and the pause on a balanced beam
    const ceiling = Math.ceil(GAME.seconds / (RUSH.ready + RUSH.balanced)) * (RUSH.points + RUSH.bonus);
    expect(ceiling).toBeLessThanOrEqual(GAME.maxScore);
    // a careful player at eight seconds a round reaches gold; one wrong try a round at that pace does not
    expect(play(11, 8).model.score).toBeGreaterThanOrEqual(GAME.medals.gold);
    expect(play(11, 8, true).model.score).toBeLessThan(GAME.medals.gold);
    expect(play(11, 8, true).model.score).toBeGreaterThanOrEqual(GAME.medals.bronze);
  });
});
