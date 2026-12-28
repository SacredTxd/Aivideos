import { describe, expect, it } from 'vitest';
import { station as bomb } from '../../../src/stations/data/gate/gate-bomb';
import { SPACE, station as bottle } from '../../../src/stations/data/gate/gate-bottle';
import { station as burger } from '../../../src/stations/data/gate/gate-burger';
import { station as fizz } from '../../../src/stations/data/gate/gate-fizz';
import { BLOCK, station as ice } from '../../../src/stations/data/gate/gate-ice';
import { BombModel, BURGER, CAPACITY, CHARRED, eatenKcal, KJ_PER_KCAL, PER_GRAM, RISE, START, wholeKcal, wholeKJ } from '../../../src/stations/sims/gate/gate-bomb.model';
import { AMOUNT, BottleModel, DRAWN, kelvin, MAX, pressure, R, speed, TEMP as GAS, VOLUME } from '../../../src/stations/sims/gate/gate-bottle.model';
import { AIR, burgersFrom, BurgerModel, burn, enough, FUEL, limiting, MASS, STOCK } from '../../../src/stations/sims/gate/gate-burger.model';
import { CO2, FizzModel, holds, sealedPressure, TEMP as COLA, type Thing, WATCH } from '../../../src/stations/sims/gate/gate-fizz.model';
import { DENSITY, IceModel, under, volume, waterDensity } from '../../../src/stations/sims/gate/gate-ice.model';
import type { Station } from '../../../src/stations/types';

const run = (m: { update(dt: number): void }, seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) m.update(0.05);
};
const text = (s: Station): string => [s.tryIt, ...s.explain, ...s.checks.flatMap((c) => [c.prompt, c.feedback])].join(' ');
const answer = (s: Station, i: number): number => {
  const c = s.checks[i];
  if (c.kind !== 'number') throw new Error('not a number question');
  return c.answer;
};

