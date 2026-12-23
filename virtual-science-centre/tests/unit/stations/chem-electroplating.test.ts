import { describe, expect, it } from 'vitest';
import { HALF_EQUATIONS, PLATING, station } from '../../../src/stations/data/chem/chem-electroplating';
import { PlatingModel, amps, charge, grams, massDeposited, massFromCharge, molesOfCopper, molesOfElectrons, reading } from '../../../src/stations/sims/chem/chem-electroplating.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const SUBSCRIPTS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** Count the atoms and add up the charges on one side of a half-equation written like "Cu²⁺(aq) + 2e⁻". */
function side(text: string): { atoms: Record<string, number>; charge: number } {
  const atoms: Record<string, number> = {};
  let total = 0;
  for (const term of text.split(' + ')) {
    const [, coefficient, rest] = /^(\d*)(.+)$/.exec(term.trim())!;
    const n = Number(coefficient || 1);
    const species = rest.replace(/\((s|l|g|aq)\)$/, '');
    if (species === 'e⁻') {
      total -= n;
      continue;
    }
    const sign = /([²³]?)([⁺⁻])$/.exec(species);
    if (sign) total += n * (sign[1] === '²' ? 2 : sign[1] === '³' ? 3 : 1) * (sign[2] === '⁺' ? 1 : -1);
    const formula = species.replace(/[²³]?[⁺⁻]$/, '').replace(/[₀-₉]/g, (d) => SUBSCRIPTS[d]);
    for (const [, element, count] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) atoms[element] = (atoms[element] ?? 0) + n * Number(count || 1);
  }
  return { atoms, charge: total };
}

/** Run the model for some seconds of real time in small steps. */
function run(m: PlatingModel, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
}

/** Weigh both electrodes and hang them back. */
function weighBoth(m: PlatingModel): void {
  expect(m.weigh('key')).toBe(true);
  expect(m.weigh('strip')).toBe(true);
  expect(m.hangBack()).toBe(true);
}

/** Clip the leads the right way round: black (negative) to the key, red (positive) to the copper strip. */
function rightWay(m: PlatingModel): void {
  m.clip('red', 'strip');
  m.clip('black', 'key');
}

describe('electroplating: the half-equations', () => {
  it('are balanced in atoms and in charge, with state symbols', () => {
    for (const eq of [HALF_EQUATIONS.cathode, HALF_EQUATIONS.anode]) {
      const [left, right] = eq.split(' → ').map(side);
      expect(left.atoms).toEqual(right.atoms);
      expect(left.charge).toBe(right.charge);
    }
    expect(HALF_EQUATIONS.cathode).toBe('Cu²⁺(aq) + 2e⁻ → Cu(s)');
    expect(HALF_EQUATIONS.anode).toBe('Cu(s) → Cu²⁺(aq) + 2e⁻');
  });
  it('the cathode reaction is a gain of electrons and the anode reaction a loss', () => {
    // electrons on the left are gained (reduction); electrons on the right are lost (oxidation)
    expect(HALF_EQUATIONS.cathode.split(' → ')[0]).toContain('2e⁻');
    expect(HALF_EQUATIONS.anode.split(' → ')[1]).toContain('2e⁻');
    expect(side('Cu²⁺(aq) + 2e⁻').charge).toBe(0);
    expect(side('SO₄²⁻(aq)').charge).toBe(-2);
    expect(side('SO₄²⁻(aq)').atoms).toEqual({ S: 1, O: 4 });
  });
});

