// Aviation hangar, station 6: the seatbelt sign. Wording follows row 6 of the build brief's table for the
// hangar (section 5): inertia, and the belt providing the resultant force, F = ma.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const BELT = {
  /** the three crash dummies, in kilograms */
  masses: [40, 60, 80],
  /** the brake lever's notches: the deceleration of the seat, in m/s² */
  brakes: [1, 2, 3, 4, 5],
  /** the notch the lever starts in (2 m/s²) */
  startNotch: 1,
  /** speed of the sled when the brakes come on, in m/s */
  speed: 1.6,
  /** metres over which the launcher brings the sled up to speed, and metres it then rolls at a steady speed */
  launch: 0.25,
  roll: 0.25,
  /** metres from an unbelted dummy's knees to the padded seat in front */
  gap: 0.22,
  /** the run is shown at half speed, so the eye can follow it */
  slow: 0.5,
  /** seconds (of the run's own time) the sled rests at the end, and takes to roll back */
  hold: 0.6,
  back: 0.5,
  /** belt forces the rig can ask the student to make, in newtons: the first one not yet measured is the target */
  targets: [240, 160, 120, 80, 320, 300, 200, 400],
} as const;

export const station: Station = {
  id: 'plane-seatbelt',
  hall: 'plane',
  number: 6,
  title: 'Why do you lurch forward when the plane brakes on the runway?',
  position: ringOf(ANCHORS['plane-seatbelt']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: mass as inertia, resultant force, F = ma' }],
  sim: 'plane-seatbelt',
  tryIt: 'Lift a crash dummy onto the seat and press the green button to send the seat down the rail with the belt undone. Then fasten the belt, and find out how the force from the belt changes with the mass of the dummy and with how hard the brakes are set.',
  explain: [
    'When the plane brakes on the runway, forces act on the plane to slow it down. Your body has inertia: it keeps moving at the same velocity unless a resultant force acts on it. This is Newton’s first law.',
    'So while the plane and its seats slow down, your body keeps moving forward at the speed it had. It feels as if you are thrown forward, but no force pushes you forward: the seat has slowed down and you have not. On the rig, a dummy with no belt keeps its speed while the seat slows, and slides into the seat in front.',
    'A fastened seatbelt pulls backwards on you. It provides the resultant force that slows you down together with the plane: resultant force = mass × acceleration, F = ma. A larger mass needs a larger force for the same deceleration, and harder braking needs a larger force for the same mass.',
    'On the rig, a 40 kg dummy slowing at 2 m/s² needs 40 × 2 = 80 N from the belt. The force arrow points backwards, opposite to the motion, because the dummy is slowing down. The rig’s seat is smooth, so the belt provides the whole force; on a real seat, friction provides part of it.',
  ],
  diagram: 'plane-seatbelt.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A passenger of mass 60 kg sits in a plane that brakes on the runway with a deceleration of 3 m/s². What resultant force is needed to slow the passenger down with the plane?',
      answer: 180,
      tolerance: 0.5,
      unit: 'N',
      feedback: 'F = ma = 60 kg × 3 m/s² = 180 N. The seatbelt provides this resultant force. It acts backwards on the passenger, opposite to the motion.',
    },
    {
      kind: 'mcq',
      prompt: 'The plane brakes, and a passenger whose belt is not fastened slides forward off a smooth seat. Why?',
      options: [
        'The braking pushes the passenger towards the front of the plane',
        'The passenger has inertia: with no resultant force on them, they keep moving at the same velocity while the seat slows down',
        'The passenger’s weight becomes larger while the plane slows down',
        'The air in the cabin keeps moving and carries the passenger forward',
      ],
      answer: 1,
      feedback: 'No force pushes the passenger forward. The forces that slow the plane act on the plane and its seats. With the belt undone and a smooth seat, no resultant force acts on the passenger, so they keep moving at the velocity they had (Newton’s first law) while the seat slows down under them.',
    },
  ],
};
