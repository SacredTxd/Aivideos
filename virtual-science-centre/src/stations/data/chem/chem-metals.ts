// Metals in acid, on an island bench of the laboratory (Chemistry works, station 15). The student drops equal strips
// of four metals into dilute hydrochloric acid, collects and tests the gas, puts the metals in order of reactivity,
// and then finds out which metal displaces which from the solution of its salt.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export type Metal = 'magnesium' | 'zinc' | 'iron' | 'copper';

export const METALS = {
  /** dilute hydrochloric acid in each tube, in mol/dm³ and cm³ */
  acid: { conc: 1.0, volume: 20 },
  /** hydrogen from each strip, in cm³ per second (model values: they keep the order of reactivity) */
  rate: { magnesium: 2.4, zinc: 0.8, iron: 0.2, copper: 0 } as Record<Metal, number>,
  /** the gas is collected for this many seconds */
  seconds: 10,
  /** the least gas that is worth testing, in cm³ */
  enough: 5,
  /** the collecting tube holds this much, in cm³ */
  tube: 25,
  /** seconds a displacement takes (speeded up: a real one takes many minutes) */
  fade: 4,
  /** for the number check: the relative atomic mass of magnesium, and the volume of a mole of gas at r.t.p. in dm³ */
  magnesiumAr: 24,
  molarVolume: 24,
} as const;

export const station: Station = {
  id: 'chem-metals',
  hall: 'chem',
  number: 15,
  title: 'Which metal reacts fastest with acid?',
  position: ringOf(ANCHORS['chem-metals']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 8, note: 'Patterns in the Periodic Table: the reactivity series, reactions of metals with dilute hydrochloric acid, and displacement' },
    { subject: 'Chemistry', code: 'K324', topic: 6, note: 'Qualitative analysis: the test for hydrogen' },
  ],
  sim: 'chem-metals',
  tryIt: 'Goggles on. Drop the four strips into the acid and compare the bubbles. Collect the gas and test it with a lighted splint. Hang the name cards in order, most reactive first. Then find out which metals react with solutions of other metals\' salts.',
  explain: [
    'A metal above hydrogen in the reactivity series reacts with dilute hydrochloric acid to give a salt and hydrogen: Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g). Hydrogen burns with a "pop" with a lighted splint. The strips have the same size, and the acid has the same volume and concentration, so the test is fair: the faster the bubbles, the more reactive the metal.',
    'The order here is magnesium, zinc, iron, copper. Copper is below hydrogen and does not react with dilute hydrochloric acid. Potassium and sodium are far more reactive than magnesium. They must never be put into acid, because they react explosively.',
    'A more reactive metal displaces a less reactive metal from a solution of its salt. Zinc goes into blue copper(II) sulfate solution: Zn(s) + CuSO₄(aq) → ZnSO₄(aq) + Cu(s). The blue fades as Cu²⁺ ions are used up, and reddish-brown copper forms on the zinc. The ionic equation is Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s).',
    'Iron also displaces copper, but it does not react with zinc sulfate solution, because zinc is more reactive than iron. Copper does not react with it either. A more reactive metal forms its positive ions more readily. (The volumes of gas are model values that keep the right order, and the displacements are speeded up. A real one takes several minutes or more.)',
  ],
  diagram: 'chem-metals.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Metal X displaces iron from iron(II) sulfate solution. It does not react with zinc sulfate solution. Where does X belong in the reactivity series?',
      options: ['Above zinc', 'Between zinc and iron', 'Between iron and copper', 'Below copper'],
      answer: 1,
      feedback: 'X displaces iron, so X is more reactive than iron. X cannot displace zinc, so X is less reactive than zinc. X is between zinc and iron.',
    },
    {
      kind: 'number',
      prompt: 'A student adds 0.12 g of magnesium to excess dilute hydrochloric acid. What volume of hydrogen is given off at r.t.p., in cm³? (Relative atomic mass: Mg = 24. One mole of any gas occupies 24 dm³ at r.t.p.)',
      answer: 120,
      tolerance: 0.5,
      unit: 'cm³',
      feedback: 'Amount of Mg = 0.12 ÷ 24 = 0.0050 mol. In Mg + 2HCl → MgCl₂ + H₂, one mole of Mg gives one mole of H₂, so 0.0050 mol of H₂ is formed. Volume = 0.0050 × 24 = 0.12 dm³ = 120 cm³.',
    },
  ],
};
