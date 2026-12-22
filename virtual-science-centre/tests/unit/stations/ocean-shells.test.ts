import { describe, expect, it } from 'vitest';
import { EQUATION, SHELLS, station } from '../../../src/stations/data/ocean/ocean-shells';
import { ShellsModel, carbonateLeft, dissolving, lossRate, nature, pHAfter, pHText, percentText, supply } from '../../../src/stations/sims/ocean/ocean-shells.model';
import { StationSchema } from '../../../src/stations/types';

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

describe('shells and carbon dioxide', () => {
  it('keeps to the station schema and the brief', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(10);
    expect(station.explain[0]).toMatch(/weak acid/);
    expect(station.explain[3]).toMatch(/are a model/);
    expect(station.explain[3]).toMatch(/stays alkaline/);
  });
  it('the equation for an acid and calcium carbonate is balanced and carries state symbols', () => {
    const [reactants, products] = EQUATION.symbols.split(' → ');
    expect(atoms(reactants)).toEqual({ Ca: 1, C: 1, O: 3, H: 2, Cl: 2 });
    expect(atoms(products)).toEqual(atoms(reactants));
    expect(EQUATION.symbols).toBe('CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)');
    expect(EQUATION.words).toBe('acid + carbonate → salt + water + carbon dioxide');
    expect(station.explain[1]).toContain(EQUATION.symbols);
    expect(station.explain[1]).toContain(EQUATION.words);
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe(EQUATION.words);
  });
  it('the seawater starts at about pH 8.1, and each stroke lowers the pH by less than the one before', () => {
    expect(pHAfter(0)).toBe(8.1);
    expect(pHAfter(1)).toBeCloseTo(7.8, 2);
    expect(pHAfter(3)).toBeCloseTo(7.5, 2);
    expect(pHAfter(9)).toBeCloseTo(7.1, 10);
    expect(pHAfter(1) - pHAfter(2)).toBeLessThan(pHAfter(0) - pHAfter(1));
    // ten times the dissolved carbon dioxide: one pH unit lower
    expect(pHAfter(0) - pHAfter(9)).toBeCloseTo(1, 10);
    for (let n = 0; n < SHELLS.maxDoses; n++) expect(pHAfter(n + 1)).toBeLessThan(pHAfter(n));
  });
  it('the tank turns acidic at the twelfth stroke and ends at pH 6.49: much further than the sea', () => {
    expect(pHAfter(11)).toBeGreaterThan(7);
    // the label follows the reading as shown: 7.02 is alkaline, 6.99 is acidic, and only 7.00 is neutral
    expect(nature(pHAfter(11))).toBe('alkaline');
    expect(pHAfter(12)).toBeLessThan(7);
    expect(nature(pHAfter(12))).toBe('acidic');
    expect(nature(7)).toBe('neutral');
    expect(nature(7.004)).toBe('neutral');
    expect(nature(6.994)).toBe('acidic');
    expect(pHAfter(SHELLS.maxDoses)).toBeCloseTo(6.49, 2);
    expect(nature(pHAfter(SHELLS.maxDoses))).toBe('acidic');
    expect(nature(SHELLS.seaPH)).toBe('alkaline');
    expect(nature(7.5)).toBe('alkaline');
  });
  it('the acid uses up carbonate: half is left after one stroke and a quarter after three', () => {
    expect(carbonateLeft(0)).toBe(1);
    expect(carbonateLeft(1)).toBe(0.5);
    expect(carbonateLeft(3)).toBe(0.25);
    expect(supply(0)).toBe(3.5);
  });
  it('the shell starts to dissolve at the third stroke, at pH 7.50, and faster the lower the pH', () => {
    expect(dissolving(0)).toBe(false);
    expect(dissolving(2)).toBe(false);
    expect(supply(2)).toBeCloseTo(1.167, 3);
    expect(dissolving(3)).toBe(true);
    expect(supply(3)).toBe(0.875);
    expect(lossRate(2)).toBe(0);
    expect(lossRate(3)).toBeCloseTo(0.3125, 10);
    expect(lossRate(12)).toBeCloseTo(2.5 * (1 - 3.5 / 13), 10);
    expect(lossRate(12)).toBeCloseTo(1.83, 2);
    for (let n = 3; n < SHELLS.maxDoses; n++) expect(lossRate(n + 1)).toBeGreaterThan(lossRate(n));
    expect(lossRate(SHELLS.maxDoses)).toBeLessThan(SHELLS.dissolve);
  });
  it('by hand: a full push from the top sends one dose, and the handle must come back up for the next', () => {
    const m = new ShellsModel();
    m.move(0.5);
    expect(m.doses).toBe(0);
    m.move(0.95);
    expect(m.doses).toBe(1);
    expect(m.pH).toBeCloseTo(7.8, 2);
    expect(m.step).toBe(1);
    expect(m.message).toMatch(/^pH 7\.80: the gas formed a weak acid/);
    // wobbling at the bottom sends no more
    m.move(0.7);
    m.move(1);
    expect(m.doses).toBe(1);
    m.move(0.1);
    m.move(1);
    expect(m.doses).toBe(2);
    // the message keeps up with the meter
    expect(m.message).toMatch(/^pH 7\.62: the gas formed a weak acid/);
    // two strokes: the shell is whole however long it waits
    for (let i = 0; i < 400; i++) m.update(0.05);
    expect(m.left).toBe(100);
    expect(m.onset).toBeNull();
    m.move(0);
    m.move(1);
    expect(m.onset).toBeCloseTo(7.5, 2);
    // 0.3125% a second: the loss is noticed after 1.6 s
    for (let i = 0; i < 30; i++) m.update(0.05);
    expect(m.step).toBe(1);
    for (let i = 0; i < 4; i++) m.update(0.05);
    expect(m.step).toBe(2);
    expect(m.message).toMatch(/began to dissolve at pH 7\.50/);
    // and 80% is reached after 64 s in all
    for (let i = 0; i < 61 * 20; i++) m.update(0.05);
    expect(m.solved).toBe(false);
    for (let i = 0; i < 2 * 20; i++) m.update(0.05);
    expect(m.solved).toBe(true);
    expect(m.left).toBe(SHELLS.goal);
    expect(m.message).toBe('A fifth of the shell has dissolved. It began at pH 7.50; the open sea is at about pH 8.1.');
  });
  it('by the buttons alone, whatever the length of a frame', () => {
    for (const dt of [0.05, 1 / 15, 1 / 60, 0.4]) {
      const m = new ShellsModel();
      const play = (seconds: number) => {
        for (let i = 0; i < seconds / dt; i++) m.update(dt);
      };
      m.pump(1);
      play(1);
      expect(m.doses).toBe(1);
      expect(m.running).toBe(false);
      expect(m.plunger).toBe(0);
      m.pump(5);
      play(5);
      expect(m.doses).toBe(6);
      expect(m.pH).toBeCloseTo(8.1 - Math.log10(7), 10);
      m.pump(5);
      play(5);
      expect(m.doses).toBe(11);
      play(12);
      expect(m.solved).toBe(true);
      expect(m.onset).toBeCloseTo(7.5, 2);
    }
  });
  it('the cylinder holds forty strokes', () => {
    const m = new ShellsModel();
    for (let i = 0; i < 50; i++) {
      m.move(0);
      m.move(1);
    }
    expect(m.doses).toBe(SHELLS.maxDoses);
    expect(m.empty).toBe(true);
    m.pump(5);
    expect(m.running).toBe(false);
  });
  it('keeps every message short enough for its tile, and writes figures the way the screen shows them', () => {
    const m = new ShellsModel();
    const seen = new Set<string>();
    for (let i = 0; i < 45; i++) {
      m.move(0);
      m.move(1);
      for (let k = 0; k < 20; k++) m.update(0.05);
      seen.add(m.message);
    }
    expect(m.solved).toBe(true);
    expect(seen.size).toBeGreaterThanOrEqual(3);
    for (const text of seen) expect(text.length).toBeLessThanOrEqual(112);
    expect(pHText(8.1)).toBe('8.10');
    expect(pHText(7.498)).toBe('7.50');
    expect(percentText(100)).toBe('100%');
    expect(percentText(99.46)).toBe('99.5%');
    expect(percentText(80)).toBe('80%');
  });
});
