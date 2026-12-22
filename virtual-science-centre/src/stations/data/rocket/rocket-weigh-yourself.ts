// Launch pad, station 4: Weigh yourself. Wording and numbers follow section 6 of the build brief.
//
// The brief's interaction is "step on scales, enter a mass, switch between Earth, Moon and Mars". Typing a
// number and pressing a switch is not handling an exhibit, so the station keeps the brief's science and
// changes the handling: the student carries one 5 kg mass between three bays, each with its own gravity,
// and measures it twice in each: with a newton meter (weight) and with a beam balance (mass).
import { ringOf } from '../../../core/anchor';
import { ANCHORS, BAYS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const WEIGH = {
  /** the mass the student carries, in kilograms */
  mass: 5,
  /** the standard masses on the other pan of each beam balance, in kilograms */
  standard: 5,
  /** the three bays: gravitational field strength g in N/kg, as the brief gives it */
  worlds: BAYS,
  /** the newton meter: its scale ends at this many newtons, and its spring is then stretched by this many metres */
  meter: { fullScale: 60, travel: 0.9 },
} as const;

export const station: Station = {
  id: 'rocket-weigh-yourself',
  hall: 'rocket',
  number: 4,
  title: 'What would you weigh on the Moon?',
  position: ringOf(ANCHORS['rocket-weigh-yourself']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: mass and weight' }],
  sim: 'rocket-weigh-yourself',
  tryIt: 'Carry the 5 kg mass into each bay. Hang it on the newton meter, then set it on the beam balance. Fill the results board and find out which reading changes.',
  explain: [
    'Mass is the amount of matter in an object, measured in kilograms. It stays the same wherever the object is. The beam balance compared the mass with standard masses, and gravity pulled equally on each kilogram on both pans, so it read 5.0 kg in every bay.',
    'Weight is the gravitational force acting on an object, measured in newtons: W = mg, where g is the gravitational field strength, the gravitational force on each kilogram.',
    'Gravitational field strength is 10 N/kg on Earth, about 1.6 N/kg on the Moon and about 3.7 N/kg on Mars. So the 5.0 kg mass has a weight of 50 N on Earth, 8.0 N on the Moon and 18.5 N on Mars. The newton meter measures force, so its reading changed from bay to bay.',
    'It is the same for you. A student of mass 50 kg has a weight of 500 N on Earth. On the Moon the student still has a mass of 50 kg, but a weight of only 80 N.',
  ],
  diagram: 'rocket-weigh-yourself.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A student has a mass of 50 kg. On the Moon the gravitational field strength is 1.6 N/kg. What is the weight of the student on the Moon?',
      answer: 80,
      tolerance: 0.5,
      unit: 'N',
      feedback: 'W = mg = 50 kg × 1.6 N/kg = 80 N. The mass of the student is still 50 kg: only the weight has changed, because g is smaller on the Moon.',
    },
    {
      kind: 'mcq',
      prompt: 'A 5 kg mass is taken from Earth (g = 10 N/kg) to Mars (g = 3.7 N/kg). What happens to its mass and to its weight?',
      options: [
        'Its mass stays 5 kg. Its weight falls from 50 N to 18.5 N',
        'Its mass falls to 1.85 kg. Its weight stays 50 N',
        'Its mass and its weight both fall',
        'Its mass and its weight both stay the same',
      ],
      answer: 0,
      feedback: 'Mass is the amount of matter, so it stays 5 kg. Weight is the gravitational force, W = mg: 5 kg × 10 N/kg = 50 N on Earth and 5 kg × 3.7 N/kg = 18.5 N on Mars.',
    },
  ],
};
