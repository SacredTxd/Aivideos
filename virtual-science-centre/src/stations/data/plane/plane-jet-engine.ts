// Aviation hangar, station 5: how pushing air backwards moves the plane forwards. Wording follows row 5 of
// the build brief's table for the hangar (section 5).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const JET = {
  /** mass of the jet, in kilograms */
  mass: 60000,
  /** the most thrust the throttle gives, in kilonewtons */
  maxThrust: 50,
  /** one press of a thrust button, in kilonewtons */
  step: 5,
  /** drag = dragFactor × speed², in newtons with the speed in metres per second: 40 kN at 250 m/s */
  dragFactor: 0.64,
  /** the cruising speed to find, in metres per second, and the thrust that holds it, in kilonewtons */
  cruise: 250,
  cruiseThrust: 40,
  /** how the station starts: flying steadily, thrust and drag both 10 kN */
  startSpeed: 125,
  startThrust: 10,
  /** seconds of flight that pass in one second at the exhibit */
  clock: 60,
  /** the cruise counts once the speed is this close to 250 m/s, the forces this close to balanced (in newtons), for this many seconds of flight */
  speedTolerance: 1,
  forceTolerance: 300,
  hold: 90,
} as const;

export const station: Station = {
  id: 'plane-jet-engine',
  hall: 'plane',
  number: 5,
  title: 'How does pushing air backwards move the plane forwards?',
  position: ringOf(ANCHORS['plane-jet-engine']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: Newton’s third law, balanced and unbalanced forces' }],
  sim: 'plane-jet-engine',
  tryIt: 'Push the throttle lever forward and watch the forces on the jet and its speed. Then bring the jet to a steady cruise at 250 m/s: find the thrust that keeps its speed constant.',
  explain: [
    'The engine pushes air backwards, and the air pushes the engine forwards with an equal and opposite force. This is Newton’s third law: the two forces are equal in size, opposite in direction and act on different bodies, one on the air and one on the engine. The forward force on the engine is the thrust.',
    'Drag is the air resistance on the plane. It acts backwards and it grows as the plane flies faster. While the thrust is greater than the drag, the forces on the plane are unbalanced: there is a resultant force forwards, so the plane speeds up.',
    'At cruise, thrust balances drag, so the resultant force is zero and the plane moves at constant velocity. It needs no resultant force to keep moving.',
    'In the exhibit the jet held a steady 250 m/s only when the thrust was 40 kN, equal to the drag at that speed. With more thrust it sped up until the drag had grown to match the thrust; with less it slowed down until the drag had fallen to match.',
  ],
  diagram: 'plane-jet-engine.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Which two forces are equal and opposite because of Newton’s third law?',
      options: [
        'The thrust and the drag on the plane at cruise',
        'The force of the engine on the air and the force of the air on the engine',
        'The thrust on the plane and the weight of the plane',
        'The drag on the plane and the force of the engine on the air',
      ],
      answer: 1,
      feedback: 'A third-law pair acts on two different bodies: the engine pushes the air backwards and the air pushes the engine forwards, always with equal forces. Thrust and drag both act on the plane. They are equal only at a steady speed, when the forces on the plane are balanced.',
    },
    {
      kind: 'mcq',
      prompt: 'A jet cruises at a constant velocity with a thrust of 40 kN. How big is the drag on it?',
      options: ['Zero: there is no drag at a constant velocity', 'Less than 40 kN, or the jet could not keep moving', '40 kN', 'More than 40 kN'],
      answer: 2,
      feedback: 'Constant velocity means the resultant force is zero, so the forces are balanced: the drag backwards equals the thrust forwards, 40 kN. If the drag were smaller the jet would speed up; if it were bigger the jet would slow down.',
    },
  ],
};