describe('electroplating: the rate of the model', () => {
  it('0.50 A for one minute is 30 C, which deposits about 0.0099 g of copper', () => {
    expect(charge(0.5, 1)).toBe(30);
    expect(molesOfElectrons(30)).toBeCloseTo(0.000311, 6);
    expect(molesOfCopper(30)).toBeCloseTo(0.000155, 6);
    expect(molesOfCopper(30)).toBeCloseTo(molesOfElectrons(30) / 2, 12);
    expect(massFromCharge(0.5, 1)).toBeCloseTo(0.00987, 5);
    expect(massFromCharge(0.5, 1).toPrecision(2)).toBe('0.0099');
    // the model's round figure
    expect(massFromCharge(0.5, 1).toFixed(3)).toBe('0.010');
    expect(PLATING.rate).toBe(0.01);
    expect(massDeposited(0.5, 1)).toBe(0.01);
  });
  it('the mass deposited is proportional to the time and to the current', () => {
    expect(massDeposited(0.5, 10)).toBe(0.1);
    expect(massDeposited(1.0, 10)).toBe(0.2);
    expect(massDeposited(0.5, 20)).toBe(0.2);
    expect(massDeposited(0.5, 25)).toBe(0.25);
    expect(massDeposited(1.0, 25)).toBe(0.5);
    expect(massDeposited(0, 10)).toBe(0);
    // within 2 % of the mass worked from the charge
    expect(Math.abs(massDeposited(0.5, 10) - massFromCharge(0.5, 10)) / massFromCharge(0.5, 10)).toBeLessThan(0.02);
  });
  it('the balance reads to 0.01 g', () => {
    expect(grams(reading(12.4))).toBe('12.40');
    expect(grams(reading(12.5))).toBe('12.50');
    expect(grams(reading(19.9))).toBe('19.90');
    expect(amps(0.5)).toBe('0.50');
  });
});

describe('electroplating: the circuit', () => {
  it('no current flows until one lead is on each electrode and the knob is turned up', () => {
    const m = new PlatingModel();
    expect(m.toggle()).toBe(true);
    expect(m.current).toBe(0);
    expect(m.message).toContain('the circuit is not complete');
    m.toggle();
    rightWay(m);
    m.toggle();
    expect(m.current).toBe(0);
    expect(m.message).toContain('the knob is at 0');
    // the knob is locked while the switch is on
    expect(m.setCurrent(0.5)).toBe(false);
    expect(m.clip('red', 'key')).toBe(false);
    expect(m.swap()).toBe(false);
    expect(m.weigh('key')).toBe(false);
    m.toggle();
    expect(m.setCurrent(0.5)).toBe(true);
    m.toggle();
    expect(m.current).toBe(0.5);
  });
  it('a clip put on an electrode sends the other lead\'s clip back to its peg', () => {
    const m = new PlatingModel();
    rightWay(m);
    expect(m.leads).toEqual({ red: 'strip', black: 'key' });
    expect(m.cathode).toBe('key');
    expect(m.anode).toBe('strip');
    m.clip('red', 'key');
    expect(m.leads).toEqual({ red: 'key', black: 'park' });
    expect(m.complete).toBe(false);
    m.clip('black', 'strip');
    expect(m.cathode).toBe('strip');
    expect(m.anode).toBe('key');
  });
  it('the key is plated only when it is the cathode', () => {
    const m = new PlatingModel();
    m.setCurrent(0.5);
    m.clip('red', 'key');
    m.clip('black', 'strip');
    m.toggle();
    expect(m.current).toBe(0.5);
    expect(m.plating).toBe(false);
    expect(m.message).toContain('The object to be plated must be the cathode');
    run(m, 11);
    expect(m.on).toBe(false);
    expect(m.deposited).toBe(0);
    expect(m.mass).toEqual({ key: 12.4, strip: 20 });
    expect(m.stages).toHaveLength(1);
    expect(m.triedWrong).toBe(true);
    expect(m.message).toContain('The key is still grey');
    rightWay(m);
    m.toggle();
    expect(m.plating).toBe(true);
    expect(m.message).toContain(HALF_EQUATIONS.cathode);
    expect(m.message).toContain(HALF_EQUATIONS.anode);
  });
  it('sugar solution is a non-electrolyte: the ammeter reads zero and nothing is plated', () => {
    const m = new PlatingModel();
    rightWay(m);
    m.setCurrent(1);
    expect(m.swap()).toBe(true);
    expect(m.liquid).toBe('sugar');
    m.toggle();
    expect(m.current).toBe(0);
    expect(m.message).toContain('no ions to carry the charge');
    expect(m.message).toContain('non-electrolyte');
    run(m, 5);
    expect(m.minutes).toBe(0);
    expect(m.deposited).toBe(0);
    expect(m.flows()).toBeNull();
    m.toggle();
    m.swap();
    m.toggle();
    expect(m.current).toBe(1);
  });
});

