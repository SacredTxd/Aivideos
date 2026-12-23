import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { LAMP, LampStrikerModel, candidates, joules, levelOf, strike, type Round } from '../../src/minigames/lampStrikerModel';
import { STRIKER } from '../../src/stations/data/fair/fair-high-striker';

const GAME = { ...MINIGAMES.find((g) => g.id === 'lamp-striker')!, seconds: 90 };
const G = 10;
const onMark = (h: number) => Math.abs(h / LAMP.step - Math.round(h / LAMP.step)) < 1e-9;

/** Run until the model is in one of these phases. */
function until(model: LampStrikerModel, ...phases: LampStrikerModel['phase'][]): void {
  for (let i = 0; i < 60 * 20 && !phases.includes(model.phase); i++) model.step(1 / 60);
  expect(phases).toContain(model.phase);
}

/** Plays a game with a perfect player who needs `think` seconds a round. */
function play(seed: number, think: number): { model: LampStrikerModel; rounds: Round[] } {
  const model = new LampStrikerModel(seed, GAME.seconds);
  model.start();
  const rounds: Round[] = [];
  let waited = 0;
  for (let i = 0; i < 60 * 200 && !model.over; i++) {
    if (model.roundNumber !== rounds.length) {
      rounds.push(model.round);
      waited = 0;
    }
    if (model.canRelease) {
      waited += 1 / 60;
      if (waited >= think) {
        model.raiseTo(model.round.answer);
        model.release();
      }
    }
    model.step(1 / 60);
  }
  return { model, rounds };
}

describe('Lamp striker: the energy', () => {
  it('passes mgh of the head to the puck, and lifts the puck until mgh is the same', () => {
    // 10 kg raised 0.60 m: 10 × 10 × 0.60 = 60 J; 60 ÷ (2.0 × 10) = 3.0 m
    const a = strike(10, 0.6, 2);
    expect(a.energy).toBeCloseTo(60, 9);
    expect(a.free).toBeCloseTo(3, 9);
    expect(a.rang).toBe(false);
    // 4.0 kg raised 0.75 m: 30 J; the 1.0 kg puck goes 3.0 m
    const b = strike(4, 0.75, 1);
    expect(b.energy).toBeCloseTo(30, 9);
    expect(b.height).toBeCloseTo(3, 9);
    // 10 kg raised 0.90 m: 90 J would lift 1.0 kg 9.0 m, but the bell is at 5.0 m
    const c = strike(10, 0.9, 1);
    expect(c.free).toBeCloseTo(9, 9);
    expect(c.height).toBe(STRIKER.bell);
    expect(c.rang).toBe(true);
  });
});

describe('Lamp striker readings', () => {
  it('writes every energy the game can give to the joule or the half joule', () => {
    expect(joules(10 * G * 0.55)).toBe('55 J'); // the sum itself comes out a hair over 55
    expect(joules(5 * G * 0.35)).toBe('17.5 J');
    for (const head of [4, 5, 8, 10])
      for (let marks = 1; marks <= 18; marks++) expect(joules(strike(head, marks / 20, 2).energy)).toBe(`${(head * marks) / 2} J`);
  });
});

describe('Lamp striker rounds', () => {
  it('has an answer on a mark within reach for every round a level allows', () => {
    for (const level of [0, 1, 2]) {
      const list = candidates(level);
      expect(list.length).toBeGreaterThan(7);
      for (const r of list) {
        expect(onMark(r.answer)).toBe(true);
        expect(r.answer).toBeGreaterThan(LAMP.min);
        expect(r.answer).toBeLessThanOrEqual(LAMP.max);
        expect(r.lamp).toBeLessThan(STRIKER.bell);
        expect(STRIKER.pucks).toContain(r.puck);
        // energy is conserved: Mg × height raised = mg × height of the lamp
        expect(r.head * G * r.answer).toBeCloseTo(r.puck * G * r.lamp, 9);
      }
    }
  });

  it('starts easy, gets harder, and never sets the same lamp or the same masses twice running', () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const { rounds } = play(seed, 1);
      expect(rounds.length).toBeGreaterThan(12);
      rounds.forEach((r, i) => {
        expect(r.level).toBe(levelOf(i + 1));
        if (!i) return;
        const p = rounds[i - 1];
        expect(r.lamp).not.toBe(p.lamp);
        expect([r.head, r.puck]).not.toEqual([p.head, p.puck]);
      });
      for (const r of rounds.slice(0, 2)) {
        expect(r.head).toBe(10);
        expect(Number.isInteger(r.lamp)).toBe(true);
      }
    }
  });

  it('gives the same rounds for the same seed, and others for another', () => {
    expect(play(7, 2).rounds).toEqual(play(7, 2).rounds);
    expect(play(8, 2).rounds).not.toEqual(play(7, 2).rounds);
  });

  it('never sets a round the mallet already stands right for', () => {
    for (const seed of [4, 5, 6]) {
      const model = new LampStrikerModel(seed, 1000);
      model.start();
      for (let i = 0; i < 40; i++) {
        expect(model.raised).not.toBeCloseTo(model.round.answer, 9);
        until(model, 'placing');
        model.raiseTo(model.round.answer);
        model.release();
        until(model, 'lit');
        until(model, 'ready');
      }
    }
  });
});

