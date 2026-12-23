// High striker (the Fun fair, station 3).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/fair/layout';
import type { Station } from '../../types';

/** The figures behind the high striker. The simulation's model and the exhibit both read them from here. */
export const STRIKER = {
  /** height of the bell above the puck's resting place, in metres */
  bell: 5.0,
  /** the three pucks, in kilograms, and the one the station starts with */
  pucks: [1.0, 2.0, 4.0],
  standard: 2.0,
  /** the mallet: mass of its head in kilograms, and the length from its pivot to the head in metres */
  head: 4.0,
  handle: 1.0,
  /** how far the mallet can be raised, in radians above the pad (83°) */
  maxAngle: 1.45,
  /** the energy readout goes in steps of this many joules, up to this many */
  step: 5,
  maxEnergy: 160,
  /** a hit lighter than this does not lift the puck off its rest, in joules */
  least: 5,
  /** the swings the buttons make, in joules. The light one is 40 J, so that no puck reaches the bell with it:
   *  it sends the three pucks to 4.0 m, 2.0 m and 1.0 m, and twice and half the height can both be seen. */
  swings: [40, 100, 140],
} as const;

export const station: Station = {
  id: 'fair-high-striker',
  hall: 'fair',
  number: 3,
  title: 'How hard must you hit to ring the bell?',
  position: ringOf(ANCHORS['fair-high-striker']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 6, note: 'Energy: kinetic store, gravitational potential store and conservation of energy' }],
  sim: 'fair-high-striker',
  tryIt: 'Raise the mallet and swing it down onto the pad: the faster the swing, the more energy the puck gets. Ring the bell with the 2.0 kg puck and find the least energy that does it. Then fit another puck, predict how high the same hit will send it, and try.',
  explain: [
    'The mallet does work on the pad, and the lever under it does work on the puck: energy is transferred mechanically from the mallet\'s kinetic store to the puck\'s kinetic store (here all of it; in a real striker some goes to the internal store of the pad and the lever). Just after the hit the energy is in the puck\'s kinetic store, Ek = ½mv². As the puck rises it slows down: energy is transferred from its kinetic store to its gravitational potential store. Friction on the rail is ignored here.',
    'At the top of its climb the puck is at rest for a moment. All of the energy is then in the gravitational potential store, Ep = mgh. Energy is conserved, so ½mv² = mgh, and the height reached is h = E ÷ (mg), where E is the energy the hit gave the puck.',
    'The bell is 5.0 m above the puck. Lifting the 2.0 kg puck that far takes Ep = mgh = 2.0 kg × 10 N/kg × 5.0 m = 100 J. A hit of less than 100 J falls short: 60 J lifts it only 60 J ÷ (2.0 kg × 10 N/kg) = 3.0 m. With 100 J the puck leaves the pad at 10 m/s, since ½ × 2.0 × 10² = 100 J.',
    'With the same 100 J, the 4.0 kg puck rises only 100 J ÷ (4.0 kg × 10 N/kg) = 2.5 m: twice the mass, half the height. The 1.0 kg puck would rise 100 J ÷ (1.0 kg × 10 N/kg) = 10 m, twice as high, but the bell stops it at 5.0 m.',
  ],
  diagram: 'fair-high-striker.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A 2.0 kg puck must rise 5.0 m to ring the bell. How much energy must the hit give it? Take g = 10 N/kg and ignore friction.',
      answer: 100,
      tolerance: 0.5,
      unit: 'J',
      feedback: 'Ep = mgh = 2.0 kg × 10 N/kg × 5.0 m = 100 J. The puck must leave the pad with at least this much energy in its kinetic store.',
    },
    {
      kind: 'mcq',
      prompt: 'A hit sends a 2.0 kg puck up 4.0 m. How high would the same hit, giving the same energy, send a 4.0 kg puck? Ignore friction.',
      options: ['1.0 m', '2.0 m', '4.0 m', '8.0 m'],
      answer: 1,
      feedback: 'The hit gives E = mgh = 2.0 kg × 10 N/kg × 4.0 m = 80 J. For the 4.0 kg puck, h = 80 J ÷ (4.0 kg × 10 N/kg) = 2.0 m. Twice the mass, half the height.',
    },
  ],
};
