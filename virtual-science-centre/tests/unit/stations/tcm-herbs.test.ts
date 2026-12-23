import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HERBS, station } from '../../../src/stations/data/tcm/tcm-herbs';
import { Beam, HerbModel, MAX_TILT, armFor, balancedMass, colourWord, energyToWarm, herbMoment, momentInNcm, steamFrom, weightMoment } from '../../../src/stations/sims/tcm/tcm-herbs.model';

const [flowers, berries] = HERBS.slip;
const settle = (b: Beam, net: number, seconds = 4) => {
  for (let t = 0; t < seconds; t += 1 / 60) b.step(1 / 60, net);
};
/** fan, or let the fire be, until `until` is true: the seconds it took */
const run = (m: HerbModel, air: number, until: () => boolean, limit = 120, dt = 1 / 60) => {
  let t = 0;
  while (!until() && t < limit) {
    m.step(dt, air);
    t += dt;
  }
  return t;
};
const weigh = (m: HerbModel, grams: number) => {
  m.slide(armFor(grams));
  for (let i = 0; i < grams / HERBS.pinch; i++) m.addPinch();
};
const ready = () => {
  const m = new HerbModel();
  for (const line of HERBS.slip) {
    weigh(m, line.grams);
    m.tip();
  }
  m.addHerbs();
  m.pour();
  return m;
};

describe('Chinese herbs: the steelyard', () => {
  it('6 g is balanced at 1.5 cm and 12 g at 3.0 cm, by equal moments', () => {
    expect(armFor(flowers.grams)).toBe(1.5);
    expect(armFor(berries.grams)).toBe(3);
    expect(herbMoment(6)).toBe(weightMoment(1.5));
    expect(herbMoment(12)).toBe(weightMoment(3));
    expect(balancedMass(1.5)).toBe(6);
    expect(balancedMass(3)).toBe(12);
    expect(station.explain[0]).toContain('d = 6 × 5.0 ÷ 20 = 1.5 cm');
    expect(station.explain[0]).toContain('d = 3.0 cm');
  });
  it('in newtons, both moments for the flowers are 0.30 N cm', () => {
    expect((flowers.grams / 1000) * 10).toBeCloseTo(0.06, 10);
    expect((HERBS.weight / 1000) * 10).toBeCloseTo(0.2, 10);
    expect(momentInNcm(6, 5)).toBeCloseTo(0.3, 10);
    expect(momentInNcm(20, 1.5)).toBeCloseTo(0.3, 10);
    expect(station.explain[0]).toContain('0.060 N × 5.0 cm = 0.30 N cm, and 0.20 N × 1.5 cm = 0.30 N cm');
    const svg = readFileSync('src/stations/diagrams/tcm-herbs.svg', 'utf8');
    for (const s of ['0.060 N × 5.0 cm = 0.30 N cm', '0.20 N × 1.5 cm = 0.30 N cm', '147 000 J for 0.50 kg']) expect(svg).toContain(s);
  });
  it('the check: 8 g needs the 20 g weight 2.0 cm out', () => {
    expect(armFor(8)).toBe(2);
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(armFor(8));
    expect(check.feedback).toContain('40 ÷ 20 = 2.0 cm');
  });
  it('one notch balances one pinch, and every line of the slip can be weighed', () => {
    expect(balancedMass(HERBS.notch)).toBe(HERBS.pinch);
    for (const line of HERBS.slip) {
      expect(Number.isInteger(armFor(line.grams) / HERBS.notch)).toBe(true);
      expect(line.grams / HERBS.pinch).toBeLessThanOrEqual(HERBS.maxPinches);
      expect(armFor(line.grams)).toBeLessThanOrEqual(HERBS.maxArm);
    }
  });
  it('the empty pan is balanced by the beam; too little keeps the pan up, too much drops it', () => {
    const m = new HerbModel();
    expect(m.net).toBe(0);
    m.slide(1.5);
    m.addPinch();
    expect(m.net).toBeLessThan(0);
    m.addPinch();
    m.addPinch();
    expect(m.right).toBe(true);
    m.addPinch();
    expect(m.net).toBeGreaterThan(0);
    expect(m.tip()).toBe(false);
    m.putBack();
    expect(m.tip()).toBe(true);
    expect(m.asked?.id).toBe('berries');
  });
  it('a level beam at the wrong mark is not what the slip asks for', () => {
    const m = new HerbModel();
    weigh(m, 4);
    expect(m.level).toBe(true);
    expect(m.right).toBe(false);
    expect(m.tip()).toBe(false);
  });
  it('the weight drops into the nearest notch and stays on the marks', () => {
    const m = new HerbModel();
    m.slide(1.62);
    m.settle();
    expect(m.arm).toBe(1.5);
    m.slide(9);
    expect(m.arm).toBe(5);
    m.slide(-1);
    expect(m.arm).toBe(0);
  });
  it('the beam tips towards the greater moment, swings, and comes to rest level when they are equal', () => {
    const b = new Beam();
    settle(b, 10);
    expect(b.tilt).toBeGreaterThan(0.05);
    settle(b, -10);
    expect(b.tilt).toBeLessThan(-0.05);
    settle(b, 0);
    expect(Math.abs(b.tilt)).toBeLessThan(0.01);
    expect(b.resting).toBe(true);
    settle(b, 500);
    expect(b.tilt).toBeLessThanOrEqual(MAX_TILT * 1.08);
    b.step(0.01, 0, true);
    expect(b.tilt).toBe(0);
  });
});

