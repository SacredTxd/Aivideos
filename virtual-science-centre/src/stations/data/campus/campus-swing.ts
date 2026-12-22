// Swing, in the playground (section 17 of the build brief, station 2).
import { ringOf } from '../../../core/anchor';
import { CAMPUS_ANCHORS } from '../../../world/campus/layout';
import type { Station } from '../../types';

/** The figures behind the swing. The simulation's model and the exhibit both read them from here. */
export const SWING = {
  /** mass of the rider, in kilograms (the seat and chains are taken as having no mass) */
  mass: 40,
  /** from the pivot to the orange mark on the rider, in metres: the point whose height is measured */
  length: 2.0,
  /** the height the station asks for, in metres above the lowest point */
  markHeight: 0.8,
  /** the highest the swing can be pulled back, in metres above the lowest point */
  maxHeight: 1.0,
  /** heights the hand settles on when it lets go, in metres */
  heightStep: 0.05,
  /**
   * Friction and air resistance, as a resisting effect that grows with speed: the fraction of the swing's
   * energy passed to the surroundings each second is about this number (per second).
   */
  damping: 0.02,
  /** the speed gate: where it starts, how far it slides either side of the lowest point and its button step, in metres */
  gateStart: 1.2,
  gateReach: 1.5,
  gateStep: 0.3,
  /** how close to the lowest point the gate counts as being there, in metres */
  gateAtLowest: 0.1,
  /** how far from the lowest point a second reading must be taken to count as another place, in metres */
  gateElsewhere: 0.3,
} as const;

export const station: Station = {
  id: 'campus-swing',
  hall: 'campus',
  number: 2,
  title: 'Where is the swing moving fastest?',
  position: ringOf(CAMPUS_ANCHORS['campus-swing']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 6, note: 'Energy: gravitational potential store, kinetic store and conservation of energy' }],
  sim: 'campus-swing',
  tryIt: 'Pull the swing back to the 0.80 m mark and let go. The speed gate reads the rider the first time it passes. Slide the gate to another place and let go from the same height again, to find where the rider is moving fastest.',
  explain: [
    'When you pull the swing back you raise the rider, and energy is transferred to the gravitational potential store. For a 40 kg rider raised 0.80 m, the energy in this store increases by Ep = mgh = 40 kg × 10 N/kg × 0.80 m = 320 J.',
    'At the top of the swing the rider is at rest for a moment: the gravitational potential store is greatest and the kinetic store is empty. On the way down, energy is transferred from the gravitational potential store to the kinetic store, so the rider speeds up.',
    'At the lowest point the gravitational potential store is at its least and the kinetic store, Ek = ½mv², is greatest. So the speed is greatest at the lowest point. On the way up the other side, energy is transferred back to the gravitational potential store and the rider slows down.',
    'Friction and air resistance transfer some energy to the surroundings, so each swing is a little lower than the one before. Energy is conserved: the three bars always add up to the energy you gave the swing.',
  ],
  diagram: 'campus-swing.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A 40 kg child on a swing is raised 0.80 m above the lowest point. How much energy is transferred to the gravitational potential store? Take g = 10 N/kg.',
      answer: 320,
      tolerance: 0.5,
      unit: 'J',
      feedback: 'Ep = mgh = 40 kg × 10 N/kg × 0.80 m = 320 J.',
    },
    {
      kind: 'mcq',
      prompt: 'Where is a child on a swing moving fastest, and why?',
      options: [
        'At the highest point, because the gravitational potential store is greatest there',
        'At the lowest point, because the kinetic store is greatest there',
        'Halfway down, because the two stores hold the same amount of energy there',
        'Nowhere: the speed is the same all the way, because energy is conserved',
      ],
      answer: 1,
      feedback: 'On the way down, energy is transferred from the gravitational potential store to the kinetic store. At the lowest point the kinetic store is greatest, so the speed is greatest there. Energy is conserved, but it moves between stores, so the speed keeps changing.',
    },
  ],
};
