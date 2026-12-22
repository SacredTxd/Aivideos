// Aviation hangar, station 4: the oxygen masks. Wording follows row 4 of the build brief's table for the
// hangar (section 5). The pressures are the window station's, so the plane has one atmosphere.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';
import { WINDOW_HOLE } from './plane-window-hole';

export const MASKS = {
  /** air pressure on the ground and in the cabin at cruising height, in kilopascals */
  ground: WINDOW_HOLE.seaLevel,
  cruiseCabin: WINDOW_HOLE.cabinMin,
  /** cruising height, in metres: the outside air there is at about 23 kPa */
  cruiseHeight: WINDOW_HOLE.cruise,
  /** the share of air that is oxygen, and the share of each breath that is oxygen through the mask (the rig's model) */
  oxygenInAir: 0.21,
  oxygenThroughMask: 0.7,
  /** dots the rig draws in one breath for each kilopascal of pressure */
  dotsPerKPa: 1,
  /** the masks drop when the cabin pressure falls below this, in kilopascals (about the pressure at 4300 m) */
  dropAt: 60,
  /** seconds a dropped mask takes to fall within reach */
  dropTime: 1.2,
  /** seconds: the rig's climb to cruising height (speeded up), and the cabin emptying after the handle is pulled */
  climbTime: 3,
  leakTime: 1.5,
  /** kilopascals each second when air is let back in */
  refillRate: 20,
  /** the blood oxygen model: see plane-oxygen-masks.model.ts */
  lungLoss: 7.5,
  lungFloor: 1.6,
  halfFull: 3.55,
  steepness: 2.7,
  /** time constants in seconds: the fall after the pressure is lost, a small fall, and a rise */
  fallTime: 80,
  mildTime: 6,
  riseTime: 5,
  /** below this percentage the passenger passes out; at or above `recovered` with the mask on, the passenger is safe */
  redBand: 60,
  recovered: 88,
} as const;

export const station: Station = {
  id: 'plane-oxygen-masks',
  hall: 'plane',
  number: 4,
  title: 'Why do masks drop if the cabin loses pressure?',
  position: ringOf(ANCHORS['plane-oxygen-masks']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 6, note: 'Gas exchange in the alveoli' },
    { subject: 'Biology', code: 'K325', topic: 2, note: 'Diffusion down a concentration gradient' },
    { subject: 'Biology', code: 'K325', topic: 5, note: 'Haemoglobin in red blood cells transports oxygen' },
    { subject: 'Chemistry', code: 'K324', topic: 12, note: 'Composition of air' },
  ],
  sim: 'plane-oxygen-masks',
  tryIt: 'Count the oxygen in one breath on the ground. Push the blue lever up to cruising height and count again. Then pull the red handle to let the cabin lose its pressure, and pull a mask down onto the passenger before the blood oxygen needle reaches the red band.',
  explain: [
    'Air is about 21% oxygen and 78% nitrogen, on the ground and at 11 000 m. What changes with height is the pressure. At a lower pressure the particles of the air are further apart, so a breath of the same volume holds fewer molecules of every gas, oxygen included.',
    'On the ground the air is at about 101 kPa. In flight the cabin is kept near 75 kPa, and each breath still holds enough oxygen. If the cabin loses its pressure at 11 000 m, the air inside falls towards the outside pressure of about 23 kPa. A breath then holds fewer than a quarter of the oxygen molecules it holds on the ground, although the air is still 21% oxygen.',
    'In the lungs, oxygen diffuses from the air in the alveoli into the blood, where haemoglobin in the red blood cells carries it round the body. With so few oxygen molecules in each breath, the concentration gradient is much less steep, so far less oxygen diffuses into the blood. A passenger would lose consciousness within a minute or so.',
    'This is why the masks drop when the cabin pressure falls. A mask supplies extra oxygen, so each breath holds enough oxygen molecules again even though the pressure is still low. On this rig about 70% of each breath through the mask is oxygen, and the blood oxygen gauge climbs back. (The readings of the blood oxygen gauge are a model.)',
  ],
  diagram: 'plane-oxygen-masks.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The cabin has lost its pressure at 11 000 m. Compared with a breath on the ground, a breath of the cabin air now contains:',
      options: [
        'a much smaller percentage of oxygen',
        'the same percentage of oxygen, but far fewer oxygen molecules',
        'the same number of oxygen molecules, but they move more slowly',
        'no oxygen at all',
      ],
      answer: 1,
      feedback: 'Air is about 21% oxygen at every height. At 23 kPa the particles are much further apart than at 101 kPa, so a breath of the same volume holds fewer than a quarter as many molecules, and so fewer than a quarter as many oxygen molecules.',
    },
    {
      kind: 'mcq',
      prompt: 'Why does the amount of oxygen carried in a passenger’s blood fall when each breath holds fewer oxygen molecules?',
      options: [
        'Less oxygen diffuses from the air in the alveoli into the blood, so the haemoglobin in the red blood cells carries less',
        'The low pressure stops the heart from pumping blood to the lungs',
        'Haemoglobin is destroyed when the pressure is low',
        'Carbon dioxide can no longer diffuse out of the blood, so there is no room for oxygen',
      ],
      answer: 0,
      feedback: 'Oxygen diffuses from the alveoli into the blood down a concentration gradient. With far fewer oxygen molecules in the air in the alveoli, the gradient is less steep and less oxygen diffuses into the blood, so the haemoglobin in the red blood cells carries less. A mask supplies extra oxygen, which makes the gradient steep again.',
    },
  ],
};
