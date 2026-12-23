import { describe, expect, it } from 'vitest';
import { EQUATION, RATES, station } from '../../../src/stations/data/chem/chem-rates';
import {
  K_BASE,
  LEFT_WHEN_OVER,
  MR,
  RatesModel,
  acidNeeded,
  acidPresent,
  averageRate,
  compare,
  describe as words,
  differences,
  finalVolume,
  gradientAt,
  inExcess,
  mol,
  molesOfMarble,
  rateConstant,
  steps,
  timeOver,
  volumeAt,
  type Setup,
  type Size,
} from '../../../src/stations/sims/chem/chem-rates.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const SUBSCRIPTS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** Count the atoms on one side of an equation written like "CaCO₃(s) + 2HCl(aq)". */
function atoms(side: string): Record<string, number> {
  const total: Record<string, number> = {};
  for (const term of side.split(' + ')) {
    const plain = term
      .trim()
      .replace(/\((s|l|g|aq)\)$/, '')
      .replace(/[₀-₉]/g, (d) => SUBSCRIPTS[d]);
    const [, coefficient, formula] = /^(\d*)(.+)$/.exec(plain)!;
    for (const [, element, count] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) total[element] = (total[element] ?? 0) + Number(coefficient || 1) * Number(count || 1);
  }
  return total;
}

const BASE: Setup = { size: 'chips', conc: 1, temp: 25, mass: 0.5 };
const POWDER: Setup = { ...BASE, size: 'powder' };
const STRONG: Setup = { ...BASE, conc: 2 };
const WARM: Setup = { ...BASE, temp: 45 };
const HALF: Setup = { ...BASE, mass: 0.25 };

/** Do one whole run on the model by its steps, and leave the flask empty again. */
function runOf(m: RatesModel, o: { place?: 'stand' | 'bath'; conc?: number; size?: Size; mass?: number } = {}): void {
  m.empty();
  m.moveFlask(o.place ?? 'stand');
  expect(m.pour(o.conc ?? 1)).toBe(true);
  expect(m.tip(o.size ?? 'chips', o.mass ?? RATES.portion)).toBe(true);
  for (let i = 0; i < 4000 && !m.over; i++) m.update(0.05);
  expect(m.over).toBe(true);
}

describe('rates of reaction: the amounts', () => {
  it('the equation is balanced, with state symbols', () => {
    const [left, right] = EQUATION.symbols.split(' → ');
    expect(atoms(left)).toEqual(atoms(right));
    expect(atoms(left)).toEqual({ Ca: 1, C: 1, O: 3, H: 2, Cl: 2 });
    expect(EQUATION.symbols).toBe('CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)');
  });
  it('Mr of calcium carbonate is 40 + 12 + 3 × 16 = 100', () => {
    expect(MR).toBe(100);
  });
  it('0.50 g of marble is 0.0050 mol and gives 120 cm³ of carbon dioxide at r.t.p.', () => {
    expect(molesOfMarble(0.5)).toBeCloseTo(0.005, 12);
    expect(mol(molesOfMarble(0.5))).toBe('0.0050');
    expect(finalVolume(0.5)).toBe(120);
    // 0.0050 mol × 24 dm³/mol = 0.12 dm³
    expect(0.005 * RATES.molarVolume).toBeCloseTo(0.12, 12);
  });
  it('half the marble gives half the gas: 60 cm³ from 0.25 g', () => {
    expect(mol(molesOfMarble(0.25))).toBe('0.0025');
    expect(finalVolume(0.25)).toBe(60);
    expect(RATES.cards).toContain(finalVolume(RATES.half));
  });
  it('the acid is always in excess: 0.010 mol is needed and 0.050 mol or 0.10 mol is there', () => {
    expect(mol(acidNeeded(0.5))).toBe('0.010');
    expect(mol(acidPresent(1))).toBe('0.050');
    expect(mol(acidPresent(2))).toBe('0.10');
    for (const c of RATES.acids) for (const mass of [RATES.portion, RATES.half]) expect(inExcess(c, mass)).toBe(true);
    // it would not be with only 5 cm³ of 1.0 mol/dm³ acid: 0.005 mol is less than 0.010 mol
    expect(0.005).toBeLessThan(acidNeeded(0.5));
  });
});

