// Stopping track, by the kart booth (the Fun fair, station 2).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/fair/layout';
import type { Station } from '../../types';

/** The figures behind the stopping track. The simulation's model and the exhibit both read them from here. */
export const STOP = {
  /** mass of the kart with its load, in kilograms */
  mass: 50,
  /** the steady braking force, in newtons */
  brake: 100,
  /** the height marks on the ramp, in metres above the flat track */
  heights: [0.2, 0.45, 0.8, 1.25],
  /** the two heights whose runs are compared: twice the speed, four times the distance */
  pair: [0.2, 0.8],
  /** the ramp rises 1 m for every 2 m along it (30° to the ground) */
  slope: 0.5,
  /** from the foot of the ramp to the brake line, in metres: the kart rolls this far at a steady speed */
  runIn: 0.6,
  /** the flag on the tape: its steps and how far along it goes, in metres from the brake line */
  flagStep: 0.25,
  flagMax: 6.75,
} as const;

export const station: Station = {
  id: 'fair-stopping-track',
  hall: 'fair',
  number: 2,
  title: 'Why does twice the speed need four times the distance to stop?',
  position: ringOf(ANCHORS['fair-stopping-track']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 2, note: 'Kinematics: speed, deceleration and distance' },
    { subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: a resultant force changes the motion of a body' },
    { subject: 'Physics', code: 'K323', topic: 6, note: 'Energy: kinetic store, and work done = force × distance moved in the direction of the force' },
  ],
  sim: 'fair-stopping-track',
  tryIt: 'Pull the kart up the ramp to a height mark and let go. Its brakes come on at the red line: read on the tape where it stops. Try at least three heights, compare the runs from 0.20 m and 0.80 m, and before one new run slide the flag to where you predict the kart will stop.',
  explain: [
    'Going down the ramp, the kart\'s weight does work on it: energy is transferred mechanically from the kart\'s gravitational potential store to its kinetic store. Friction on the ramp is ignored here, so mgh = ½mv² and the speed at the bottom is v = √(2gh). From 0.20 m that is 2.0 m/s. From 0.80 m, four times as high, it is 4.0 m/s: twice as fast.',
    'A moving kart has energy in its kinetic store, Ek = ½mv². For the 50 kg kart at 2.0 m/s, Ek = ½ × 50 × 2.0² = 100 J. At 4.0 m/s, Ek = ½ × 50 × 4.0² = 400 J. Twice the speed means four times the energy, because the speed is squared.',
    'To stop the kart, the brakes must transfer all of that energy out of its kinetic store, to the internal store of the brakes and the surroundings: the brakes get warm. The work done against the braking force is force × distance, so F × d = ½mv². With a steady braking force of 100 N the kart stops in 100 J ÷ 100 N = 1.0 m from 2.0 m/s, and in 400 J ÷ 100 N = 4.0 m from 4.0 m/s: four times as far.',
    'The same brakes need four times the distance at twice the speed, and nine times the distance at three times the speed. Braking distance grows with the square of the speed, so the graph of braking distance against speed curves upwards. This is why a small increase in speed on the road adds so much to the distance a vehicle needs to stop.',
  ],
  diagram: 'fair-stopping-track.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A 50 kg kart moving at 5.0 m/s is stopped by a steady braking force of 100 N. How far does it travel while braking?',
      answer: 6.25,
      tolerance: 0.05,
      unit: 'm',
      feedback: 'Ek = ½mv² = ½ × 50 kg × (5.0 m/s)² = 625 J. The brakes must do this much work: F × d = 625 J, so d = 625 J ÷ 100 N = 6.25 m.',
    },
    {
      kind: 'mcq',
      prompt: 'The same kart, with the same braking force, is moving three times as fast. How does its braking distance change?',
      options: ['It stays the same', 'It is three times as far', 'It is six times as far', 'It is nine times as far'],
      answer: 3,
      feedback: 'F × d = ½mv². Three times the speed means 3² = 9 times the energy in the kinetic store, so with the same braking force the kart needs nine times the distance. For this kart: 0.25 m from 1.0 m/s, and 2.25 m from 3.0 m/s.',
    },
  ],
};
