import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/chem/chem-voltage';
import { CELLS, DOORS, LockModel, oxidised, reduced, signed, voltage, volts } from '../../../src/stations/sims/chem/chem-voltage.model';

describe('the cells', () => {
  it('the potentials rise from magnesium to silver, as in the reactivity series', () => {
    expect(CELLS.map((c) => c.id)).toEqual(['Mg', 'Zn', 'Fe', 'Pb', 'Cu', 'Ag']);
    for (let i = 1; i < CELLS.length; i++) expect(CELLS[i].e).toBeGreaterThan(CELLS[i - 1].e);
  });
  it('voltages and equations', () => {
    expect(voltage('Zn', 'Cu')).toBe(1.1);
    expect(voltage('Cu', 'Zn')).toBe(-1.1);
    expect([volts(-1.1), volts(0.46), signed(0.34), signed(-0.76)]).toEqual(['−1.10 V', '0.46 V', '+0.34', '−0.76']);
    expect([oxidised('Ag'), reduced('Cu')]).toEqual(['Ag → Ag⁺ + e⁻', 'Cu²⁺ + 2e⁻ → Cu']);
  });
  it('each clue fits one cell only', () => {
    const all = CELLS.flatMap((a) => CELLS.filter((b) => b !== a).map((b) => ({ a: a.id, b: b.id, v: voltage(a.id, b.id) })));
    expect(all.filter((c) => c.v === 1.1)).toEqual([{ a: 'Zn', b: 'Cu', v: 1.1 }]);
    expect(all.filter((c) => c.v === 1.24)).toEqual([{ a: 'Fe', b: 'Ag', v: 1.24 }]);
    expect(Math.max(...all.map((c) => c.v))).toBe(voltage(DOORS[2].black, DOORS[2].red));
    expect(all.filter((c) => c.a === 'Cu' && c.v > 0).map((c) => c.b)).toEqual(['Ag']);
    // no other pair comes so near to a bolt's voltage that the two could be mixed up
    for (const d of DOORS.slice(0, 2)) for (const c of all) if (c.a !== d.black || c.b !== d.red) expect(Math.abs(c.v - voltage(d.black, d.red))).toBeGreaterThan(0.05);
  });
});

describe('the lock', () => {
  it('opens bolt by bolt, and tells a reversed cell from a wrong one', () => {
    const m = new LockModel();
    m.tap('Cu');
    m.tap('Zn');
    expect(m.close()).toBe('reversed');
    expect(m.close()).toBeNull();
    m.swap();
    expect(m.close()).toBe('open');
    m.tap('Cu');
    m.tap('Pb');
    expect(m.close()).toBe('wrong');
    for (const d of DOORS.slice(1)) {
      m.black = m.red = m.last = null;
      m.tap(d.black);
      m.tap(d.red);
      expect(m.close()).toBe('open');
    }
    expect([m.solved, m.tries]).toEqual([true, 6]);
  });
  it('a lead that is moved on skips the beaker of the other lead', () => {
    const m = new LockModel();
    m.next('black');
    m.next('red');
    expect([m.black, m.red]).toEqual(['Mg', 'Zn']);
    m.next('black');
    expect(m.black).toBe('Fe');
  });
});

describe('the explanation', () => {
  it('its numbers are right', () => {
    expect(voltage('Fe', 'Ag')).toBe(1.24);
    expect(voltage('Cu', 'Ag')).toBe(0.46);
    expect((-2 * 96500 * 1.1) / 1000).toBeCloseTo(-212, 0);
    const c = station.checks[0];
    expect(c.kind === 'number' && c.answer).toBe(voltage('Zn', 'Ag'));
  });
});
