// Launch pad, station 7: Solar panels. Wording follows section 6 of the build brief. The brief gives no numbers
// for this station: the figures below are worked in rocket-solar-panels.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const SOLAR = {
  /** the Sun lamp's light at the panel: the energy that arrives on each square metre every second, in W/m² */
  intensity: 500,
  /** the panel wing: its length and width, in metres */
  panel: { length: 0.5, width: 0.4 },
  /** the fraction of the light's energy that the panel transfers electrically (typical of a good solar cell) */
  efficiency: 0.2,
  /** light rays drawn across the width of the beam */
  rays: 8,
  /** each press of a button turns the panel by this many degrees */
  step: 15,
  /** where the panel stands at the start: degrees turned away from facing the lamp (negative = clockwise, seen from the front) */
  startAngle: -75,
  /** the best angle is found once the panel gives at least this fraction of its greatest power and is held there */
  goalFraction: 0.99,
  cell: {
    /** electrical power the fuel cell supplies while it runs, in W: the same as the panel at its best */
    power: 20,
    /**
     * energy released when one mole of hydrogen reacts with oxygen to make liquid water, in J (data-book value,
     * rounded). The fuel tanks station works with bond energies and water as steam: 484 kJ for two moles of
     * hydrogen, 242 kJ a mole. The two figures differ by the energy given out when the steam condenses.
     */
    energyPerMole: 286_000,
    /** the fraction of that energy the cell transfers electrically; the rest heats the cell (typical: about half) */
    efficiency: 0.5,
    /** volume of one mole of any gas at room temperature and pressure, in cm³ */
    molarVolume: 24_000,
    /** mass of one mole of water, in g: 2 x 1 + 16 */
    waterMolarMass: 18,
    /** grams of water to collect before the fuel cell part is done */
    goalWater: 0.02,
  },
} as const;

export const station: Station = {
  id: 'rocket-solar-panels',
  hall: 'rocket',
  number: 7,
  title: 'How does a spacecraft get electricity?',
  position: ringOf(ANCHORS['rocket-solar-panels']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 6, note: 'Energy: energy transfers, power and efficiency' },
    { subject: 'Chemistry', code: 'K324', topic: 7, note: 'Hydrogen fuel cell' },
  ],
  sim: 'rocket-solar-panels',
  tryIt: 'Turn the panel wing until the Sun lamp lights it best, and watch the power meter. Then flip the switch to the fuel cell, plug in the hydrogen and oxygen hoses and open the gas valve.',
  explain: [
    'Light from the Sun transfers energy to a spacecraft\u2019s solar panels. The panels transfer part of this energy electrically to the spacecraft\u2019s circuits. No fuel is used up.',
    'You found that the power is greatest when the light meets the panel at right angles. Turn the panel away and less light lands on it, so less energy is transferred each second. Turned 60° away, the panel catches half the light and gives half the power. This is why a spacecraft keeps turning its panels to face the Sun.',
    'Some spacecraft have carried hydrogen fuel cells instead. In a fuel cell, hydrogen reacts with oxygen to generate electricity directly: 2H₂ + O₂ → 2H₂O. It needs both gases, and it works with no sunlight at all.',
    'Water is the only product of the fuel cell. The equation shows why the cell used twice as large a volume of hydrogen as of oxygen (measured at the same temperature and pressure): two molecules of hydrogen react with each molecule of oxygen.',
  ],
  diagram: 'rocket-solar-panels.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Light transfers 100 J of energy to a solar panel every second. The panel transfers 20 J of this electrically to the spacecraft\u2019s circuits every second. What is the efficiency of the panel?',
      answer: 20,
      tolerance: 0.5,
      unit: '%',
      feedback: 'Efficiency = useful energy output ÷ total energy input × 100% = 20 J ÷ 100 J × 100% = 20%. The rest of the energy heats the panel or is reflected.',
    },
    {
      kind: 'mcq',
      prompt: 'A hydrogen fuel cell supplies a spacecraft with electricity. What does the reaction in the cell produce?',
      options: ['Carbon dioxide and water', 'Water only', 'Hydrogen peroxide and oxygen', 'Carbon monoxide and soot'],
      answer: 1,
      feedback: 'In the fuel cell, hydrogen reacts with oxygen: 2H₂ + O₂ → 2H₂O. Water is the only product, and the cell generates electricity directly from the reaction. There is no carbon in hydrogen or oxygen, so no carbon dioxide can be made.',
    },
  ],
};
