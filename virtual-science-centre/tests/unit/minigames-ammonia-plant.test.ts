import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { best, LIMITS, MOST, PlantModel, profit, SHIFT, SHIFTS, STAY } from '../../src/minigames/games/ammonia-plant.model';
import { dialAngle } from '../../src/world/chem/ammonia';

const game = MINIGAMES.find((g) => g.id === 'ammonia-plant')!;
/** plays with a plan: where to set the levers at each moment */
const play = (plan: (m: PlantModel) => { celsius: number; atm: number }): PlantModel => {
  const m = new PlantModel();
  while (!m.over) {
    const p = plan(m);
    m.set = { celsius: p.celsius, atm: p.atm };
    m.step(1 / 30);
  }
  return m;
};

describe('run the ammonia plant', () => {
  it('the card says what the model does', () => {
    expect(game.seconds).toBe(SHIFTS.length * SHIFT);
    expect(game.rounds).toBe(SHIFTS.length);
    expect(game.maxScore).toBe(MOST);
    expect(game.rules.join(' ')).toContain(`only ${STAY} seconds`);
  });
  it('a normal shift pays best near the conditions of the school books', () => {
    const b = best(SHIFTS[0]);
    expect(Math.abs(b.celsius - 450)).toBeLessThanOrEqual(15);
    expect(Math.abs(b.atm - 250)).toBeLessThanOrEqual(15);
  });
  it('dear electricity means less pressure, and old iron means more heat', () => {
    const [a, b, c] = SHIFTS.map(best);
    expect(b.atm).toBeLessThan(a.atm - 30);
    expect(c.celsius).toBeGreaterThan(a.celsius + 30);
    // the best place is inside the limits, not at their edge
    for (const x of [a, b, c]) {
      expect(x.atm).toBeGreaterThan(LIMITS.atm.min);
      expect(x.atm).toBeLessThan(LIMITS.atm.max);
      expect(x.celsius).toBeLessThan(LIMITS.celsius.max);
    }
  });
  it('the medals: the school setting all day gives silver, following the shifts gold, and leaving it alone nothing', () => {
    const book = play(() => ({ celsius: 450, atm: 250 })).score;
    const good = play((m) => best(m.now)).score;
    expect(book).toBeGreaterThanOrEqual(game.medals.silver);
    expect(book).toBeLessThan(game.medals.gold);
    expect(good).toBeGreaterThan(game.medals.gold);
    expect(good).toBeLessThan(MOST);
    expect(play(() => ({ celsius: 350, atm: 100 })).score).toBe(0);
    expect(play(() => ({ celsius: 550, atm: 250 })).score).toBeLessThan(game.medals.bronze);
  });
  it('the plant follows the levers slowly, and the profit is counted at the setting of the moment', () => {
    const m = new PlantModel();
    m.turn('atm', 1);
    m.turn('celsius', 1);
    expect(m.set).toEqual({ atm: 110, celsius: 355 });
    m.step(0.1);
    expect(m.atm).toBeCloseTo(104.5, 6);
    expect(m.celsius).toBeCloseTo(352.2, 6);
    expect(m.earned[0]).toBeCloseTo(profit(m.celsius, m.atm, SHIFTS[0]) * 0.1, 6);
    for (let i = 0; i < 100; i++) m.turn('atm', 1);
    expect(m.set.atm).toBe(LIMITS.atm.max);
  });
  it('the needle turns clockwise from 0 to 400 atm', () => {
    expect(dialAngle(0)).toBeCloseTo(-dialAngle(400), 9);
    expect(dialAngle(200)).toBeCloseTo(0, 9);
  });
});
