import { describe, expect, it } from 'vitest';
import { FUEL, station } from '../../../src/stations/data/rocket/rocket-fuel-tanks';
import { BondModel, TankModel, gasVolume, givenOut, kelvin, overall, pressure, solved, takenIn, temperature, timesSmaller } from '../../../src/stations/sims/rocket/rocket-fuel-tanks.model';

describe('fuel tanks: the bonds', () => {
  it('breaking the bonds of 2 mol of H₂ and 1 mol of O₂ takes in 2 × 436 + 496 = 1368 kJ', () => {
    expect(takenIn()).toBe(1368);
  });

  it('making the four moles of O–H bonds in 2 mol of H₂O gives out 4 × 463 = 1852 kJ', () => {
    expect(givenOut()).toBe(1852);
  });

  it('overall 1852 − 1368 = 484 kJ is given out: exothermic', () => {
    expect(overall()).toBe(484);
    expect(givenOut()).toBeGreaterThan(takenIn());
  });

  it('the equation balances: 4 H and 2 O on each side', () => {
    const m = new BondModel();
    // 2 H₂ + O₂: two H–H bonds and one O=O bond hold four hydrogen atoms and two oxygen atoms
    expect(m.bonds.filter((b) => b.kind === 'HH')).toHaveLength(2);
    expect(m.bonds.filter((b) => b.kind === 'OO')).toHaveLength(1);
    while (m.nextBreak()) m.breakBond(m.nextBreak()!);
    while (m.nextMake()) m.makeBond(...m.nextMake()!);
    // 2 H₂O: each oxygen atom holds two hydrogen atoms, and no atom is left over
    expect(m.hydrogensOn(4)).toBe(2);
    expect(m.hydrogensOn(5)).toBe(2);
    expect([0, 1, 2, 3, 4, 5].some((a) => m.free(a))).toBe(false);
    expect(m.done).toBe(true);
  });

  it('the energy level rises with each bond broken and falls with each bond made', () => {
    const m = new BondModel();
    expect(m.level).toBe(0);
    while (m.nextBreak()) m.breakBond(m.nextBreak()!);
    expect(m.steps.map((s) => s.level)).toEqual([436, 872, 1368]);
    expect(m.steps.every((s) => !s.made)).toBe(true);
    while (m.nextMake()) m.makeBond(...m.nextMake()!);
    expect(m.steps.map((s) => s.level)).toEqual([436, 872, 1368, 905, 442, -21, -484]);
    expect(m.takenIn).toBe(1368);
    expect(m.givenOut).toBe(1852);
    expect(m.level).toBe(-484);
  });

  it('the level ends 484 kJ below the start in whatever order the bonds are handled', () => {
    const m = new BondModel();
    m.breakBond(m.bonds.find((b) => b.kind === 'OO')!);
    m.breakBond(m.bonds.find((b) => b.kind === 'HH')!);
    expect(m.makeBond(0, 4)).toBe(true);
    expect(m.makeBond(1, 5)).toBe(true);
    expect(m.level).toBe(496 + 436 - 2 * 463);
    m.breakBond(m.nextBreak()!);
    expect(m.makeBond(2, 5)).toBe(true);
    expect(m.makeBond(3, 4)).toBe(true);
    expect(m.done).toBe(true);
    expect(m.level).toBe(-484);
  });

  it('atoms only bond when they are free to', () => {
    const m = new BondModel();
    expect(m.canMake(0, 4)).toBe(false); // both still in their molecules
    m.breakBond(m.bonds[0]);
    expect(m.free(0)).toBe(true);
    expect(m.canMake(0, 4)).toBe(false); // the oxygen atom is still in O=O
    m.breakBond(m.bonds.find((b) => b.kind === 'OO')!);
    expect(m.canMake(0, 4)).toBe(true);
    expect(m.canMake(2, 4)).toBe(false); // that hydrogen atom is still in H–H
    expect(m.canMake(4, 5)).toBe(false); // two oxygen atoms
    expect(m.canMake(0, 1)).toBe(false); // two hydrogen atoms
    m.makeBond(0, 4);
    m.makeBond(1, 4);
    expect(m.hydrogensOn(4)).toBe(2);
    m.breakBond(m.nextBreak()!);
    expect(m.canMake(2, 4)).toBe(false); // an oxygen atom holds two hydrogen atoms, no more
    expect(m.canMake(2, 5)).toBe(true);
    // the bonds of the water are not broken again
    expect(m.breakBond(m.bonds.find((b) => b.kind === 'OH')!)).toBe(false);
  });
});