describe('electroplating: which way everything moves', () => {
  it('electrons flow from the negative terminal to the cathode and from the anode to the positive terminal', () => {
    const m = new PlatingModel();
    m.setCurrent(0.5);
    rightWay(m);
    expect(m.flows()).toBeNull();
    m.toggle();
    const f = m.flows()!;
    expect(f.electrons[0]).toEqual({ from: 'negative terminal', to: 'key' });
    expect(f.electrons[1]).toEqual({ from: 'strip', to: 'positive terminal' });
    // the black lead joins the negative terminal to the cathode; the red lead joins the anode to the positive terminal
    expect(m.leads.black).toBe(f.electrons[0].to);
    expect(m.leads.red).toBe(f.electrons[1].from);
  });
  it('positive copper(II) ions move towards the cathode and negative sulfate ions towards the anode', () => {
    const m = new PlatingModel();
    m.setCurrent(0.5);
    rightWay(m);
    m.toggle();
    const f = m.flows()!;
    expect(f.cations).toEqual({ ion: 'Cu²⁺', towards: 'key' });
    expect(f.anions).toEqual({ ion: 'SO₄²⁻', towards: 'strip' });
    expect(f.cations.towards).toBe(m.cathode);
    expect(f.anions.towards).toBe(m.anode);
  });
  it('with the leads the other way round every arrow turns round with them', () => {
    const m = new PlatingModel();
    m.setCurrent(0.5);
    m.clip('red', 'key');
    m.clip('black', 'strip');
    m.toggle();
    const f = m.flows()!;
    expect(f.electrons[0].to).toBe('strip');
    expect(f.electrons[1].from).toBe('key');
    expect(f.cations.towards).toBe('strip');
    expect(f.anions.towards).toBe('key');
  });
});