describe('rates of reaction: the model curve', () => {
  it('the base run is within 1 cm³ of 120 cm³ at 120 s', () => {
    expect(K_BASE).toBeCloseTo(Math.log(120) / 120, 12);
    expect(K_BASE).toBeCloseTo(0.0399, 4);
    expect(volumeAt(BASE, 120)).toBeCloseTo(119, 6);
    expect(timeOver(BASE)).toBeCloseTo(120, 6);
    expect(LEFT_WHEN_OVER).toBeCloseTo(1 / 120, 12);
  });
  it('powder, the stronger acid and the warm bath each double the rate constant', () => {
    expect(steps(BASE)).toBe(0);
    for (const s of [POWDER, STRONG, WARM]) {
      expect(steps(s)).toBe(1);
      expect(rateConstant(s)).toBeCloseTo(2 * K_BASE, 12);
      expect(timeOver(s)).toBeCloseTo(60, 6);
    }
    expect(timeOver({ ...POWDER, conc: 2 })).toBeCloseTo(30, 6);
    expect(timeOver({ size: 'powder', conc: 2, temp: 45, mass: 0.5 })).toBeCloseTo(15, 6);
  });
  it('every 0.50 g run ends at the same volume, however fast it is', () => {
    for (const s of [BASE, POWDER, STRONG, WARM, { ...POWDER, conc: 2, temp: 45 }]) {
      expect(finalVolume(s.mass)).toBe(120);
      expect(volumeAt(s, 1e4)).toBeCloseTo(120, 6);
      expect(volumeAt(s, timeOver(s))).toBeCloseTo(119, 6);
    }
  });
  it('the half portion follows the same curve at half the height', () => {
    for (const t of [0, 10, 40, 120]) expect(volumeAt(HALF, t)).toBeCloseTo(volumeAt(BASE, t) / 2, 9);
    expect(timeOver(HALF)).toBeCloseTo(120, 6);
  });
  it('the gradient is the rate: steepest at the start, falling to nothing', () => {
    expect(gradientAt(BASE, 0)).toBeCloseTo(120 * K_BASE, 9);
    let last = Infinity;
    for (let t = 0; t <= 140; t += 10) {
      const g = gradientAt(BASE, t);
      expect(g).toBeLessThan(last);
      // and it agrees with the slope of the curve
      expect(g).toBeCloseTo((volumeAt(BASE, t + 1e-5) - volumeAt(BASE, t)) / 1e-5, 3);
      last = g;
    }
    expect(gradientAt(BASE, 120)).toBeLessThan(0.05);
    expect(gradientAt(POWDER, 0)).toBeCloseTo(2 * gradientAt(BASE, 0), 9);
  });
  it('an average rate comes from two readings', () => {
    expect(averageRate(0, 0, 60, 20)).toBe(3);
    expect(averageRate(volumeAt(BASE, 0), 0, volumeAt(BASE, 120), 120)).toBeCloseTo(119 / 120, 6);
  });
});

describe('rates of reaction: fair tests', () => {
  it('a test is fair when exactly one thing differs', () => {
    expect(compare(BASE, POWDER)).toEqual({ fair: true, differs: ['size'] });
    expect(compare(BASE, STRONG)).toEqual({ fair: true, differs: ['conc'] });
    expect(compare(BASE, WARM)).toEqual({ fair: true, differs: ['temp'] });
    expect(compare(BASE, HALF)).toEqual({ fair: true, differs: ['mass'] });
    expect(compare(POWDER, STRONG)).toEqual({ fair: false, differs: ['size', 'conc'] });
    expect(compare(BASE, BASE)).toEqual({ fair: false, differs: [] });
    expect(differences(BASE, { size: 'powder', conc: 2, temp: 45, mass: 0.25 })).toEqual(['size', 'conc', 'temp', 'mass']);
  });
  it('names a run in the bench\'s words', () => {
    expect(words(BASE)).toBe('large chips, 1.0 mol/dm³, 25 °C');
    expect(words({ ...HALF, temp: 45 })).toBe('0.25 g of large chips, 1.0 mol/dm³, 45 °C');
  });
});