describe('why ice floats', () => {
  it('water has the densities of the tables, and its greatest at 4 °C', () => {
    expect(waterDensity(0)).toBeCloseTo(999.84, 1);
    expect(waterDensity(4)).toBeCloseTo(999.97, 1);
    expect(waterDensity(20)).toBeCloseTo(998.21, 1);
    let best = 0;
    for (let t = 0; t <= 12; t += 0.1) if (waterDensity(t) > waterDensity(best)) best = t;
    expect(best).toBeCloseTo(4, 0);
  });
  it('freezing takes 9% more room, and the cube floats with 88% of it under the cola', () => {
    expect(volume(-0.01) / volume(0) - 1).toBeCloseTo(0.09, 2);
    expect(volume(-0.01) / 1000).toBeCloseTo(1.09, 2);
    expect(under(DENSITY.ice, DENSITY.cola)).toBeCloseTo(0.88, 2);
  });
  it('is solved by passing 4 °C, freezing and dropping the cube, by the wheel or the buttons', () => {
    const m = new IceModel();
    expect(m.drop()).toBe(false);
    for (let i = 0; i < 9; i++) m.turn(-1);
    expect(m.t).toBe(3);
    expect(m.turned).toBe(false);
    m.setT(2);
    expect(m.turned).toBe(true);
    expect(m.canDrop).toBe(false);
    m.setT(-1);
    expect(m.drop()).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('the question is worked', () => {
    expect(answer(ice, 0)).toBeCloseTo(BLOCK.edge ** 3 * BLOCK.density, 1);
    expect(text(ice)).toContain('Only 2.2 cm³, about 8%');
    expect(((1 - BLOCK.density) * 100)).toBeCloseTo(8.3, 1);
  });
});

describe('fizz', () => {
  const after = (thing: Thing): number => {
    const m = new FizzModel();
    m.open();
    run(m, WATCH + 0.1);
    if (thing !== 'none') {
      expect(m.drop(thing)).toBe(true);
      run(m, WATCH + 0.1);
    }
    return m.dissolved;
  };
  it('a sealed bottle is in balance at about 3.7 bar and nothing changes in it', () => {
    const m = new FizzModel();
    expect(m.pressure).toBeCloseTo(3.7, 1);
    expect(holds(20, m.pressure)).toBeCloseTo(CO2.start, 9);
    run(m, 10);
    expect(m.dissolved).toBe(CO2.start);
    expect(m.drop('salt')).toBe(false);
  });
  it('ice and salt let the gas out fast, a smooth marble hardly does', () => {
    const [none, marble, iced, salted] = (['none', 'marble', 'ice', 'salt'] as const).map(after);
    expect(none).toBeGreaterThan(5.5);
    expect(marble).toBeGreaterThan(5.3);
    expect(iced).toBeLessThan(3);
    expect(salted).toBeLessThan(3);
  });
  it('nothing dropped in changes how much can stay; the temperature and the pressure do', () => {
    const m = new FizzModel();
    m.open();
    for (const thing of ['marble', 'ice', 'salt'] as const) {
      run(m, WATCH + 0.1);
      const limit = m.limit;
      m.drop(thing);
      expect(m.limit).toBe(limit);
      run(m, 60);
      expect(m.dissolved).toBeGreaterThanOrEqual(limit - 1e-6);
    }
    expect(holds(20)).toBeCloseTo(1.7, 1);
    expect(holds(35)).toBeCloseTo(1.2, 1);
    expect(holds(5)).toBeGreaterThan(holds(20));
    // "more than three times as much as can stay in it"
    expect(CO2.start / holds(20)).toBeGreaterThan(3);
    m.setT(COLA.asked);
    expect(m.solved).toBe(false);
    run(m, 12);
    expect(m.solved).toBe(true);
  });
  it('the wheel waits until all three things were tried', () => {
    const m = new FizzModel();
    m.open();
    run(m, WATCH + 0.1);
    m.setT(35);
    expect(m.t).toBe(COLA.room);
  });
  it('the text keeps the two causes apart', () => {
    expect(text(fizz)).toContain('nucleation');
    expect(text(fizz)).toContain('Le Chatelier');
  });
});

describe('pressure in a bottle', () => {
  it('half the volume and twice the gas double the pressure; 30 °C more adds a tenth', () => {
    const m = new BottleModel();
    const p0 = m.p;
    expect(p0).toBeCloseTo(101, 0);
    m.setV(VOLUME.least);
    expect(m.p / p0).toBeCloseTo(2, 9);
    while (m.pump());
    expect(m.n).toBe(AMOUNT.most);
    expect(m.specks).toHaveLength(AMOUNT.most * DRAWN);
    expect(m.p / p0).toBeCloseTo(4, 9);
    expect(m.solved).toBe(false);
    m.setT(GAS.asked);
    expect(m.p / p0 / 4).toBeCloseTo(323 / 293, 9);
    expect(m.p / p0 / 4).toBeCloseTo(1.1, 2);
    expect(m.solved).toBe(true);
    expect(pressure(AMOUNT.most, VOLUME.least, GAS.hot)).toBeLessThan(MAX);
  });
  it('the molecules stay in the box and push on its walls, more often when it is small', () => {
    const count = (v: number): number => {
      const m = new BottleModel();
      m.setV(v);
      let side = 0;
      for (let i = 0; i < 4000; i++) {
        const seen = new Set(m.hits);
        m.update(0.02);
        for (const h of m.hits) if (!seen.has(h) && h.x > 0.9 && h.y > 0.02 && h.y < 0.98) side++;
      }
      for (const s of m.specks) expect(Math.min(s.x, s.y, 1 - s.x, 1 - s.y)).toBeGreaterThanOrEqual(0);
      return side;
    };
    expect(count(30) / count(60)).toBeGreaterThan(1.7);
  });
  it('the numbers in the text are worked', () => {
    expect(speed(20)).toBeGreaterThan(400);
    expect(speed(20)).toBeLessThan(415);
    expect(sealedPressure(SPACE.celsius) * 100).toBeCloseTo(SPACE.kPa, -1);
    const n = (SPACE.kPa * 1000 * SPACE.volume * 1e-6) / (R * kelvin(SPACE.celsius));
    expect(answer(bottle, 0)).toBeCloseTo(n * 1000, 2);
    // the 500 cm³ of cola below it hold about twenty times as much
    expect(((CO2.start / CO2.molar) * 0.5) / n).toBeCloseTo(19, 0);
    expect((300 * kelvin(40)) / kelvin(20)).toBeCloseTo(320, 0);
    // at 50 °C the gas shares itself out anew between the cola and the space over it: the pressure about doubles
    const total = (CO2.start / CO2.molar) * 0.5 + n;
    const perBar = holds(50) / CO2.molar;
    const bar = total / (perBar * 0.5 + (1e5 * SPACE.volume * 1e-6) / (R * kelvin(50)));
    expect(bar / (SPACE.kPa / 100)).toBeGreaterThan(1.8);
    expect(bar / (SPACE.kPa / 100)).toBeLessThan(2.2);
  });
});

describe('burgers and moles', () => {
  it('the cheese is the limiting ingredient, though there are fewest patties', () => {
    expect([enough(STOCK, 'buns'), enough(STOCK, 'patties'), enough(STOCK, 'cheese')]).toEqual([5, 4, 3]);
    expect(limiting(STOCK)).toBe('cheese');
    const m = new BurgerModel();
    while (m.make());
    expect(m.made).toBe(burgersFrom(STOCK));
    expect([m.left('buns'), m.left('patties'), m.left('cheese')]).toEqual([4, 1, 0]);
    m.turn(1);
    expect(m.oxygen).toBe(AIR.least);
    expect(m.pick('patties')).toBe(false);
    expect(m.nudge).not.toBe('');
    expect(m.pick('cheese')).toBe(true);
  });
  it('propane needs five times as many moles of oxygen, and mass is conserved', () => {
    for (const o of [0, 1, 2.5, 3, 4]) {
      const a = burn(FUEL, o);
      const mass = a.propane * MASS.propane + a.oxygen * MASS.oxygen + a.carbonDioxide * MASS.carbonDioxide + a.water * MASS.water;
      expect(mass).toBeCloseTo(FUEL * MASS.propane + o * MASS.oxygen, 9);
    }
    expect(burn(FUEL, 1).limit).toBe('oxygen');
    expect(burn(FUEL, 3)).toMatchObject({ limit: 'propane', propane: 0, oxygen: 0.5, carbonDioxide: 1.5 });
    expect(burn(FUEL, 2.5).limit).toBe('both');
  });
  it('the flame has to be right for a moment, not only on the way past', () => {
    const m = new BurgerModel();
    while (m.make());
    m.pick('cheese');
    m.setOxygen(2.5);
    m.update(0.3);
    m.setOxygen(4);
    run(m, 3);
    expect(m.solved).toBe(false);
    m.setOxygen(2.45);
    run(m, 1.2);
    expect(m.solved).toBe(true);
  });
  it('the questions are worked', () => {
    expect(answer(burger, 0)).toBeCloseTo(burn(44 / MASS.propane, 128 / MASS.oxygen).carbonDioxide * MASS.carbonDioxide, 9);
    expect(burn(22 / 44, 96 / 32).carbonDioxide * 44).toBeCloseTo(66, 9);
    const other = { buns: 12, patties: 5, cheese: 14 };
    expect(limiting(other)).toBe('patties');
    expect([other.buns - 2 * burgersFrom(other), other.cheese - 2 * burgersFrom(other)]).toEqual([2, 4]);
  });
});

describe('the bomb calorimeter', () => {
  it('one gram warms it by 1.44 °C, and the whole burger has about 313 kcal', () => {
    expect(PER_GRAM).toBe(14.4);
    expect(RISE).toBeCloseTo(1.44, 9);
    expect(Math.round(wholeKJ / 10) * 10).toBe(1310);
    expect(Math.round(wholeKcal)).toBe(313);
    // the screen divides the rounded energy, and gets the same
    expect(Math.round(1310 / KJ_PER_KCAL)).toBe(313);
    // the label's 280 kcal follow from the smaller values for the body
    expect(Math.abs(eatenKcal - BURGER.label)).toBeLessThan(5);
  });
  it('only a run with oxygen counts, and a charred pellet is replaced', () => {
    const m = new BombModel();
    expect(m.lower()).toBe(false);
    m.load();
    m.lower();
    expect(m.fill()).toBe(false);
    m.fire();
    run(m, 3);
    expect(m.t - START).toBeLessThanOrEqual(CHARRED);
    run(m, 5);
    expect(m.pellet).toBe(false);
    expect(m.nudge).toContain('oxygen');
    m.load();
    m.fill();
    m.lower();
    m.fire();
    expect(m.weigh()).toBe(false);
    run(m, 7);
    expect(m.t.toFixed(2)).toBe((START + RISE).toFixed(2));
    expect(m.weigh()).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('the crisps in the question are worked', () => expect(answer(bomb, 0)).toBeCloseTo((CAPACITY * (25.95 - 24.8)) / 0.5, 9));
});
