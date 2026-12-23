import { describe, expect, it } from 'vitest';
import { INDICATOR, METALS, PREDICTIONS, RUBIDIUM, SHELL_MAX, WORD_EQUATION, station } from '../../../src/stations/data/chem/chem-periodic-floor';
import { GroupModel, structureOf, valence, written } from '../../../src/stations/sims/chem/chem-periodic-floor.model';
import { StationSchema } from '../../../src/stations/types';

const SUBSCRIPTS: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

/** Count the atoms on one side of an equation written like "2Na(s) + 2H₂O(l)". */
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

/** Run the three tests in water. */
function testAll(m: GroupModel): void {
  METALS.forEach((metal, i) => {
    expect(m.drop(i)).toBe(true);
    for (let t = 0; t < metal.seconds + 0.5; t += 0.05) m.update(0.05);
    expect(m.tested[i]).toBe(true);
  });
}

describe('the alkali metals, beside Group 1 of the floor table', () => {
  it('keeps to the station schema and the brief', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.number).toBe(7);
    expect(station.hall).toBe('chem');
    expect(station.title).toBe('Why do elements in the same group behave alike?');
    expect(station.syllabus.map((s) => s.topic)).toEqual([8]);
    expect(station.explain[0]).toMatch(/same number of valence \(outer shell\) electrons, so they have similar chemical properties/);
    expect(station.explain[1]).toMatch(/soft metals with low densities and low melting points/);
    expect(station.explain[2]).toMatch(/alkaline solution of the metal hydroxide and hydrogen/);
    expect(station.explain[3]).toMatch(/more reactive down the group/);
    expect(JSON.stringify(station)).not.toMatch(/sulph|color[^a-z]|center/i);
  });

  it('every equation is balanced, with state symbols, and makes the hydroxide and hydrogen', () => {
    for (const metal of METALS) {
      const [reactants, products] = metal.equation.split(' → ');
      expect(atoms(products)).toEqual(atoms(reactants));
      expect(atoms(reactants)).toEqual({ [metal.symbol]: 2, H: 4, O: 2 });
      expect(metal.equation).toBe(`2${metal.symbol}(s) + 2H₂O(l) → 2${metal.symbol}OH(aq) + H₂(g)`);
    }
    expect(station.explain[2]).toContain('2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)');
    expect(WORD_EQUATION).toBe('alkali metal + water → metal hydroxide + hydrogen');
  });

  it('the electronic structures are 2.1, 2.8.1 and 2.8.8.1: one valence electron each', () => {
    expect(SHELL_MAX).toEqual([2, 8, 8, 2]);
    expect(METALS.map((m) => m.protons)).toEqual([3, 11, 19]);
    for (const metal of METALS) {
      expect(structureOf(metal.protons)).toEqual([...metal.structure]);
      expect(metal.structure.reduce((a: number, b: number) => a + b, 0)).toBe(metal.protons);
      expect(valence(metal.structure)).toBe(1);
    }
    expect(METALS.map((m) => written(m.structure))).toEqual(['2.1', '2.8.1', '2.8.8.1']);
    expect(station.explain[1]).toContain('Lithium (2.1), sodium (2.8.1) and potassium (2.8.8.1)');
    // other elements of the first 20, by the same rule
    expect(structureOf(1)).toEqual([1]);
    expect(structureOf(10)).toEqual([2, 8]);
    expect(structureOf(12)).toEqual([2, 8, 2]);
    expect(structureOf(17)).toEqual([2, 8, 7]);
    expect(structureOf(20)).toEqual([2, 8, 8, 2]);
  });

  it('lithium is slowest and potassium fastest, and the observations are the ones in the brief', () => {
    expect(METALS[0].seconds).toBeGreaterThan(METALS[1].seconds);
    expect(METALS[1].seconds).toBeGreaterThan(METALS[2].seconds);
    expect(METALS[0].seen).toMatch(/fizzes steadily/);
    expect(METALS[1].seen).toMatch(/melts into a silvery ball that darts about/);
    expect(METALS[2].seen).toMatch(/the hydrogen given off catches fire at once and burns with a lilac flame/);
    expect(INDICATOR).toEqual({ name: 'Universal Indicator', neutral: 'green', alkaline: 'violet' });
    expect(station.explain[2]).toMatch(/Universal Indicator from green to violet/);
    expect(RUBIDIUM).toEqual({ symbol: 'Rb', name: 'rubidium', protons: 37 });
  });

  it('the checks have the right answers', () => {
    const [why, caesium] = station.checks;
    if (why.kind !== 'mcq' || caesium.kind !== 'mcq') throw new Error('both checks should be multiple choice');
    expect(why.options[why.answer]).toBe('Both have one valence electron');
    expect(why.feedback).toMatch(/same number of valence \(outer shell\) electrons/);
    expect(caesium.options[caesium.answer]).toBe('It reacts violently, giving an alkaline solution and hydrogen');
    expect(caesium.feedback).toMatch(/more reactive down the group/);
    expect(PREDICTIONS.options[PREDICTIONS.answer]).toBe('1 valence electron. Reacts more violently than potassium.');
  });

  it('one metal reacts at a time, each in its own time, and the indicator turns as it does', () => {
    const m = new GroupModel();
    expect(m.phase).toBe('test');
    expect(m.drop(1)).toBe(true);
    expect(m.drop(0)).toBe(false);
    for (let t = 0; t < 3.5; t += 0.05) m.update(0.05);
    expect(m.progress[1]).toBeCloseTo(0.5, 1);
    expect(m.tested[1]).toBe(false);
    for (let t = 0; t < 4; t += 0.05) m.update(0.05);
    expect(m.tested[1]).toBe(true);
    expect(m.progress[1]).toBe(1);
    expect(m.message).toMatch(/Sodium melts into a silvery ball/);
    expect(m.message).toMatch(/indicator turned violet: the solution is alkaline/);
    // a metal is tested once
    expect(m.drop(1)).toBe(false);
    expect(m.place(2)).toBe(false);
    expect(m.phase).toBe('test');
  });

  it('electrons fill the shells from the inside outwards, and wrong placings are refused with a reason', () => {
    const m = new GroupModel();
    testAll(m);
    expect(m.phase).toBe('shells');
    expect(m.atom).toBe(0);
    // lithium: 8 will not go in the first shell
    expect(m.place(8)).toBe(false);
    expect(m.message).toBe('The first shell holds at most 2 electrons.');
    expect(m.place(2)).toBe(true);
    expect(m.place(2)).toBe(false);
    expect(m.message).toBe('Lithium has 3 electrons, one for each proton, so only 1 is left to place.');
    expect(m.place(1)).toBe(true);
    expect(m.built[0]).toEqual([2, 1]);
    expect(m.message).toBe('Lithium is 2.1: 1 valence electron.');
    // sodium, the slow way: one at a time into the first shell
    expect(m.atom).toBe(1);
    expect(m.place(1)).toBe(true);
    expect(m.place(2)).toBe(false);
    expect(m.message).toBe('The first shell holds at most 2 electrons, and it has 1 already.');
    expect(m.place(1)).toBe(true);
    expect(m.place(8)).toBe(true);
    expect(m.message).toBe('Sodium: 2.8 so far, 1 more to place.');
    expect(m.place(8)).toBe(false);
    expect(m.place(1)).toBe(true);
    expect(m.built[1]).toEqual([2, 8, 1]);
    // potassium
    expect(m.atom).toBe(2);
    for (const n of [2, 8, 8]) expect(m.place(n)).toBe(true);
    expect(m.place(2)).toBe(false);
    expect(m.message).toBe('Potassium has 19 electrons, one for each proton, so only 1 is left to place.');
    // the pile of 8 is refused for the same reason: nothing is said about how many the fourth shell can hold
    expect(m.place(8)).toBe(false);
    expect(m.message).toBe('Potassium has 19 electrons, one for each proton, so only 1 is left to place.');
    expect(m.place(1)).toBe(true);
    expect(m.built[2]).toEqual([2, 8, 8, 1]);
    expect(m.message).toMatch(/^Potassium is 2\.8\.8\.1: 1 valence electron\. All three have one valence electron/);
    expect(m.atom).toBe(-1);
    expect(m.phase).toBe('predict');
    expect(m.refused).toBe(6);
  });

  it('the prediction for rubidium is one valence electron and a more violent reaction than potassium', () => {
    const m = new GroupModel();
    expect(m.predict(0)).toBe(false);
    testAll(m);
    for (const n of [2, 1, 2, 8, 1, 2, 8, 8, 1]) expect(m.place(n)).toBe(true);
    expect(m.phase).toBe('predict');
    expect(m.predict(1)).toBe(false);
    expect(m.message).toMatch(/more violent from lithium to sodium to potassium/);
    expect(m.predict(2)).toBe(false);
    expect(m.message).toMatch(/same number of valence electrons as they do: one/);
    expect(m.solved).toBe(false);
    expect(m.predict(0)).toBe(true);
    expect(m.solved).toBe(true);
    expect(m.phase).toBe('done');
  });
});