describe('rates of reaction: the bench', () => {
  it('refuses steps out of order, and says why', () => {
    const m = new RatesModel();
    expect(m.tip('chips', 0.5)).toBe(false);
    expect(m.message).toContain('acid into the flask first');
    expect(m.pour(1)).toBe(true);
    expect(m.message).toContain('0.050 mol of HCl');
    expect(m.message).toContain('needs only 0.010 mol');
    expect(m.message).toContain('in excess');
    expect(m.pour(2)).toBe(false);
    expect(m.acid).toBe(1);
    expect(m.tip('chips', RATES.half)).toBe(false);
    expect(m.message).toContain('Predict first');
    expect(m.tip('chips', 0.5)).toBe(true);
    expect(m.message).toContain('0.50 g ÷ 100 g/mol = 0.0050 mol of CaCO₃');
    expect(m.message).toContain('0.0050 × 24 dm³/mol = 120 cm³ at r.t.p.');
    // the bung is in: the flask cannot be moved, emptied or given more marble until the reaction is over
    expect(m.moveFlask('bath')).toBe(false);
    expect(m.empty()).toBe(false);
    expect(m.tip('powder', 0.5)).toBe(false);
  });
  it('the stop-clock runs 10 times as fast as real time, and the syringe follows the curve', () => {
    const m = new RatesModel();
    m.pour(1);
    m.tip('chips', 0.5);
    for (let i = 0; i < 40; i++) m.update(0.05);
    expect(m.time).toBeCloseTo(20, 6);
    expect(m.volume).toBeCloseTo(volumeAt(BASE, 20), 6);
    expect(m.rate).toBeCloseTo(gradientAt(BASE, 20), 6);
    expect(m.marbleLeft).toBeCloseTo(1 - volumeAt(BASE, 20) / 120, 9);
    for (let i = 0; i < 400; i++) m.update(0.05);
    expect(m.over).toBe(true);
    expect(m.time).toBeCloseTo(120, 6);
    expect(m.volume).toBe(120);
    expect(m.runs).toHaveLength(1);
    expect(m.message).toContain('120 cm³ in 120 s');
  });
  it('three fair tests and the half-portion prediction meet the goal', () => {
    const m = new RatesModel();
    runOf(m);
    expect(m.factorsFound).toBe(0);
    runOf(m, { size: 'powder' });
    expect(m.found).toEqual({ size: true, conc: false, temp: false });
    expect(m.justFound).toEqual(['size']);
    expect(m.message).toContain('Run 2 v run 1: a fair test, only the particle size differs.');
    expect(m.message).toContain('Powder: over in 60 s. Large chips: 120 s. Both gave 120 cm³.');
    runOf(m, { conc: 2 });
    expect(m.found.conc).toBe(true);
    expect(m.message).toContain('Run 3 v run 1: a fair test, only the concentration of the acid differs.');
    expect(m.message).toContain('2.0 mol/dm³ acid: over in 60 s. 1.0 mol/dm³ acid: 120 s.');
    runOf(m, { place: 'bath' });
    expect(m.found.temp).toBe(true);
    expect(m.message).toContain('45 °C: over in 60 s. 25 °C: 120 s.');
    expect(m.solved).toBe(false);
    // every 0.50 g run ended at the same volume
    expect(m.runs.map((r) => r.final)).toEqual([120, 120, 120, 120]);
    expect(m.runs.map((r) => Math.round(r.over))).toEqual([120, 60, 60, 60]);
    // the half portion: predict, then test
    m.empty();
    expect(m.predict(60)).toBe(true);
    runOf(m, { mass: RATES.half });
    expect(m.volume).toBe(60);
    expect(m.halfTested).toBe(true);
    expect(m.message).toContain('half the marble gave half the gas, 60 cm³');
    expect(m.message).toContain('0.25 g is 0.0025 mol of CaCO₃');
    expect(m.message).toContain('You predicted 60 cm³: correct.');
    expect(m.solved).toBe(true);
  });
  it('a wrong prediction is tested just the same, and explained', () => {
    const m = new RatesModel();
    m.predict(120);
    runOf(m, { mass: RATES.half });
    expect(m.volume).toBe(60);
    expect(m.halfTested).toBe(true);
    expect(m.message).toContain('You predicted 120 cm³: not so. The marble is the limiting reactant.');
    // the card cannot be changed while that run is in the flask
    expect(m.predict(60)).toBe(false);
  });
  it('says when a test is not fair, and when nothing was changed', () => {
    const m = new RatesModel();
    runOf(m);
    runOf(m, { size: 'powder', place: 'bath' });
    expect(m.factorsFound).toBe(0);
    expect(m.message).toContain('Run 2 v run 1: not a fair test. The particle size and the temperature both differ');
    expect(m.note).toContain('Two things differ');
    runOf(m, { size: 'powder', place: 'bath' });
    expect(m.message).toContain('Run 3 repeats run 2: nothing was changed');
    // a run that is fair with two earlier runs at once finds both factors
    runOf(m, { size: 'powder' });
    expect(m.found).toEqual({ size: true, conc: false, temp: true });
    expect(m.message).toContain('Also fair with run');
    runOf(m, { size: 'powder', conc: 2, place: 'bath' });
    expect(m.found.conc).toBe(true);
  });
  it('the chart keeps the last six runs', () => {
    const m = new RatesModel();
    for (let i = 0; i < 8; i++) runOf(m, { size: i % 2 ? 'powder' : 'chips' });
    expect(m.runs).toHaveLength(RATES.keep);
    expect(m.runs.map((r) => r.n)).toEqual([3, 4, 5, 6, 7, 8]);
  });
});

