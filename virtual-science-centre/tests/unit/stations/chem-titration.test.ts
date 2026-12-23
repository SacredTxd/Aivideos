import { describe, expect, it } from 'vitest';
import { EQUATION, INDICATOR, TITRATION, station } from '../../../src/stations/data/chem/chem-titration';
import { END_POINT, TitrationModel, acidConcentration, cm3, colourOf, flowOf, moles, pinkness, reading, round2, sig, working } from '../../../src/stations/sims/chem/chem-titration.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const SUBSCRIPTS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** Count the atoms on one side of an equation written like "HCl(aq) + NaOH(aq)". */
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

/** Run the model for some seconds in small steps. */
function run(m: TitrationModel, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
}

/** Run alkali in by the stream, then drop by drop with a swirl after each, until the flask is no longer colourless. */
function titrate(m: TitrationModel, streamSeconds: number): void {
  m.setTap(1);
  run(m, streamSeconds);
  m.setTap(0);
  m.swirlFor(1.5);
  run(m, 3);
  for (let i = 0; i < 400 && m.colour === 'colourless'; i++) {
    m.oneDrop();
    m.swirlFor(1.2);
    run(m, 2.5);
  }
}

describe('titration', () => {
  it('keeps to the station schema and the brief', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(1);
    expect(station.hall).toBe('chem');
    expect(station.title).toBe('How much acid is in the bottle?');
    expect(station.syllabus.map((s) => s.topic)).toEqual([4, 5, 1]);
    expect(station.explain[0]).toMatch(/exactly reacts with a known volume/);
    expect(station.explain[1]).toMatch(/end-point/);
    expect(station.explain[2]).toMatch(/bottom of the meniscus/);
    expect(station.explain[2]).toMatch(/within 0\.10 cm³/);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center/i);
  });

  it('the equation is balanced, one mole to one mole, with state symbols', () => {
    const [reactants, products] = EQUATION.symbols.split(' → ');
    expect(atoms(reactants)).toEqual({ H: 2, Cl: 1, Na: 1, O: 1 });
    expect(atoms(products)).toEqual(atoms(reactants));
    expect(EQUATION.symbols).toBe('HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)');
    expect(station.explain[0]).toContain(EQUATION.symbols);
  });

  it('works the numbers of the brief: a titre of 20.00 cm³ gives 0.0800 mol/dm³', () => {
    const n = moles(TITRATION.alkaliConc, 20.0);
    expect(n).toBeCloseTo(0.002, 12);
    expect(sig(n, 3)).toBe('0.00200');
    const c = n / (TITRATION.acidVolume / 1000);
    expect(c).toBeCloseTo(0.08, 12);
    expect(sig(c, 3)).toBe('0.0800');
    expect(acidConcentration(20)).toBeCloseTo(TITRATION.acidConc, 12);
    expect(station.explain[3]).toContain('0.100 × 20.00 ÷ 1000 = 0.00200 mol');
    expect(station.explain[3]).toContain('0.00200 ÷ 0.0250 = 0.0800 mol/dm³');
    expect(sig(TITRATION.acidVolume / 1000, 3)).toBe('0.0250');
    // the end-point follows from what is in the flask and the burette
    expect(moles(TITRATION.acidConc, TITRATION.acidVolume)).toBeCloseTo(0.002, 12);
    expect(END_POINT).toBe(20);
  });

  it('the number check agrees with n = cV', () => {
    const check = station.checks[0];
    if (check.kind !== 'number') throw new Error('the first check should be a number');
    const n = moles(0.1, 30.0);
    expect(sig(n, 3)).toBe('0.00300');
    const c = n / 0.025;
    expect(sig(c, 3)).toBe('0.120');
    expect(check.answer).toBeCloseTo(c, 12);
    expect(check.unit).toBe('mol/dm³');
    expect(check.feedback).toContain('0.100 × 30.0 ÷ 1000 = 0.00300 mol');
    expect(check.feedback).toContain('0.00300 ÷ 0.0250 = 0.120 mol/dm³');
    expect(markCheck(check, '0.12')).toBe(true);
    expect(markCheck(check, '0,120')).toBe(true);
    expect(markCheck(check, '0.08')).toBe(false);
    expect(markCheck(check, '0.125')).toBe(false);
  });

  it('the multiple-choice check leaves the rough titre out and averages the concordant ones', () => {
    const check = station.checks[1];
    if (check.kind !== 'mcq') throw new Error('the second check should be multiple choice');
    expect(check.options[check.answer]).toBe('20.00 cm³ and 20.05 cm³ only');
    expect(Math.abs(20.05 - 20.0)).toBeLessThanOrEqual(TITRATION.concordant + 1e-9);
    expect(Math.abs(20.6 - 20.05)).toBeGreaterThan(TITRATION.concordant);
  });

  it('phenolphthalein is colourless in the acid, pale pink at the end-point and pink beyond it', () => {
    expect(INDICATOR).toEqual({ name: 'phenolphthalein', inAcid: 'colourless', atEndPoint: 'pale pink', inAlkali: 'pink' });
    expect(colourOf(0)).toBe('colourless');
    expect(colourOf(19.95)).toBe('colourless');
    expect(colourOf(20)).toBe('pale pink');
    expect(colourOf(20.05)).toBe('pale pink');
    expect(colourOf(20.1)).toBe('pink');
    expect(colourOf(21)).toBe('pink');
    expect(pinkness(19.95)).toBe(0);
    expect(pinkness(20)).toBeCloseTo(0.3, 9);
    expect(pinkness(20.5)).toBeGreaterThan(pinkness(20.05));
    expect(pinkness(25)).toBe(1);
    expect(station.explain[1]).toMatch(/colourless in the acid and pink in alkali/);
  });

  it('reads the burette to the nearest 0.05 cm³ and rounds a mean to 2 decimal places', () => {
    expect(reading(20.013)).toBe(20);
    expect(reading(20.03)).toBe(20.05);
    expect(reading(20.074)).toBe(20.05);
    expect(reading(20.61)).toBe(20.6);
    expect(round2((20 + 20.05) / 2)).toBe(20.03);
    expect(cm3(20)).toBe('20.00');
    expect(cm3(20.6)).toBe('20.60');
  });

  it('the tap gives nothing when shut, drops when just open and a stream when turned further', () => {
    expect(flowOf(0)).toEqual({ stream: 0, every: 0 });
    const drip = flowOf(0.25);
    expect(drip.stream).toBe(0);
    expect(drip.every).toBeGreaterThan(0.3);
    expect(flowOf(0.1).every).toBeGreaterThan(drip.every);
    expect(flowOf(0.5).stream).toBeGreaterThan(0.25);
    expect(flowOf(1).stream).toBeCloseTo(TITRATION.fullStream, 12);
    expect(flowOf(1).every).toBe(0);
  });

  it('shows the working line by line, with the numbers of the titres that were found', () => {
    expect(working(20, 20)).toEqual([
      'Mean titre = (20.00 + 20.00) ÷ 2 = 20.00 cm³',
      'n(NaOH) = 0.100 × 20.00 ÷ 1000 = 0.002000 mol',
      'HCl and NaOH react 1 : 1, so n(HCl) = 0.002000 mol',
      'c(HCl) = 0.002000 ÷ 0.0250 = 0.0800 mol/dm³',
    ]);
    const mixed = working(20, 20.05);
    expect(mixed[0]).toBe('Mean titre = (20.00 + 20.05) ÷ 2 = 20.03 cm³');
    expect(moles(0.1, 20.03)).toBeCloseTo(0.002003, 12);
    expect(mixed[1]).toBe('n(NaOH) = 0.100 × 20.03 ÷ 1000 = 0.002003 mol');
    expect(0.002003 / 0.025).toBeCloseTo(0.08012, 9);
    expect(mixed[3]).toBe('c(HCl) = 0.002003 ÷ 0.0250 = 0.0801 mol/dm³');
    expect(working(20.05, 20.05)[3]).toBe('c(HCl) = 0.002005 ÷ 0.0250 = 0.0802 mol/dm³');
  });

  it('a rough titration that overshoots, then two careful ones, gives concordant titres and the concentration', () => {
    const m = new TitrationModel();
    // nothing to read yet
    expect(m.record()).toBe(false);
    // rough: the stream is left running past the end-point
    m.setTap(1);
    run(m, 17.5);
    expect(m.added).toBeGreaterThan(20.5);
    expect(m.record()).toBe(false);
    expect(m.message).toMatch(/Shut the tap/);
    m.setTap(0);
    m.swirlFor(1.5);
    run(m, 3);
    expect(m.colour).toBe('pink');
    // the card starts above the meniscus: the reading does not count until it is lined up
    expect(m.record()).toBe(false);
    expect(m.message).toMatch(/card/);
    m.moveCard(m.added - 0.1);
    expect(m.record()).toBe(false);
    expect(m.message).toMatch(/rim of the meniscus/);
    m.alignCard();
    expect(m.record()).toBe(true);
    expect(m.runs[0].verdict).toBe('rough');
    expect(m.runs[0].titre).toBeCloseTo(21, 1);
    expect(m.pair).toBeNull();
    // while a reading is in the table the tap does nothing
    m.setTap(1);
    expect(m.tap).toBe(0);

    for (let i = 0; i < 2; i++) {
      m.next();
      expect(m.added).toBe(0);
      expect(m.colour).toBe('colourless');
      titrate(m, 15.5);
      expect(m.colour).toBe('pale pink');
      // an unswirled flask cannot be read
      m.alignCard();
      expect(m.record()).toBe(true);
      expect(m.runs[i + 1].verdict).toBe('accurate');
      expect([20, 20.05]).toContain(m.runs[i + 1].titre);
    }
    expect(m.pair).not.toBeNull();
    expect(m.solved).toBe(false);
    // no more titrations once two agree
    m.next();
    expect(m.recorded).toBe(true);
    for (let i = 0; i < 4; i++) m.showStep();
    expect(m.lines).toHaveLength(4);
    expect(m.solved).toBe(true);
    expect(m.result!).toBeGreaterThanOrEqual(0.08 - 1e-9);
    expect(m.result!).toBeLessThanOrEqual(0.0802 + 1e-9);
    expect(sig(m.result!, 2)).toBe('0.080');
  });

  it('will not record a flask that is still colourless, or one that has not been swirled', () => {
    const m = new TitrationModel();
    m.setTap(1);
    run(m, 5);
    m.setTap(0);
    m.swirlFor(1.5);
    run(m, 3);
    m.alignCard();
    expect(m.colour).toBe('colourless');
    expect(m.record()).toBe(false);
    expect(m.message).toMatch(/still colourless/);
    m.oneDrop();
    run(m, 0.05);
    m.alignCard();
    expect(m.record()).toBe(false);
    expect(m.message).toMatch(/Swirl the flask first/);
  });

  it('a later titration that goes past pale pink is marked as overshot and is not used', () => {
    const m = new TitrationModel();
    titrate(m, 15.5);
    m.alignCard();
    expect(m.record()).toBe(true);
    expect(m.runs[0].verdict).toBe('accurate');
    m.next();
    m.setTap(1);
    run(m, 18);
    m.setTap(0);
    m.swirlFor(1.5);
    run(m, 3);
    m.alignCard();
    expect(m.record()).toBe(true);
    expect(m.runs[1].verdict).toBe('overshot');
    expect(m.pair).toBeNull();
  });

  it('the burette cannot give more than it holds', () => {
    const m = new TitrationModel();
    m.setTap(1);
    run(m, 60);
    expect(m.added).toBe(TITRATION.burette);
    expect(m.tap).toBe(0);
  });
});
