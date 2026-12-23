import { describe, expect, it } from 'vitest';
import { SEPARATE as F, station } from '../../../src/stations/data/chem/chem-separating-funnel';
import { FunnelModel, density, flowAt, massOf } from '../../../src/stations/sims/chem/chem-separating-funnel.model';
import { StationSchema, markCheck } from '../../../src/stations/types';
import { SEPARATOR, lipOf, tippedLevel, tippedVolume } from '../../../src/world/chem/glassware';

const run = (m: FunnelModel, seconds: number, until?: () => boolean): void => {
  for (let i = 0; i < Math.round(seconds * 50) && !until?.(); i++) m.update(0.02);
};
/** In its ring, settled, with a beaker under it and the stopper out. */
const ready = (): FunnelModel => {
  const m = new FunnelModel();
  expect(m.put('funnel', 'ring')).toBeNull();
  expect(m.put('beaker', 'under')).toBeNull();
  run(m, F.settle + 0.1);
  expect(m.unstop()).toBeNull();
  return m;
};

describe('the separating funnel', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('How do you separate oil and water?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('works the density of the number check', () => {
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    expect(density(40.5, 45)).toBeCloseTo(c.answer, 12);
    expect(c.feedback).toContain('40.5 ÷ 45 = 0.90 g/cm³');
    expect(markCheck(c, '0.9')).toBe(true);
    expect(markCheck(c, '1.11')).toBe(false);
  });

  it('puts the denser liquid at the bottom, on the bench and in the second check', () => {
    expect(F.rho.water).toBeGreaterThan(F.rho.oil);
    expect(massOf(F.water, F.rho.water)).toBeCloseTo(60, 12);
    expect(massOf(F.oil, F.rho.oil)).toBeCloseTo(36.8, 12);
    const c = station.checks[1];
    if (c.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(1.3).toBeGreaterThan(F.rho.water);
    expect(c.options[c.answer]).toMatch(/^X, because it is denser/);
  });

  it('refuses a wrong place or a wrong moment and says why', () => {
    const m = new FunnelModel();
    expect(m.put('beaker', 'under')).toMatch(/funnel in the ring first/);
    expect(m.unstop()).toMatch(/Leave the stopper in/);
    expect(m.turn(0.5)).toMatch(/ring first/);
    expect(m.put('funnel', 'under')).toMatch(/hang in the ring/);
    m.put('funnel', 'ring');
    expect(m.turn(0.5)).toMatch(/Nothing stands under/);
    expect(m.put('beaker', 'ring')).toMatch(/under the stem/);
    m.put('beaker', 'under');
    expect(m.turn(0.5)).toMatch(/still mixed/);
    run(m, F.settle + 0.1);
    expect(m.whyNoPour()).toMatch(/stopper is still in/);
    m.unstop();
    expect(m.whyNoPour()).toMatch(/still 60 cm³ of water/);
  });

  it('stops running with the stopper in, and goes on when it is out', () => {
    const m = new FunnelModel();
    m.put('funnel', 'ring');
    m.put('beaker', 'under');
    run(m, F.settle + 0.1);
    expect(m.turn(1)).toBeNull();
    run(m, 5);
    expect(m.held).toBe(true);
    expect(m.first.water).toBeCloseTo(F.starve, 1);
    const before = m.first.water;
    run(m, 5);
    expect(m.first.water).toBe(before);
    m.unstop();
    run(m, 1);
    expect(m.first.water).toBeGreaterThan(before + 5);
  });

  it('runs faster the further the tap is open', () => {
    expect(flowAt(0)).toBe(0);
    expect(flowAt(1)).toBe(F.flow);
    expect(flowAt(0.25)).toBeCloseTo(F.flow / 8, 12);
  });

  it('is solved by shutting the tap at the boundary and pouring the oil out of the top', () => {
    const m = ready();
    m.turn(0.8);
    run(m, 60, () => m.water < 8);
    m.turn(0.2);
    run(m, 60, () => m.water < 1);
    m.turn(0);
    expect(m.step).toBe('pour');
    expect(m.turn(0.5)).toMatch(/out of the top/);
    expect(m.pour()).toBe(true);
    expect(m.solved).toBe(true);
    expect(m.second).toBe(F.oil);
    expect(m.first.oil).toBe(0);
    expect(m.first.water + m.water).toBeCloseTo(F.water, 8);
  });

  it('is spoiled when the tap is left open too long, and can be done again', () => {
    const m = ready();
    m.turn(1);
    run(m, 60, () => m.spoiled);
    expect(m.step).toBe('spoiled');
    expect(m.tap).toBe(0);
    expect(m.first.oil).toBeGreaterThan(F.lost);
    expect(m.again()).toBe(true);
    expect([m.water, m.oil, m.stopper, m.step]).toEqual([F.water, F.oil, true, 'settle']);
  });

  it('draws the liquid level while the funnel is tipped, and lets out only what is above its lip', () => {
    // upright, it holds the volume of revolution up to that height
    let upright = 0;
    for (let i = 0; i < 2000; i++) upright += Math.PI * SEPARATOR.radius(0.018 + ((i + 0.5) * 0.282) / 2000) ** 2 * (0.282 / 2000);
    expect(tippedVolume(SEPARATOR, 0.0011, 0.3) / upright).toBeCloseTo(1, 1);
    const v = 0.4 * upright;
    for (const lean of [0.4, 0.9, 1.5]) expect(tippedVolume(SEPARATOR, lean, tippedLevel(SEPARATOR, lean, v)) / v).toBeCloseTo(1, 2);
    const holds = [0.6, 1.2, 1.5, 1.8, 2.1].map((lean) => tippedVolume(SEPARATOR, lean, lipOf(SEPARATOR, lean)));
    expect([...holds].sort((a, b) => b - a)).toEqual(holds);
    expect(holds[1]).toBeGreaterThan(v);
    expect(holds[4]).toBeLessThan(0.02 * v);
  });
});
