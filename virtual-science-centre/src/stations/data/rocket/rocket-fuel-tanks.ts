// Launch pad, station 3: Fuel tanks. Wording follows section 6 of the build brief. The brief gives no check
// questions and no numbers for this row: the bond energies, the temperatures and the checks below were chosen
// for the exhibit and are worked in tests/unit/stations/rocket-fuel-tanks.test.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const FUEL = {
  /** bond energies, in kJ/mol: the energy taken in to break one mole of the bond, and given out when one mole is made */
  bond: { HH: 436, OO: 496, OH: 463 },
  /** the hydrogen in the cylinder starts at room temperature, in °C */
  room: 27,
  /** boiling points at atmospheric pressure, in °C: below these the gases are liquids */
  boiling: -253,
  oxygenBoiling: -183,
  /** atmospheric pressure, in kilopascals */
  atmosphere: 100,
  /** pushing the piston as hard as a visitor can raises the pressure to this many times atmospheric */
  maxSqueeze: 5,
  /** turns of the chiller's wheel from room temperature to the boiling point of hydrogen */
  chillTurns: 3,
  /** the liquid takes up about this many times less room than the gas at ordinary temperature and pressure */
  factor: 800,
  /**
   * Densities in kg/m³ behind that factor: the gases at 0 °C and at 20 °C, both at atmospheric pressure, and
   * the liquids at their boiling points.
   */
  density: {
    hydrogen: { gas0: 0.0899, gas20: 0.0838, liquid: 70.85 },
    oxygen: { gas0: 1.429, gas20: 1.331, liquid: 1141 },
  },
} as const;

export const station: Station = {
  id: 'rocket-fuel-tanks',
  hall: 'rocket',
  number: 3,
  title: 'Why carry liquid hydrogen and liquid oxygen?',
  position: ringOf(ANCHORS['rocket-fuel-tanks']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 9, note: 'Chemical energetics: bond breaking and bond making' },
    { subject: 'Chemistry', code: 'K324', topic: 7, note: 'Hydrogen as a fuel' },
    { subject: 'Physics', code: 'K323', topic: 7, note: 'Kinetic particle model of matter: gases and liquids' },
  ],
  sim: 'rocket-fuel-tanks',
  tryIt: 'Pull the hydrogen and oxygen molecules apart, then push the atoms together to make water, and watch the energy level. Then push the piston on the hydrogen, and turn the chiller until the gas becomes a liquid.',
  explain: [
    'Hydrogen burns in oxygen to make water: 2H₂ + O₂ → 2H₂O. First the bonds in the hydrogen and oxygen molecules are broken. Breaking bonds takes in energy: 2 × 436 kJ for the two moles of H\u2060–\u2060H bonds and 496 kJ for the mole of O=O bonds, 1368 kJ in all.',
    'Then the new bonds are made. Making bonds gives out energy: the four moles of O\u2060–\u2060H bonds in the water give out 4 × 463 kJ = 1852 kJ. More energy is given out than is taken in, so the reaction is exothermic: 1852 kJ − 1368 kJ = 484 kJ is given out (with the water formed as steam). A rocket engine uses this energy.',
    'Hydrogen and oxygen are gases at room temperature. The particles of a gas are far apart, so a gas takes up a lot of room. Pushing the piston squeezed the gas to a fifth of its volume at most, and it pushed back harder and harder.',
    'Cooling makes the particles move more slowly. At −253 °C hydrogen condenses to a liquid (oxygen does at −183 °C). In a liquid the particles are close together, so the same mass takes up about 800 times less room. Carried as cold liquids, the hydrogen and oxygen fit in much smaller tanks.',
  ],
  diagram: 'rocket-fuel-tanks.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Bond energies: H\u2060–\u2060H 436 kJ/mol, O=O 496 kJ/mol, O\u2060–\u2060H 463 kJ/mol. How much energy is given out overall when 2 mol of hydrogen react with 1 mol of oxygen (2H₂ + O₂ → 2H₂O)?',
      answer: 484,
      tolerance: 1,
      unit: 'kJ',
      feedback: 'Energy taken in to break bonds: 2 × 436 + 496 = 1368 kJ. Energy given out when the four moles of O\u2060–\u2060H bonds are made: 4 × 463 = 1852 kJ. Overall 1852 − 1368 = 484 kJ is given out, so the reaction is exothermic.',
    },
    {
      kind: 'mcq',
      prompt: 'Why does a rocket carry its hydrogen and oxygen as cold liquids and not as gases?',
      options: [
        'In a liquid the particles are close together, so the same mass fits in a much smaller tank',
        'Cooling makes each particle smaller, so more of them fit in the tank',
        'The liquids have less mass than the same number of particles of gas',
        'Cold hydrogen gives out more energy for each bond that is made',
      ],
      answer: 0,
      feedback: 'The particles of a gas are far apart; in a liquid they are close together. The same mass of hydrogen takes up about 800 times less room as a liquid, so the tanks can be much smaller. The particles themselves do not change in size or in mass.',
    },
  ],
};
