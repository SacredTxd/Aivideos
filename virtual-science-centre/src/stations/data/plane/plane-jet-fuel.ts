// Aviation hangar, station 9: what happens when jet fuel burns. Wording follows row 9 of the build brief's
// table for the hangar (section 5). The brief's "oxygen supply slider" is the air collar of the test burner,
// which the student turns by its lever; the numbers of the equation are tiles lifted onto the board.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const FUEL = {
  /** the alkane in the equation, C₁₂H₂₆: atoms of carbon and of hydrogen in one molecule */
  carbon: 12,
  hydrogen: 26,
  /** the number tiles on the rack */
  tiles: [2, 12, 13, 18, 19, 24, 26, 37],
  /** the numbers in front of C₁₂H₂₆, O₂, CO₂ and H₂O in the balanced equation */
  answer: [2, 37, 24, 26],
  /** how far open the air hole is, 0 to 1: below the first the flame is yellow and smoky, above the second clean and blue */
  yellowBelow: 0.3,
  blueAbove: 0.7,
  /** seconds for soot to coat the plate in a yellow flame, for a mist of water to form on it in any flame, and for the detector to sound */
  sootTime: 3,
  mistTime: 2.5,
  alarmTime: 1,
  /** seconds a button takes to swing the collar's lever right across */
  leverTime: 1.2,
} as const;

export const station: Station = {
  id: 'plane-jet-fuel',
  hall: 'plane',
  number: 9,
  title: 'What happens when jet fuel burns?',
  position: ringOf(ANCHORS['plane-jet-fuel']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 11, note: 'Organic chemistry: combustion of alkanes' },
    { subject: 'Chemistry', code: 'K324', topic: 9, note: 'Chemical energetics: exothermic reactions' },
    { subject: 'Chemistry', code: 'K324', topic: 12, note: 'Maintaining air quality: carbon monoxide and carbon dioxide' },
  ],
  sim: 'plane-jet-fuel',
  tryIt: 'Slide the red lever on the burner’s collar to open and close the air hole. Watch the flame, the cold glass plate and the carbon monoxide detector. Then lift number tiles into the equation until the atoms on both sides balance.',
  explain: [
    'Jet fuel is mainly alkanes, such as C₁₂H₂₆. When an alkane burns in plenty of oxygen, combustion is complete: the products are carbon dioxide and water, and energy is released. A reaction that releases energy to the surroundings is exothermic.',
    'When there is not enough oxygen, combustion is incomplete. It gives carbon monoxide and soot (carbon), as well as water. Carbon monoxide is a toxic gas: it combines with haemoglobin in red blood cells, so the blood carries less oxygen. In the exhibit, closing the air hole gave a yellow, smoky flame that left soot on the plate and set off the carbon monoxide detector. Opening it gave a clean blue flame that made no more soot. The mist on the cold plate is water, which forms in both flames.',
    'The balanced equation for the complete combustion of C₁₂H₂₆ is 2C₁₂H₂₆ + 37O₂ → 24CO₂ + 26H₂O. Each side has 24 carbon atoms, 52 hydrogen atoms and 74 oxygen atoms: the atoms are rearranged, not made or destroyed.',
    'Carbon dioxide is a greenhouse gas. Every flight burns jet fuel, so it adds carbon dioxide to the atmosphere.',
  ],
  diagram: 'plane-jet-fuel.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'With the air hole closed, the burner’s flame turns yellow and smoky. What is happening?',
      options: [
        'There is too much oxygen, so the fuel burns too fast',
        'There is not enough oxygen, so combustion is incomplete: carbon monoxide and soot form',
        'The fuel has stopped reacting, so no energy is released',
        'The flame is hotter, so it gives out more carbon dioxide',
      ],
      answer: 1,
      feedback: 'Closing the air hole cuts the supply of oxygen. Without enough oxygen the alkanes burn incompletely and give carbon monoxide and soot (carbon), as well as water. The soot makes the flame yellow and smoky. With plenty of oxygen, combustion is complete and gives carbon dioxide and water.',
    },
    {
      kind: 'number',
      prompt: 'How many molecules of oxygen, O₂, are needed for the complete combustion of 2 molecules of C₁₂H₂₆?',
      answer: 37,
      tolerance: 0,
      unit: 'molecules',
      feedback: '2 molecules of C₁₂H₂₆ contain 24 carbon atoms and 52 hydrogen atoms, so they form 24CO₂ and 26H₂O. The products contain 24 × 2 + 26 = 74 oxygen atoms, which is 74 ÷ 2 = 37 molecules of O₂: 2C₁₂H₂₆ + 37O₂ → 24CO₂ + 26H₂O.',
    },
  ],
};
