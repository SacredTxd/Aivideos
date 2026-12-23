import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/camp/camp-star-life';
import { ageAt, burn, CLOSED, heat, IGNITION, LIFETIME, lookAt, MARK, MASSES, REST, stageAt, StarLifeModel, SUN_AGE, TURNS, type Mass } from '../../../src/stations/sims/camp/camp-star-life.model';

const text = [...station.explain, ...station.checks.map((c) => `${c.prompt} ${c.feedback}`)].join(' ');

describe('lifetimes', () => {
  it('are a thousand times shorter for 20 Suns', () => {
    expect(LIFETIME[1] / LIFETIME[20]).toBe(1000);
    expect(10_000e6 / 10e6).toBe(1000);
    expect(burn(20)).toBeCloseTo(20_000, 6);
    expect(burn(1)).toBe(1);
    // the heavier, the shorter
    expect(LIFETIME[40]).toBeLessThan(LIFETIME[20]);
    for (const s of ['10 billion years', '4.6 billion years', '10 million years', '10 million °C', '20 × 1000 = 20 000']) expect(text).toContain(s);
  });
  it('pass on the wheel: the Sun of today comes a little before the end of the first turn', () => {
    expect(ageAt(1, 1)).toBe(5e9);
    expect((SUN_AGE / LIFETIME[1]) * TURNS.steady).toBeCloseTo(0.92, 2);
    expect(ageAt(20, 2)).toBe(10e6);
    expect(ageAt(1, 3.5)).toBe(10e9);
  });
});

describe('the squeezed cloud', () => {
  it('goes from 10 K to 10 million degrees', () => {
    expect(heat(0)).toBe(-263);
    expect(heat(1)).toBeCloseTo(IGNITION, -3);
    for (let q = 0; q < 1; q += 0.1) expect(heat(q + 0.1)).toBeGreaterThan(heat(q));
  });
});

describe('the stages', () => {
  it('follow from the mass', () => {
    const life = (m: Mass) => [1, 2.5, 3.5, 4].map((t) => stageAt(m, t));
    expect(life(1)).toEqual(['steady', 'giant', 'nebula', 'white-dwarf']);
    expect(life(20)).toEqual(['steady', 'supergiant', 'supernova', 'neutron-star']);
    expect(life(40)).toEqual(['steady', 'supergiant', 'supernova', 'black-hole']);
  });
  it('swell and then leave something small', () => {
    for (const m of MASSES) {
      expect(lookAt(m, 2.9).radius).toBeGreaterThan(2 * lookAt(m, 0).radius - 0.05);
      expect(lookAt(m, 4).radius).toBeLessThan(lookAt(m, 0).radius / 2);
      expect(lookAt(m, 2.9).shell).toBe(0);
      expect(lookAt(m, 4).shell).toBe(1);
      // the picture does not jump where the shell comes off
      expect(lookAt(m, 2.9999).radius).toBeCloseTo(lookAt(m, 3.0001).radius, 2);
    }
    // heavier stars are bluer: more blue than red in their light
    expect(lookAt(20, 0).colour[2]).toBeGreaterThan(lookAt(20, 0).colour[0]);
    expect(lookAt(1, 0).colour[0]).toBeGreaterThan(lookAt(1, 0).colour[2]);
  });
});

describe('the station', () => {
  const make = (m: StarLifeModel, mass: Mass) => {
    m.move(MARK[mass] + 0.03);
    expect(m.hold()).toBe(mass);
    expect(m.move(CLOSED + 0.1)).toBe(false);
    expect(m.move(CLOSED)).toBe(true);
    for (let i = 0; i < 9; i++) m.live(0.5);
    expect(m.phase).toBe('over');
  };
  it('needs a star like the Sun and a massive one', () => {
    const m = new StarLifeModel();
    m.move(REST + 0.02);
    expect(m.hold()).toBeNull();
    make(m, 1);
    expect(m.solved).toBe(false);
    m.fresh();
    make(m, 40);
    expect(m.solved).toBe(true);
    m.live(1);
    expect(m.turns).toBe(TURNS.shell);
  });
  it('lets the gas go again when it is not squeezed', () => {
    const m = new StarLifeModel();
    m.move(MARK[20]);
    m.hold();
    m.move(0.5);
    const warm = m.squeezed;
    m.move(0.7);
    expect(m.squeezed).toBeLessThan(warm);
    m.live(1);
    expect(m.turns).toBe(0);
  });
  it('lights up every mass that is squeezed in small steps', () => {
    for (const mass of MASSES)
      for (const step of [0.0275, 0.055, 0.0091]) {
        const m = new StarLifeModel();
        m.move(MARK[mass]);
        m.hold();
        let lit = false;
        for (let i = 0; i < 400 && !lit; i++) lit = m.move(m.open - Math.min(step, m.open - CLOSED));
        expect(lit, `${mass} Suns`).toBe(true);
      }
  });
});