describe('fuel tanks: the cylinder of hydrogen', () => {
  it('the chiller takes the hydrogen from 27 °C to its boiling point, −253 °C', () => {
    expect(temperature(0)).toBe(27);
    expect(temperature(1)).toBe(-253);
    expect(temperature(0.5)).toBe(-113);
    expect(kelvin(27)).toBe(300);
    expect(kelvin(-253)).toBe(20);
    expect(FUEL.oxygenBoiling).toBe(-183);
  });

  it('the hardest push raises the pressure to 500 kPa and squeezes the gas to one-fifth', () => {
    expect(pressure(0)).toBe(100);
    expect(pressure(1)).toBe(500);
    expect(gasVolume(27, 500)).toBeCloseTo(0.2, 12);
    const t = new TankModel();
    t.setPush(1);
    expect(t.volume).toBeCloseTo(0.2, 12);
    expect(t.liquid).toBe(false); // squeezing alone does not make it a liquid
    expect(t.squeezed).toBe(true);
    t.setPush(0);
    expect(t.volume).toBe(1);
  });

  it('cooled at a steady pressure the gas shrinks in proportion to its temperature in kelvin: 1/15 at −253 °C', () => {
    expect(gasVolume(-253, 100)).toBeCloseTo(1 / 15, 12);
    expect(gasVolume(-123, 100)).toBeCloseTo(0.5, 12);
    const t = new TankModel();
    let last = t.volume;
    for (let i = 0; i < 29; i++) {
      t.turn(0.1);
      expect(t.volume).toBeLessThan(last);
      last = t.volume;
    }
    expect(t.liquid).toBe(false);
    expect(t.temperature).toBeGreaterThan(-253);
  });

  it('three turns of the chiller bring it to −253 °C, where it is a liquid taking about 800 times less room', () => {
    const t = new TankModel();
    t.turn(1);
    t.turn(1);
    expect(t.liquid).toBe(false);
    t.turn(1);
    expect(t.temperature).toBe(-253);
    expect(t.liquid).toBe(true);
    expect(t.liquefied).toBe(true);
    expect(t.volume).toBeCloseTo(1 / 800, 12);
    // a liquid can hardly be squeezed: pushing does not change its volume, and does not count as squeezing the gas
    t.setPush(1);
    expect(t.volume).toBeCloseTo(1 / 800, 12);
    expect(t.squeezed).toBe(false);
    // warmed again, it boils back to a gas
    t.setPush(0);
    t.turn(-3);
    expect(t.liquid).toBe(false);
    expect(t.volume).toBe(1);
    expect(t.liquefied).toBe(true);
  });

  it('"about 800 times": the densities of liquid and gas give 788 to 857 for hydrogen and for oxygen', () => {
    const h = FUEL.density.hydrogen;
    const o = FUEL.density.oxygen;
    expect(timesSmaller(h.gas0, h.liquid)).toBeCloseTo(788, 0);
    expect(timesSmaller(h.gas20, h.liquid)).toBeCloseTo(845, 0);
    expect(timesSmaller(o.gas0, o.liquid)).toBeCloseTo(798, 0);
    expect(timesSmaller(o.gas20, o.liquid)).toBeCloseTo(857, 0);
    for (const x of [timesSmaller(h.gas0, h.liquid), timesSmaller(h.gas20, h.liquid), timesSmaller(o.gas0, o.liquid), timesSmaller(o.gas20, o.liquid)]) {
      expect(Math.abs(x - FUEL.factor) / FUEL.factor).toBeLessThan(0.08);
    }
  });

  it('the particles are drawn slower as the gas cools', () => {
    const t = new TankModel();
    expect(t.speed).toBe(1);
    t.turn(1.5);
    expect(t.speed).toBeCloseTo(Math.sqrt(160 / 300), 12);
  });
});

describe('fuel tanks: the station', () => {
  it('is solved by the buttons alone: three bonds broken, four made, the piston pushed, three turns of the chiller', () => {
    const b = new BondModel();
    const t = new TankModel();
    for (let i = 0; i < 3; i++) b.breakBond(b.nextBreak()!);
    expect(b.nextBreak()).toBeNull();
    for (let i = 0; i < 4; i++) b.makeBond(...b.nextMake()!);
    expect(b.nextMake()).toBeNull();
    expect(solved(b, t)).toBe(false);
    t.setPush(1);
    t.setPush(0);
    expect(solved(b, t)).toBe(false);
    for (let i = 0; i < 3; i++) t.turn(1);
    expect(solved(b, t)).toBe(true);
  });

  it('the checks: 484 kJ, and the particle explanation', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'number' && first.answer).toBe(overall());
    expect(first.kind === 'number' && first.unit).toBe('kJ');
    expect(second.kind === 'mcq' && second.options[second.answer]).toMatch(/particles are close together/);
    const text = station.explain.join(' ');
    for (const figure of ['1368 kJ', '1852 kJ', '484 kJ', '−253 °C', '−183 °C', '800 times']) expect(text).toContain(figure);
  });
});