describe('rates of reaction: the station', () => {
  it('passes the schema and stands at its anchor', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.id).toBe('chem-rates');
    expect(station.number).toBe(5);
  });
  it('the checks agree with the model', () => {
    const [number, mcq] = station.checks;
    expect(number.kind === 'number' && number.answer).toBe(finalVolume(0.75));
    expect(finalVolume(0.75)).toBe(180);
    expect(mol(molesOfMarble(0.75))).toBe('0.0075');
    expect(number.feedback).toContain('0.75 ÷ 100 = 0.0075 mol');
    expect(number.feedback).toContain('0.0075 × 24 = 0.18 dm³ = 180 cm³');
    expect(markCheck(number, '180')).toBe(true);
    expect(markCheck(number, '18')).toBe(false);
    expect(mcq.kind === 'mcq' && mcq.options[mcq.answer]).toContain('larger surface area');
    expect(markCheck(mcq, 0)).toBe(true);
  });
  it('the explanation uses the syllabus wording and the worked figures', () => {
    const text = station.explain.join(' ');
    expect(text).toContain(EQUATION.symbols);
    expect(text).toContain('0.50 g ÷ 100 g/mol = 0.0050 mol');
    expect(text).toContain('0.0050 × 24 = 0.12 dm³ = 120 cm³');
    for (const phrase of ['limiting reactant', 'in excess', 'activation energy', 'effective', 'surface area', 'more particles in the same volume', 'room temperature and pressure', 'gradient']) expect(text).toContain(phrase);
    expect(text).not.toMatch(/sulph|color\b|center/);
  });
});
