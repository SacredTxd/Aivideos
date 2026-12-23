import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { LANDER, LANDINGS, MoonLandingModel, WEIGHT, acceleration, leastFuel, pointsFor } from '../../src/minigames/games/moon-landing.model';

const game = MINIGAMES.find((g) => g.id === 'moon-landing')!;

/** Fly all three landings: every `look` seconds the pilot chooses a lever place from the height and the speed. */
function fly(look: number, choose: (height: number, speed: number, lever: number) => number): MoonLandingModel {
  const m = new MoonLandingModel();
  let t = 0;
  let next = 0;
  while (!m.over && t < 400) {
    if (m.canGo) m.go();
    if (m.phase === 'flying' && t >= next) {
      next = t + look;
      m.setLever(Math.round(choose(m.height, m.speed, m.lever) / LANDER.step) * LANDER.step);
    }
    m.step(1 / 60);
    t += 1 / 60;
  }
  return m;
}
/** the speed a pilot allows at a height, so as to be able to brake with `brake` m/s² down to `end` m/s */
const allowed = (h: number, brake: number, end: number) => Math.sqrt(end * end + 2 * brake * Math.max(0, h - 0.6));

describe('moon landing: the forces', () => {
  it('2000 kg weighs 3200 N on the Moon', () => {
    expect(WEIGHT).toBe(3200);
  });
  it('falls at 1.6 m/s² with the engine off, and at a steady speed when thrust equals weight', () => {
    expect(acceleration(0)).toBeCloseTo(-1.6, 12);
    expect(acceleration(3200)).toBe(0);
    expect(acceleration(8000)).toBeCloseTo(2.4, 12);
    const m = new MoonLandingModel();
    m.go();
    m.step(2);
    expect(m.speed).toBeCloseTo(3.2, 6);
    expect(m.height).toBeCloseTo(40 - 3.2, 6);
    m.setLever(3200);
    m.step(1);
    expect(m.speed).toBeCloseTo(3.2, 6);
  });
  it('the least fuel: 40 m from rest takes 3.65 s of full thrust', () => {
    // v² = 40 ÷ (1/3.2 + 1/4.8) = 76.8, v = 8.76 m/s, 8.76 ÷ 2.4 = 3.65 s
    expect(leastFuel(40, 0)).toBeCloseTo(3.65, 2);
    for (const l of LANDINGS) expect(l.fuel).toBeGreaterThan(leastFuel(l.height, l.speed) * 1.5);
  });
  it('without fuel there is no thrust', () => {
    const m = new MoonLandingModel();
    m.go();
    m.fuel = 0;
    m.setLever(8000);
    expect(m.thrust).toBe(0);
  });
});

describe('moon landing: the score', () => {
  it('a crash scores nothing, and the limit is 2 m/s', () => {
    expect(pointsFor(0, 2.01, 10)).toBe(0);
    expect(pointsFor(0, 2, 0)).toBe(105);
    const m = fly(1, () => 0);
    expect(m.results.map((r) => r.safe)).toEqual([false, false, false]);
    expect(m.score).toBe(0);
  });
  it('softer and with more fuel left scores more', () => {
    expect(pointsFor(1, 0.6, 5)).toBeGreaterThan(pointsFor(1, 1.5, 5));
    expect(pointsFor(1, 0.6, 7)).toBeGreaterThan(pointsFor(1, 0.6, 3));
  });
  it('three perfect landings are worth 1000, never more', () => {
    expect(LANDINGS.reduce((n, _, i) => n + pointsFor(i, 0, 99), 0)).toBe(game.maxScore);
  });
  it('a careful pilot wins silver, a sharp one gold', () => {
    const careful = fly(0.7, (h, v) => (v > allowed(h, 0.55, 1) ? 5600 : v < allowed(h, 0.55, 1) * 0.75 ? 2400 : 3200));
    expect(careful.results.every((r) => r.safe)).toBe(true);
    expect(careful.score).toBeGreaterThan(game.medals.silver);
    expect(careful.score).toBeLessThan(game.medals.gold);
    const sharp = fly(0.2, (h, v) => (v > allowed(h, 1.7, 0.5) ? 7600 : v < allowed(h, 1.7, 0.5) * 0.93 ? 0 : 3200));
    expect(sharp.results.every((r) => r.safe)).toBe(true);
    expect(sharp.score).toBeGreaterThan(game.medals.gold);
  });
});
