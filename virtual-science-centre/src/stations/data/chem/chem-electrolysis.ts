// The electrolysis of salt water, under a shelter of its own in the plant yard (Chemistry works, station 16). The
// student pours sodium chloride solution into a cell with two tubes, clips the leads of a d.c. supply to its
// electrodes, switches on, and tests the gas in each tube by hand: first with one solution, dilute or concentrated,
// and then with the other.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const CELL = {
  /** the current the supply keeps up, in A, and the longest run, in s of real time */
  current: 0.5,
  timer: 600,
  /** the clock runs this many times as fast as real time: one second at the bench is one minute */
  speed: 60,
  /** the Faraday constant in C/mol, and the volume of a mole of gas at r.t.p. in cm³ */
  faraday: 96500,
  molarVolume: 24000,
  /** model value: this much chlorine, in cm³, dissolves in the solution before any collects */
  dissolves: 3,
  /** the least hydrogen worth testing, in cm³ */
  enough: 10,
  /** what each tube holds, in cm³ */
  tube: 50,
} as const;

/** What happens at the electrodes. */
export const HALF_EQUATIONS = {
  hydrogen: '2H⁺(aq) + 2e⁻ → H₂(g)',
  oxygen: '4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻',
  chlorine: '2Cl⁻(aq) → Cl₂(g) + 2e⁻',
} as const;

export const station: Station = {
  id: 'chem-electrolysis',
  hall: 'chem',
  number: 16,
  title: 'What happens to salt water when a current flows through it?',
  position: ringOf(ANCHORS['chem-electrolysis']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 7, note: 'Redox: electrolysis of dilute and concentrated aqueous sodium chloride with inert electrodes, selective discharge of ions, ionic equations at the electrodes' },
    { subject: 'Chemistry', code: 'K324', topic: 6, note: 'Qualitative analysis: the tests for hydrogen, oxygen and chlorine' },
  ],
  sim: 'chem-electrolysis',
  tryIt: 'Goggles on. Pour one of the salt solutions into the cell. Clip a lead to each electrode and switch on. When gas has collected, switch off and test the gas in each tube. Then do it all again with the other solution. What is the same, and what is different?',
  explain: [
    'Salt water contains Na⁺ and Cl⁻ ions from the salt, and a few H⁺ and OH⁻ ions from the water. When a current flows, positive ions move to the cathode, which is joined to the negative terminal. Negative ions move to the anode, which is joined to the positive terminal. Only one kind of ion is discharged at each electrode.',
    `At the cathode, both solutions give hydrogen: ${HALF_EQUATIONS.hydrogen}. Sodium is more reactive than hydrogen, so Na⁺ ions stay in the solution and H⁺ ions are discharged. They gain electrons, so they are reduced.`,
    `At the anode, the concentration matters. In dilute solution OH⁻ ions are discharged, because they are discharged more easily than Cl⁻ ions: ${HALF_EQUATIONS.oxygen}. The volumes of hydrogen and oxygen are 2 to 1, so this is really the electrolysis of water. Dilute sulfuric acid gives the same two gases. In concentrated solution the concentration of Cl⁻ ions is so high that they are discharged instead: ${HALF_EQUATIONS.chlorine}. At the anode ions lose electrons, so they are oxidised.`,
    'In the concentrated solution H⁺ and Cl⁻ ions are used up. Na⁺ and OH⁻ ions are left, so the solution becomes alkaline and turns damp red litmus paper blue. It now contains sodium hydroxide. (In this model the current is 0.50 A, one second stands for one minute, and the first 3 cm³ of chlorine dissolves. Chlorine is toxic, so only a little is made, in the open air.)',
  ],
  diagram: 'chem-electrolysis.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Dilute sodium chloride solution is electrolysed with carbon electrodes. 36 cm³ of hydrogen collects at the cathode. What volume of oxygen collects at the anode, in cm³, at the same temperature and pressure?',
      answer: 18,
      tolerance: 0.5,
      unit: 'cm³',
      feedback: 'This is the electrolysis of water: 2H₂O(l) → 2H₂(g) + O₂(g). Two moles of hydrogen form for each mole of oxygen, so the volumes are 2 to 1. Volume of oxygen = 36 ÷ 2 = 18 cm³.',
    },
    {
      kind: 'mcq',
      prompt: 'Concentrated sodium chloride solution is electrolysed with carbon electrodes. Which gas forms at the anode, and why?',
      options: [
        'Chlorine, because the concentration of Cl⁻ ions is so high that they are discharged instead of OH⁻ ions',
        'Oxygen, because OH⁻ ions are always discharged before Cl⁻ ions',
        'Hydrogen, because H⁺ ions move to the anode',
        'Chlorine, because Cl⁻ ions gain electrons at the anode',
      ],
      answer: 0,
      feedback: 'Cl⁻ and OH⁻ ions both move to the anode. OH⁻ ions are normally discharged more easily, but in a concentrated solution the concentration of Cl⁻ ions is so high that they are discharged instead: 2Cl⁻(aq) → Cl₂(g) + 2e⁻. The ions lose electrons, which is oxidation.',
    },
  ],
};
