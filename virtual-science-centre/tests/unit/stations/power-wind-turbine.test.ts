// The wind turbine: the power in the wind, the most that can be caught, and the way to the goal.
import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-wind-turbine';
import { BETZ, COUNTS, ROTORS, TURBINE, TurbineModel, areaOf, bladeFactor, caughtShare, headFactor, powerInWind, shareOfSlowing, windBehind } from '../../../src/stations/sims/power/power-wind-turbine.model';

const settle = (m: TurbineModel, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) m.step(0.05);
};

describe('the power in the wind', () => {
  it('is 3860 W through 12.57 m² at 8.0 m/s and 483 W at 4.0 m/s', () => {
    expect(areaOf(2)).toBeCloseTo(12.57, 2);
    expect(powerInWind(8)).toBeCloseTo(3860, 0);
    expect(powerInWind(4)).toBeCloseTo(482.5, 1);
  });
  it('is the kinetic energy of the air that arrives each second', () => {
    const mass = 1.2 * areaOf(2) * 8;
    expect(0.5 * mass * 8 * 8).toBeCloseTo(powerInWind(8), 9);
  });
  it('is eight times as great at twice the speed', () => {
    for (const v of [2, 3, 4, 5.5]) expect(powerInWind(2 * v) / powerInWind(v)).toBeCloseTo(8, 9);
  });
  it('at a wind of 2.5 m/s is 118 W, of which 40 % is 47 W', () => {
    expect(powerInWind(2.5)).toBeCloseTo(117.8, 1);
    expect(powerInWind(2.5) * 0.4).toBeCloseTo(47.1, 1);
  });
});

describe('what a turbine can catch', () => {
  it('is at most 16 ÷ 27, about 59 %: 2288 W of the 3860 W', () => {
    expect(BETZ).toBeCloseTo(0.593, 3);
    let best = 0;
    for (let a = 0; a <= 0.5; a += 0.0001) best = Math.max(best, shareOfSlowing(a));
    expect(best).toBeCloseTo(BETZ, 6);
    expect(shareOfSlowing(1 / 3)).toBeCloseTo(BETZ, 12);
    expect(powerInWind(8) * BETZ).toBeCloseTo(2288, 0);
  });
  it('leaves the air moving on behind: at a third of its speed at the limit, faster when less is caught', () => {
    expect(windBehind(BETZ)).toBeCloseTo(1 / 3, 2);
    expect(windBehind(0)).toBeCloseTo(1, 6);
    expect(windBehind(0.4)).toBeGreaterThan(0.7);
    const a = (1 - windBehind(0.4)) / 2;
    expect(shareOfSlowing(a)).toBeCloseTo(0.4, 6);
  });
  it('no rotor here passes the limit, and the best three-bladed one is in the range of real turbines', () => {
    for (const n of COUNTS) expect(ROTORS[n].best).toBeLessThan(BETZ);
    expect(ROTORS[3].best).toBeGreaterThanOrEqual(0.35);
    expect(ROTORS[3].best).toBeLessThanOrEqual(0.45);
    expect(ROTORS[3].best).toBeGreaterThan(ROTORS[2].best);
    expect(ROTORS[2].best).toBeGreaterThan(ROTORS[6].best);
  });
  it('gives 1544 W, 1467 W and 1158 W at 8.0 m/s, and an eighth of that at 4.0 m/s', () => {
    expect(powerInWind(8) * 0.4).toBeCloseTo(1544, 0);
    expect(powerInWind(8) * 0.38).toBeCloseTo(1467, 0);
    expect(powerInWind(8) * 0.3).toBeCloseTo(1158, 0);
    expect(powerInWind(4) * 0.4).toBeCloseTo(193, 0);
  });
  it('is greatest at each rotor’s own blade angle, facing the wind', () => {
    for (const n of COUNTS) {
      const r = ROTORS[n];
      expect(caughtShare(n, r.angle, 0)).toBeCloseTo(r.best, 12);
      for (const off of [-3, 3, 10]) expect(caughtShare(n, r.angle + off, 0)).toBeLessThan(r.best);
      for (const e of [-20, 20, 60]) expect(caughtShare(n, r.angle, e)).toBeLessThan(r.best);
    }
    // blades flat in the circle catch nothing, and neither does a head turned sideways
    expect(bladeFactor(0, 7.5)).toBe(0);
    expect(headFactor(90)).toBeCloseTo(0, 12);
    expect(headFactor(5)).toBeGreaterThan(0.98);
  });
});

describe('the way to the goal', () => {
  it('the buttons can set every rotor right', () => {
    const m = new TurbineModel();
    let presses = 0;
    while (Math.abs(m.head) > TURBINE.facing && presses++ < 20) m.turnHead(m.head + TURBINE.headStep);
    expect(Math.abs(m.head)).toBeLessThanOrEqual(TURBINE.facing);
    // eight presses bring it square to the wind, where the 1544 W of the text is read
    expect(presses).toBe(8);
    expect(m.head).toBe(0);
    for (const n of [3, 2, 6] as const) {
      m.fit(n);
      while (m.blades !== ROTORS[n].angle && presses++ < 60) m.turnBlades(m.blades + Math.sign(ROTORS[n].angle - m.blades) * TURBINE.bladeStep);
      settle(m, 6);
      expect(m.tried.has(n), `${n} blades`).toBe(true);
    }
    expect(m.solved).toBe(false);
    m.changeWind();
    settle(m, 6);
    expect(m.bothWinds).toBe(true);
    expect(m.solved).toBe(true);
    expect(presses).toBeLessThan(30);
    expect(m.power.get(3)!.strong).toBeCloseTo(1544, 0);
    const p = m.power.get(6)!;
    expect(p.strong! / p.light!).toBeCloseTo(8, 6);
  });
  it('the wind changes by itself between 4.0 and 8.0 m/s', () => {
    const m = new TurbineModel();
    const seen = new Set<number>();
    for (let i = 0; i < 60 * 20; i++) {
      m.step(0.05);
      if (m.steady) seen.add(m.wind);
    }
    expect([...seen].sort()).toEqual([4, 8]);
  });
  it('counts nothing while the head is turned away or the blades are wrong', () => {
    const m = new TurbineModel();
    settle(m, 10);
    expect(m.tried.size).toBe(0);
    m.turnHead(0);
    settle(m, 6);
    expect(m.faced).toBe(true);
    // 20° is too steep for three blades
    expect(m.tried.size).toBe(0);
  });
});

describe('the checks', () => {
  it('1540 W of 3860 W is 40 %', () => {
    const check = station.checks[0];
    if (check.kind !== 'number') throw new Error('the first check is a number');
    expect(Math.abs((1540 / 3860) * 100 - check.answer)).toBeLessThan(check.tolerance);
  });
});
