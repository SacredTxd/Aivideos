// The voltage lock: cells made of two half-cells. That the more reactive metal gives the electrons is O-Level (K324, topics 7 and
// 8); standard electrode potentials are A-Level (H2 Chemistry 9476, topic 12: Electrochemistry). The potentials are those of
// the data booklet, worked in chem-voltage.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'chem-voltage',
  hall: 'chem',
  number: 19,
  title: 'Which two metals make the voltage you need?',
  position: ringOf(ANCHORS['chem-voltage']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 7, note: 'Redox: oxidation and reduction as loss and gain of electrons. Standard electrode potentials are A-Level' },
    { subject: 'Chemistry', code: 'K324', topic: 8, note: 'Patterns in the Periodic Table: the reactivity series of metals' },
  ],
  sim: 'chem-voltage',
  tryIt: 'Open the four bolts of the safe. Put the black lead on one beaker and the red lead on another, work out the voltage from the scale on the screen, and only then close the switch.',
  explain: [
    'Each beaker is a half-cell: a strip of metal in a solution of its own ions. Two half-cells make a cell, with a wire between the metals and a salt bridge between the solutions. The more reactive metal gives up electrons: it is oxidised, and it is the negative electrode. The electrons go through the wire to the less reactive metal, where the ions of the solution take them. They are reduced, and that electrode is positive.',
    'With zinc and copper: Zn → Zn²⁺ + 2e⁻ at the negative electrode, and Cu²⁺ + 2e⁻ → Cu at the positive one. So the zinc strip gets thinner, and copper settles on the copper strip. The ions of the salt bridge move into both solutions and keep them neutral. Without it the current would stop at once.',
    'The further apart two metals are in the reactivity series, the larger the voltage. Magnesium and silver are at the two ends here, so they gave the largest. Copper is the positive electrode beside zinc or iron. But silver is even less reactive than copper, so beside silver it is copper that gives the electrons.',
  ],
  further: [
    'The scale on the screen shows standard electrode potentials, E°. They are measured against a hydrogen electrode, at 25 °C, with solutions of 1 mol dm⁻³. A more negative E° means that the metal gives up its electrons more readily. The voltage of a cell is E°cell = E°(positive electrode) − E°(negative electrode). For zinc and copper it is +0.34 − (−0.76) = +1.10 V. For iron and silver it is +0.80 − (−0.44) = +1.24 V.',
    'E° does not depend on how many electrons are in the half-equation. Silver takes one electron for each ion and copper two, so 2Ag⁺ + Cu → 2Ag + Cu²⁺. E°cell is still 0.80 − 0.34 = 0.46 V: nothing is doubled.',
    'A positive E°cell means that the reaction is feasible as written, because ΔG° = −nFE°. For zinc and copper ΔG° = −2 × 96 500 × 1.10 = −212 kJ mol⁻¹. E° says nothing about how fast it goes. Other concentrations change the voltage a little: with more Cu²⁺ the position of equilibrium of Cu²⁺ + 2e⁻ ⇌ Cu moves to the right, and that electrode becomes more positive. A real magnesium strip gives less than its value here, because it is covered with oxide and reacts with the water.',
  ],
  diagram: 'chem-voltage.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'E° of zinc is −0.76 V and E° of silver is +0.80 V. What voltage, in V, does a cell of the two give under standard conditions?',
      answer: 1.56,
      tolerance: 0.005,
      unit: 'V',
      feedback: 'Silver is the positive electrode, so E°cell = +0.80 − (−0.76) = 1.56 V. Silver ions take one electron each and zinc gives two, but the potentials are not multiplied.',
    },
    {
      kind: 'mcq',
      prompt: 'In a cell of iron and lead, what happens at the negative electrode?',
      options: ['Pb²⁺ + 2e⁻ → Pb', 'Fe²⁺ + 2e⁻ → Fe', 'Pb → Pb²⁺ + 2e⁻', 'Fe → Fe²⁺ + 2e⁻'],
      answer: 3,
      feedback: 'Iron is more reactive than lead (E° −0.44 V against −0.13 V), so iron gives up electrons and is oxidised. The electrode that sends electrons into the wire is the negative one.',
    },
  ],
};