describe('Chinese herbs: the pot', () => {
  it('0.50 kg of water from 30 °C to 100 °C takes 147 000 J', () => {
    expect(energyToWarm(0.5, 30, 100)).toBe(147000);
    expect(station.explain[1]).toContain('0.50 kg × 4200 J/(kg °C) × 70 °C = 147 000 J');
    const m = ready();
    run(m, 1, () => m.temperature >= 100);
    expect(m.warmed).toBeCloseTo(147000, 3);
  });
  it('fanning harder warms the water faster: about 11 s of hard fanning, and ten times the power of a quiet fire', () => {
    const hard = ready();
    const half = ready();
    const quick = run(hard, 1, () => hard.temperature >= 100);
    expect(quick).toBeGreaterThan(9);
    expect(quick).toBeLessThan(13);
    expect(run(half, 0.5, () => half.temperature >= 100)).toBeGreaterThan(quick * 1.5);
    expect(HERBS.fierce / HERBS.gentle).toBe(10);
  });
  it('at 100 °C it boils and never gets hotter; a fiercer fire only makes more steam', () => {
    const made = [0.3, 1].map((air) => {
      const m = ready();
      run(m, air, () => m.boiling);
      const from = m.steam;
      for (let i = 0; i < 120; i++) {
        m.step(1 / 60, air);
        expect(m.temperature).toBe(100);
      }
      return m.steam - from;
    });
    expect(made[1]).toBeGreaterThan(made[0] * 2);
  });
  it('the energy given at 100 °C is mL: 2 260 000 J for each kilogram, and the pot loses just that much water', () => {
    expect(steamFrom(2260000)).toBe(1);
    expect(station.explain[1]).toContain('specific latent heat of vaporisation of water is about 2 260 000 J/kg');
    const m = ready();
    run(m, 1, () => m.stage === 'simmer');
    expect(m.boiled).toBeGreaterThanOrEqual(HERBS.proof);
    expect(HERBS.water - m.water).toBeCloseTo(m.boiled / 2.26e6, 9);
  });
  it('the plateau counts as found only after hard fanning', () => {
    const m = ready();
    run(m, 1, () => m.boiling);
    run(m, 0, () => false, 20);
    expect(m.stage).toBe('boil');
    expect(m.minutes).toBe(0);
    run(m, 1, () => m.stage === 'simmer', 30);
    expect(m.stage).toBe('simmer');
  });
  it('left to simmer, 30 minutes pass in about 15 s, still at 100 °C, and the water turns deep amber', () => {
    const m = ready();
    run(m, 1, () => m.stage === 'simmer');
    expect(m.pace).toBe(10);
    const pale = m.colour;
    const t = run(m, 0, () => m.stage === 'strain');
    expect(t).toBeGreaterThan(14);
    expect(t).toBeLessThan(21);
    expect(m.temperature).toBe(100);
    expect(m.colour).toBeGreaterThan(pale + 0.3);
    expect(colourWord(m.colour)).toBe('deep amber');
    // 140 W for 30 minutes boils off 252 000 J ÷ 2 260 000 J/kg = 0.11 kg
    expect(steamFrom(HERBS.gentle * 30 * 60)).toBeCloseTo(0.11, 2);
    expect(m.water).toBeGreaterThan(0.25);
    expect(m.shut).toBe(false);
  });
  it('a pot fanned until it is nearly dry stops, and a top-up cools it by mixing', () => {
    const m = ready();
    run(m, 1, () => m.shut, 200);
    expect(m.shut).toBe(true);
    const left = m.water;
    expect(left).toBeGreaterThan(0.1);
    expect(m.power).toBe(0);
    expect(m.pour()).toBe(true);
    expect(m.water).toBe(0.5);
    expect(m.temperature).toBeCloseTo((left * 100 + (0.5 - left) * 30) / 0.5, 9);
    expect(m.shut).toBe(false);
  });
});

describe('Chinese herbs: the strainer, and the whole job', () => {
  it('runs from the slip to the bowl, and nothing can be done out of turn', () => {
    const m = new HerbModel();
    expect(m.addHerbs()).toBe(false);
    expect(m.pour()).toBe(false);
    weigh(m, 6);
    m.tip();
    m.slide(3);
    for (let i = 0; i < 6; i++) m.addPinch();
    m.tip();
    expect(m.stage).toBe('load');
    m.strain(1);
    expect(m.strained).toBe(0);
    m.addHerbs();
    m.pour();
    expect(m.stage).toBe('heat');
    run(m, 1, () => m.stage === 'simmer');
    run(m, 0, () => m.stage === 'strain');
    m.strain(0.5);
    expect(m.solved).toBe(false);
    m.strain(0.6);
    expect(m.solved).toBe(true);
  });
  it('the words: a solvent, a residue and a filtrate; the right answer to the boiling question; no dashes', () => {
    expect(station.explain[2]).toMatch(/solvent.*residue.*filtrate/);
    const mcq = station.checks[1];
    expect(mcq.kind === 'mcq' && mcq.options[mcq.answer]).toContain('stays at 100 °C, because the extra energy turns water into steam');
    const words = JSON.stringify(station);
    expect(words).not.toMatch(/[—–]/);
    // the ether story is told as history, with the safety line in the same paragraph
    expect(station.explain[3]).toMatch(/78 °C.*35 °C.*only as a registered practitioner or a doctor advises/);
  });
});
