import { describe, expect, it } from 'vitest';
import { CELL as C, HALF_EQUATIONS, station } from '../../../src/stations/data/chem/chem-electrolysis';
import { CellModel, chlorineCollected, chlorineFrom, hydrogenFrom, oxygenFrom, testGas, type Result, type Solution } from '../../../src/stations/sims/chem/chem-electrolysis.model';
import { StationSchema, markCheck } from '../../../src/stations/types';

const run = (m: CellModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.update(0.05);
};
/** A full cell with the cathode on the left. */
const ready = (s: Solution): CellModel => {
  const m = new CellModel();
  expect(m.fill(s)).toBeNull();
  m.connect('black', 'left');
  m.connect('red', 'right');
  return m;
};
const ok = (r: Result | string): Result => {
  if (typeof r === 'string') throw new Error(r);
  return r;
};
/** The charge balance of a half-equation: the charges on its two sides, counting electrons. */
const charge = (side: string): number => {
  let q = 0;
  for (const term of side.split(' + ')) {
    const n = Number(/^\d+/.exec(term)?.[0] ?? 1);
    if (/e⁻/.test(term)) q -= n;
    else if (/⁺/.test(term)) q += n;
    else if (/⁻/.test(term)) q -= n;
  }
  return q;
};

describe('electrolysis of salt water', () => {
  it('keeps to the station schema, the brief and the house style', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.title).toBe('What happens to salt water when a current flows through it?');
    expect(station.syllabus.map((s) => [s.code, s.topic])).toEqual([['K324', 7], ['K324', 6]]);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center|[;—]/i);
    for (const e of Object.values(HALF_EQUATIONS)) expect(JSON.stringify(station)).toContain(e);
  });

  it('balances the charge in all three half-equations', () => {
    for (const e of Object.values(HALF_EQUATIONS)) {
      const [left, right] = e.split(' → ');
      expect(charge(left), e).toBe(charge(right));
    }
    // two electrons for each molecule of hydrogen or chlorine, four for each molecule of oxygen
    expect(HALF_EQUATIONS.hydrogen).toContain('2e⁻');
    expect(HALF_EQUATIONS.chlorine).toContain('2e⁻');
    expect(HALF_EQUATIONS.oxygen).toContain('4e⁻');
  });

  it('works the volumes of a 10-minute run from the charge', () => {
    // Q = It = 0.50 A x 600 s = 300 C, or 0.00311 mol of electrons
    const q = C.current * C.timer;
    expect(q).toBe(300);
    expect(q / C.faraday).toBeCloseTo(0.00311, 5);
    expect(hydrogenFrom(q)).toBeCloseTo(37.3, 1);
    expect(oxygenFrom(q)).toBeCloseTo(18.65, 1);
    expect(hydrogenFrom(q) / oxygenFrom(q)).toBeCloseTo(2, 12);
    expect(chlorineFrom(q)).toBeCloseTo(hydrogenFrom(q), 12);
    expect(chlorineCollected(q)).toBeCloseTo(34.3, 1);
    expect(hydrogenFrom(q)).toBeLessThan(C.tube);
  });

  it('works the number check: half as much oxygen as hydrogen', () => {
    const c = station.checks[0];
    if (c.kind !== 'number') throw new Error('the first check should be a number');
    expect(36 / 2).toBe(c.answer);
    expect(markCheck(c, '18')).toBe(true);
    expect(markCheck(c, '36')).toBe(false);
    expect(markCheck(c, '72')).toBe(false);
  });

  it('calls the electrode on the negative terminal the cathode, whichever side it is', () => {
    const m = new CellModel();
    m.connect('black', 'right');
    expect(m.cathode).toBeNull();
    m.connect('red', 'left');
    expect(m.cathode).toBe('right');
    // a lead clipped where the other one is changes places with it
    m.connect('red', 'right');
    expect(m.cathode).toBe('left');
    expect(m.leads).toEqual({ red: 'right', black: 'left' });
  });

  it('gives hydrogen at the cathode both times, and oxygen or chlorine at the anode', () => {
    for (const [s, gas] of [['dilute', 'oxygen'], ['concentrated', 'chlorine']] as const) {
      const m = ready(s);
      expect(m.switchOn()).toBeNull();
      run(m, 11);
      expect(m.on).toBe(false);
      expect(m.seconds).toBe(C.timer);
      expect(m.gasAt('left')).toBe('hydrogen');
      expect(m.gasAt('right')).toBe(gas);
      expect(Math.round(m.volume('left'))).toBe(37);
      expect(Math.round(m.volume('right'))).toBe(s === 'dilute' ? 19 : 34);
    }
  });

  it('names each gas by its own test only', () => {
    const names = (['hydrogen', 'oxygen', 'chlorine'] as const).map((g) => (['lit', 'glow', 'blue', 'red'] as const).filter((t) => testGas(g, t).names));
    expect(names).toEqual([['lit'], ['glow'], ['blue']]);
    expect(testGas('oxygen', 'lit').seen).toBe('brighter');
    expect(testGas('hydrogen', 'glow').seen).toBe('none');
    expect(testGas('chlorine', 'blue').text).toMatch(/turns red and is then bleached/);
  });

  it('will not run without a complete circuit, or test without gas', () => {
    const m = new CellModel();
    expect(m.switchOn()).toMatch(/empty/);
    m.fill('dilute');
    expect(m.switchOn()).toMatch(/not complete/);
    m.connect('black', 'left');
    m.connect('red', 'right');
    expect(m.test('lit', 'left')).toMatch(/no gas/);
    m.switchOn();
    run(m, 2);
    expect(m.test('lit', 'left')).toMatch(/Switch off/);
    expect(m.connect('red', 'left')).toMatch(/Switch off/);
    m.switchOff();
    expect(hydrogenFrom(m.charge)).toBeCloseTo(7.46, 1);
    expect(m.test('lit', 'left')).toMatch(/not enough gas/);
    expect(m.fill('concentrated')).toMatch(/Test both gases/);
  });

  it('is solved after both solutions, with the alkaline solution found', () => {
    const m = ready('dilute');
    m.switchOn();
    run(m, 11);
    expect(ok(m.test('lit', 'left')).seen).toBe('pop');
    expect(ok(m.test('glow', 'right')).seen).toBe('relight');
    expect(m.step).toBe('refill');
    expect(m.fill('concentrated')).toBeNull();
    m.switchOn();
    run(m, 11);
    ok(m.test('lit', 'left'));
    expect(ok(m.test('blue', 'right')).seen).toBe('bleach');
    expect(m.step).toBe('alkali');
    expect(m.solved).toBe(false);
    // the red paper shows nothing new at the anode, but turns blue at the cathode, where OH⁻ ions are left
    expect(ok(m.test('red', 'right')).seen).toBe('bleach');
    expect(ok(m.test('red', 'left')).seen).toBe('blue');
    expect(m.solved).toBe(true);
  });
});