describe('electroplating: timed runs and the balance', () => {
  it('the stop-clock counts a minute a second, and the timer ends the run at 10 minutes', () => {
    const m = new PlatingModel();
    weighBoth(m);
    rightWay(m);
    m.setCurrent(0.5);
    m.toggle();
    run(m, 4);
    expect(m.minutes).toBe(4);
    expect(m.deposited).toBeCloseTo(0.04, 9);
    run(m, 7);
    expect(m.on).toBe(false);
    expect(m.minutes).toBe(PLATING.timer);
    expect(m.deposited).toBeCloseTo(0.1, 9);
    expect(m.mass.key).toBeCloseTo(12.5, 9);
    expect(m.mass.strip).toBeCloseTo(19.9, 9);
    expect(m.stages).toHaveLength(2);
    expect(m.stages[1]).toMatchObject({ n: 1, current: 0.5, minutes: 10 });
    expect(m.message).toContain('Run 1: 0.50 A for 10 min');
    expect(m.message).toContain('still blue');
  });
  it('the key gains exactly what the copper strip loses, and a second run shows the proportion', () => {
    const m = new PlatingModel();
    weighBoth(m);
    expect(m.stages[0].read).toEqual({ key: 12.4, strip: 20 });
    rightWay(m);
    m.setCurrent(0.5);
    m.toggle();
    run(m, 11);
    expect(m.solved).toBe(false);
    m.weigh('key');
    expect(m.balance).toBeCloseTo(12.5, 9);
    expect(m.change(1, 'key')).toBe(0.1);
    expect(m.message).toContain('12.50 g: +0.10 g in run 1 (0.50 A for 10 min)');
    expect(m.balanced).toBeNull();
    m.weigh('strip');
    expect(m.onPan).toBe('strip');
    expect(m.balance).toBeCloseTo(19.9, 9);
    expect(m.change(1, 'strip')).toBe(-0.1);
    expect(m.message).toContain('The key gained 0.10 g and the copper strip lost 0.10 g');
    expect(m.balanced?.n).toBe(1);
    expect(m.solved).toBe(false);
    // the switch cannot be thrown with an electrode on the balance
    expect(m.toggle()).toBe(false);
    m.hangBack();
    // one more run at twice the current
    m.setCurrent(1);
    m.toggle();
    run(m, 11);
    m.weigh('key');
    expect(m.change(2, 'key')).toBe(0.2);
    expect(m.message).toContain('+0.20 g in run 2 (1.00 A for 10 min)');
    expect(m.message).toContain('proportional to the current and to the time');
    expect(m.measured.map((s) => s.n)).toEqual([1, 2]);
    expect(m.solved).toBe(true);
    // twice the current for the same time: twice the mass
    expect(m.change(2, 'key')! / m.change(1, 'key')!).toBeCloseTo(2, 9);
  });
  it('a run switched off early deposits in proportion to its time', () => {
    const m = new PlatingModel();
    weighBoth(m);
    rightWay(m);
    m.setCurrent(0.5);
    m.toggle();
    run(m, 5.02);
    m.toggle();
    expect(m.minutes).toBe(5);
    m.weigh('key');
    expect(m.change(1, 'key')).toBe(0.05);
    m.weigh('strip');
    expect(m.change(1, 'strip')).toBe(-0.05);
    expect(m.balanced?.n).toBe(1);
  });
  it('without a weighing before the run the change is not known', () => {
    const m = new PlatingModel();
    rightWay(m);
    m.setCurrent(0.5);
    m.toggle();
    run(m, 11);
    m.weigh('key');
    expect(m.change(1, 'key')).toBeNull();
    expect(m.message).toContain('It was not weighed before that run');
    expect(m.measured).toHaveLength(0);
  });
});

describe('electroplating: the station', () => {
  it('passes the schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.id).toBe('chem-electroplating');
    expect(station.number).toBe(6);
  });
  it('the checks agree with the model', () => {
    const [number, mcq] = station.checks;
    expect(number.kind === 'number' && number.answer).toBe(massDeposited(0.5, 25));
    expect(number.feedback).toContain('0.010 g/min × 25 min = 0.25 g');
    expect(number.feedback).toContain(`${massDeposited(1, 25).toFixed(2)} g`);
    expect(markCheck(number, '0.25')).toBe(true);
    expect(markCheck(number, '2.5')).toBe(false);
    expect(mcq.kind === 'mcq' && mcq.options[mcq.answer]).toContain('As the cathode, joined to the negative terminal');
    expect(mcq.feedback).toContain(HALF_EQUATIONS.cathode);
    expect(mcq.feedback).toContain(HALF_EQUATIONS.anode);
  });
  it('the explanation uses the syllabus wording and the model\'s figures', () => {
    const text = station.explain.join(' ');
    expect(text).toContain(HALF_EQUATIONS.cathode);
    expect(text).toContain(HALF_EQUATIONS.anode);
    for (const phrase of ['cathode', 'anode', 'electrolyte', 'oxidised', 'reduced', 'loss of electrons', 'gain of electrons', 'not discharged', 'non-electrolyte', 'copper(II) sulfate', 'corrosion', 'about 0.010 g a minute at 0.50 A', '0.10 g in 10 minutes']) expect(text).toContain(phrase);
    expect(text).toContain('electrons flow from the negative terminal to the cathode and from the anode to the positive terminal');
    expect(text).toContain('Cu²⁺ ions move towards the cathode and SO₄²⁻ ions move towards the anode');
    expect(text).not.toMatch(/sulph|color\b|center/);
  });
});
