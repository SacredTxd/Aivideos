// Aviation hangar, station 3: popping ears. Wording follows row 3 of the build brief's table for the hangar
// (section 5). The cabin pressures are the window station's, so the plane has one atmosphere.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';
import { WINDOW_HOLE } from './plane-window-hole';

export const EARS = {
  /** cabin pressure on the ground and at cruising height, in kilopascals */
  ground: WINDOW_HOLE.seaLevel,
  cruise: WINDOW_HOLE.cabinMin,
  /** area of an eardrum, in square centimetres (a typical figure) */
  eardrumArea: 0.6,
  /** seconds the buttons take to move the pump handle from one end to the other */
  travelTime: 3.5,
  /** a swallow counts as a find when the pressure difference was at least this many kilopascals */
  goalDifference: 8,
  /** seconds the tube stays open after a swallow, and how quickly the pressures become equal */
  swallowTime: 0.7,
  equaliseTime: 0.1,
} as const;

export const station: Station = {
  id: 'plane-popping-ears',
  hall: 'plane',
  number: 3,
  title: 'Why do your ears pop when the plane climbs or lands?',
  position: ringOf(ANCHORS['plane-popping-ears']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: pressure difference, p = F/A' }],
  sim: 'plane-popping-ears',
  tryIt: 'Pull the yellow pump handle up to climb to cruising height and watch the eardrum. Press the red button to swallow. Then push the handle down to land, and swallow again.',
  explain: [
    'The eardrum is a thin sheet between the ear canal and the middle ear. The ear canal is open to the cabin, so cabin air pushes on the outer face of the eardrum. The middle ear is a small space filled with air, and this air pushes on the inner face.',
    'On the ground both are at about 101 kPa, so there is no pressure difference and the eardrum is flat. As the plane climbs, the cabin pressure falls to about 75 kPa, but the air in the middle ear is shut in and stays at the old pressure. The pressure is now greater on the inner face, so the resultant force of the air on the eardrum pushes it outwards. On the way down the cabin pressure rises again, the middle ear is at the lower pressure, and the eardrum is pushed inwards.',
    'A narrow tube joins the middle ear to the throat. It is usually closed. Swallowing opens it for a moment, and air moves through it from the higher pressure to the lower pressure until the pressures on the two faces of the eardrum are equal. The eardrum springs back flat: that is the pop.',
    'The resultant force of the air on the eardrum is the pressure difference × the area, from p = F/A. An eardrum is small, about 0.60 cm², so 26 kPa gives only about 1.6 N. That is still enough to stretch the thin eardrum, which is why your ears feel blocked until you swallow. In a real flight you swallow many times on the way up and down, so the difference never gets this large.',
  ],
  diagram: 'plane-popping-ears.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The plane is coming down to land and the cabin pressure is rising. You have not swallowed. Which way is your eardrum pushed, and why?',
      options: [
        'Outwards, because the air in the middle ear is now at a higher pressure than the cabin air',
        'It is not pushed either way, because the cabin is pressurised',
        'Inwards, because the cabin air in the ear canal is now at a higher pressure than the air in the middle ear',
        'Inwards, because swallowing has let the air out of the middle ear',
      ],
      answer: 2,
      feedback: 'During the descent the cabin pressure rises, while the air shut in the middle ear is still at the lower pressure it had at cruising height. The greater pressure is on the outer face, so the resultant force pushes the eardrum inwards. Swallowing opens the tube and lets air into the middle ear until the pressures are equal.',
    },
    {
      kind: 'number',
      prompt: 'A plane has climbed and the cabin air is at 75 kPa, but the air in a passenger’s middle ear is still at 101 kPa. The eardrum has an area of 0.60 cm², which is 0.000 060 m². What is the resultant force of the air on the eardrum? (1 kPa = 1000 Pa)',
      answer: 1.56,
      tolerance: 0.05,
      unit: 'N',
      feedback: 'The pressure difference is 101 kPa − 75 kPa = 26 kPa = 26 000 Pa. Force = pressure difference × area = 26 000 Pa × 0.000 060 m² = 1.56 N, pushing the eardrum outwards, towards the ear canal.',
    },
  ],
};
