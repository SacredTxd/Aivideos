import { describe, expect, it } from 'vitest';
import { FRACTIONS as F, station } from '../../../src/stations/data/chem/chem-fractional-distillation';
import { FractionsModel, carried, heatOf, topAt } from '../../../src/stations/sims/chem/chem-fractional-distillation.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: FractionsModel, seconds: number, until?: () => boolean): void => {
  for (let i = 0; i < Math.round(seconds * 20) && !until?.(); i++) m.update(0.05);
};
const ready = (): FractionsModel => {
  const m = new FractionsModel();
  expect(m.put('column', 'rim')).toBeNull();
  expect(m.put('thermometer', 'head')).toBeNull();
  expect(m.put('condenser', 'arm')).toBeNull();
  return m;
};
/** Lit with the hole shut, then a gentle blue flame. */
const lit = (gas = 0.5): FractionsModel => {
  const m = ready();
  expect(m.setGas(gas)).toBeNull();
  m.setAir(1);
  return m;
};

describe('fractional distillation', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('How do you separate ethanol from water?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 1]]);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
  });

  it('answers the number check with the lowest of the three boiling points', () => {
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    expect(c.answer).toBe(Math.min(65, 78, 97));
    for (const t of ['methanol (boiling point 65 °C)', 'ethanol (78 °C)', 'propan-1-ol (97 °C)']) expect(c.prompt).toContain(t);
    expect(markCheck(c, '65')).toBe(true);
    expect(markCheck(c, '78')).toBe(false);
  });

  it('answers the second check with less gas', () => {
    const c = station.checks[1];
    if (c.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(c.options[c.answer]).toMatch(/^Turn the gas down/);
  });

  it('gives 78 °C for ethanol, 100 °C for water, and between them in step with the share of water', () => {
    expect([topAt(0), topAt(0.5), topAt(1)]).toEqual([78, 89, 100]);
    expect(F.ethanol + F.water).toBe(100);
  });

  it('heats less with the air hole shut, and carries water over only when it heats too hard', () => {
    expect(heatOf(1, 1)).toBeCloseTo(1, 12);
    expect(heatOf(1, 0)).toBeCloseTo(F.heat.yellow, 12);
    expect(heatOf(1, 0)).toBeLessThan(F.heat.low);
    expect(carried(F.heat.high)).toBe(0);
    expect(carried(1)).toBeCloseTo(F.heat.carry, 12);
  });

  it('refuses a wrong place, and a flame before all is ready, and says why', () => {
    const m = new FractionsModel();
    expect(m.put('column', 'arm')).toMatch(/neck of the round flask/);
    expect(m.put('thermometer', 'rim')).toMatch(/top of the column/);
    expect(m.put('condenser', 'arm')).toMatch(/column on the flask first/);
    expect(m.setGas(0.5)).toMatch(/flask is open/);
    m.put('column', 'rim');
    expect(m.setGas(0.5)).toMatch(/thermometer in first/);
    m.put('thermometer', 'head');
    expect(m.setGas(0.5)).toMatch(/must not escape/);
    m.put('condenser', 'arm');
    m.setAir(1);
    expect(m.setGas(0.5)).toMatch(/Shut the air hole/);
    m.setAir(0);
    expect(m.setGas(0.5)).toBeNull();
    expect(m.lit).toBe(true);
    expect(m.change()).toMatch(/still empty/);
  });

  it('sends nothing over with a flame that is too small', () => {
    const m = lit(0.15);
    run(m, 90);
    expect(m.flasks[0].ethanol).toBe(0);
    expect(m.top).toBeLessThan(40);
  });

  it('holds 78 °C with a gentle flame, and goes above it with a strong one', () => {
    const gentle = lit(0.5);
    run(gentle, 20);
    expect(gentle.top).toBeCloseTo(78, 0);
    expect(gentle.flasks[0].ethanol).toBeGreaterThan(5);
    expect(gentle.flasks[0].water).toBe(0);
    expect(gentle.change()).toMatch(/Not yet/);
    const strong = lit(1);
    run(strong, 60, () => strong.spoiled);
    expect(strong.spoiled).toBe(true);
    expect(strong.top).toBeGreaterThan(82);
    expect(strong.lit).toBe(false);
    expect(strong.again()).toBe(true);
    expect([strong.left.ethanol, strong.left.water, strong.flasks[0].water, strong.step]).toEqual([F.ethanol, F.water, 0, 'light']);
  });

  it('is solved by two fractions: ethanol at 78 °C, then water at 100 °C', () => {
    const m = lit(0.5);
    run(m, 90, () => m.step === 'change');
    expect(m.step).toBe('change');
    expect(m.top).toBeGreaterThan(79);
    expect(m.share(0).ethanol).toBeGreaterThan(95);
    expect(m.flasks[0].ethanol).toBeGreaterThan(34);
    expect(m.change()).toBeNull();
    m.setGas(1);
    run(m, 60, () => m.solved);
    expect(m.solved).toBe(true);
    expect(m.top).toBeGreaterThan(98.5);
    expect(m.share(1).water).toBeGreaterThan(70);
    // nothing is lost on the way
    const all = m.left.ethanol + m.left.water + m.flasks.reduce((t, c) => t + c.ethanol + c.water, 0);
    expect(all).toBeCloseTo(100, 6);
  });

  it('spoils the first flask when it is left there too long', () => {
    const m = lit(0.5);
    run(m, 120, () => m.spoiled);
    expect(m.spoiled).toBe(true);
    expect(m.top).toBeGreaterThan(90);
    expect(m.setGas(0.5)).toBeNull();
    expect(m.lit).toBe(false);
  });
});