describe('Lamp striker play', () => {
  const ready = (seed: number): LampStrikerModel => {
    const model = new LampStrikerModel(seed, GAME.seconds);
    model.start();
    until(model, 'placing');
    return model;
  };

  it('gives 15 for a lamp reached at the first fall and 10 after a miss', () => {
    const model = ready(3);
    model.raiseTo(model.round.answer);
    expect(model.release()).toBe(true);
    expect(model.release()).toBe(false);
    expect(model.score).toBe(0); // nothing is scored until the puck is there
    until(model, 'lit');
    expect(model.y).toBeCloseTo(model.round.lamp, 9);
    expect(model.last).toMatchObject({ lit: true, points: 15, rang: false });
    expect(model.last!.energy).toBeCloseTo(model.round.puck * G * model.round.lamp, 9);
    until(model, 'placing');
    expect(model.roundNumber).toBe(2);

    const right = model.round.answer;
    const wrong = right > 0.1 ? right - 0.05 : right + 0.05;
    model.raiseTo(wrong);
    model.release();
    until(model, 'missed');
    expect(model.last!.lit).toBe(false);
    expect(model.last!.free < model.round.lamp).toBe(wrong < right);
    expect(model.score).toBe(15);
    until(model, 'placing');
    // the same round, with the mallet back where it was left
    expect(model.roundNumber).toBe(2);
    expect(model.raised).toBeCloseTo(wrong, 9);
    expect(model.angle).toBeCloseTo(Math.asin(wrong / STRIKER.handle), 9);
    model.raiseTo(right);
    model.release();
    until(model, 'lit');
    expect(model.last!.points).toBe(10);
    expect(model.score).toBe(25);
  });

  it('keeps the head on its marks and within the scale', () => {
    const model = ready(1);
    model.raiseTo(5);
    expect(model.raised).toBeCloseTo(LAMP.max, 9);
    expect(model.canNudge(1)).toBe(false);
    model.raiseTo(-5);
    expect(model.raised).toBeCloseTo(LAMP.min, 9);
    expect(model.canNudge(-1)).toBe(false);
    model.nudge(3);
    expect(model.raised).toBeCloseTo(0.2, 9);
    model.release();
    const before = model.raised;
    model.nudge(1);
    expect(model.raised).toBe(before); // not while it falls
  });

  it('lets a mallet that is falling when the clock runs out play through, and then ends', () => {
    const late = ready(2);
    late.raiseTo(late.round.answer);
    late.step(late.timeLeft - 0.1);
    late.release();
    late.step(6);
    expect(late.timeLeft).toBe(0);
    expect(late.over).toBe(true);
    expect(late.score).toBe(15);
    const idle = ready(2);
    idle.step(GAME.seconds);
    expect(idle.over).toBe(true);
    expect(idle.score).toBe(0);
  });

  it('cannot be scored above the limit the sign-in service accepts, and gold can be reached', () => {
    let most = 0;
    for (let seed = 0; seed < 40; seed++) most = Math.max(most, play(seed, 0).model.score);
    expect(most).toBeLessThanOrEqual(GAME.maxScore);
    // no game can fit in more rounds than this: a round is at least the setting, the fall and climb, and the result
    const least = LAMP.ready + LAMP.shown + Math.sqrt((2 * LAMP.min) / G) + Math.sqrt((2 * 0.5) / G);
    expect((Math.ceil(GAME.seconds / least) + 1) * (LAMP.points + LAMP.bonus)).toBeLessThanOrEqual(GAME.maxScore);
    // eight seconds' thought a round is enough for gold, twelve for silver
    expect(play(5, 7).model.score).toBeGreaterThanOrEqual(GAME.medals.gold);
    expect(play(5, 12).model.score).toBeGreaterThanOrEqual(GAME.medals.silver);
  });
});
