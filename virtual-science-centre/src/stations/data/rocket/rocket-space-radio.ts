// Launch pad, station 6: Space radio. Wording and numbers follow section 6 of the build brief.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const RADIO = {
  /** air pressure in the jar before any pumping, in kilopascals: atmospheric pressure, as at the other stations */
  atmosphere: 101,
  /** volume of the bell jar and of the pump's cylinder, in litres: each turn of the crank is one stroke */
  jarVolume: 12,
  strokeVolume: 6,
  /** the least air a hand pump like this can leave, as a fraction of what was there at the start */
  floor: 0.01,
  /** with this fraction of the air left, or less, the bell can hardly be heard */
  quiet: 0.05,
  /** speed of radio waves, and of all electromagnetic waves, in a vacuum, in m/s (from the brief) */
  lightSpeed: 3e8,
  /** distance from the tip of the transmitter's aerial to the receiver in the jar, in metres */
  gap: 1,
  /** distance from the Moon to the Earth used in the check question, in kilometres */
  moonDistance: 384_000,
} as const;

export const station: Station = {
  id: 'rocket-space-radio',
  hall: 'rocket',
  number: 6,
  title: "Why can't astronauts talk outside without a radio?",
  position: ringOf(ANCHORS['rocket-space-radio']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 10, note: 'General properties of waves: sound needs a medium' },
    { subject: 'Physics', code: 'K323', topic: 11, note: 'Electromagnetic spectrum: radio waves' },
  ],
  sim: 'rocket-space-radio',
  tryIt: 'Crank the pump to take the air out of the jar and listen to the bell. When you can hardly hear it, press the key to send a radio signal across the jar.',
  explain: [
    'Sound is a longitudinal wave. The vibrating bell makes the air particles next to it vibrate, and the vibrations are passed on from particle to particle until they reach your ear.',
    'As you pumped the air out, there were fewer and fewer particles in the jar to pass on the vibrations. The sound faded, although the hammer was still striking the bell. (In this model the loudness is taken to fall in step with the air left.) Sound needs a medium: it cannot travel through a vacuum.',
    'Radio waves are electromagnetic waves. They do not need a medium, and they travel through a vacuum at 3 × 10⁸ m/s. The radio signal crossed the jar and lit the lamp with the air pumped out.',
    'There is almost no air outside a spacecraft, so sound cannot travel from one astronaut to another there. Their radios send the message as radio waves instead.',
  ],
  diagram: 'rocket-space-radio.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why does the sound of the bell fade as the air is pumped out of the jar?',
      options: [
        'Sound needs particles to pass on the vibrations, and fewer and fewer are left',
        'The bell stops vibrating when there is no air round it',
        'Sound is an electromagnetic wave and the glass absorbs it',
        'The pump makes a noise that covers the sound of the bell',
      ],
      answer: 0,
      feedback: 'Sound is a longitudinal wave that needs a medium. With the air pumped out there are too few particles to pass on the vibrations, so the sound cannot leave the jar. The bell itself goes on vibrating.',
    },
    {
      kind: 'number',
      prompt: 'An astronaut on the Moon sends a radio message to Earth, 384\u00a0000 km away. Radio waves travel at 3.0 × 10⁸ m/s. How long does the message take to arrive?',
      answer: 1.28,
      tolerance: 0.02,
      unit: 's',
      feedback: 'Change the distance to metres: 384\u00a0000 km = 3.84 × 10⁸ m. Time = distance ÷ speed = (3.84 × 10⁸ m) ÷ (3.0 × 10⁸ m/s) = 1.28 s.',
    },
  ],
};
