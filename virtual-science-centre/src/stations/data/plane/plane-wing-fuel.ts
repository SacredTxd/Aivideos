// Aviation hangar, station 7: why the fuel is stored inside the long wings. Wording follows row 7 of the
// build brief's table for the hangar (section 5). The brief gives no figures for this row, so the numbers
// below are round ones chosen for the model; the exhibit and the explanation say so.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const WING = {
  /** g, in newtons per kilogram */
  g: 10,
  /** mass of the body of the model jet with everything in it except fuel, in kilograms */
  bodyMass: 36000,
  /** mass of one wing with its engine, in kilograms */
  wingMass: 5000,
  /** mass of all the fuel on board, in kilograms; all of it fits in the body tank, or half in each wing tank */
  fuelMass: 24000,
  /** where the forces on a wing act, in metres from the wing root (the pivot) */
  liftAt: 6.0,
  wingAt: 4.0,
  fuelAt: 5.0,
  /** length of a wing from root to tip, in metres */
  span: 12,
  /** the wing tank runs between these distances from the root, in metres: its middle is at fuelAt */
  tank: [1.0, 9.0],
  /** seconds the pump's buttons take to move all the fuel */
  pumpTime: 4,
  /** turns of the hand wheel that move all the fuel */
  pumpTurns: 2.5,
} as const;

export const station: Station = {
  id: 'plane-wing-fuel',
  hall: 'plane',
  number: 7,
  title: 'Why is the fuel stored inside the long wings?',
  position: ringOf(ANCHORS['plane-wing-fuel']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 4, note: 'Turning effects of forces: moment of a force, centre of gravity' }],
  sim: 'plane-wing-fuel',
  tryIt: 'Turn the pump wheel to move the fuel between the body tank and the wing tanks. Read the moment at the wing root with all the fuel in the body, then with all of it in the wings, and watch how far the wings bend.',
  explain: [
    'In flight, lift acts along the wings and pushes them up, while the body of the plane hangs between them. Each wing is bent upwards about its root, where it joins the body. The turning effect of a force is its moment: moment of a force = force × perpendicular distance from the pivot.',
    'Take the wing root as the pivot. The lift on the wing has a large moment that bends the wing upwards. The weight of the wing and the weight of any fuel inside it act downwards, so their moments about the root are in the opposite direction. The resultant moment of these forces about the root is the moment of the lift minus the moments of the weights. The joint at the root has to resist it.',
    'The fuel weighs the same wherever it is carried, so the lift needed to hold the plane up does not change. But the weight of the fuel in the wings acts downwards near where the lift acts, so it reduces the turning effect that bends the wing at its root. In the model (round figures, not those of a real jet) the moment at the root fell from 1900 kN m with all the fuel in the body to 1300 kN m with all of it in the wings, and the wings bent less.',
    'Keeping weight balanced also keeps the centre of gravity in a safe place. The wing tanks lie close to the centre of gravity of the plane and the two wings are filled equally, so the centre of gravity moves very little as the fuel is used.',
  ],
  diagram: 'plane-wing-fuel.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'The lift on one wing is 350 kN and acts 6.0 m from the wing root. The fuel in that wing weighs 100 kN and acts 5.0 m from the root. Ignoring the weight of the wing itself, what is the resultant moment about the wing root?',
      answer: 1600,
      tolerance: 1,
      unit: 'kN m',
      feedback: 'Moment of the lift = 350 kN × 6.0 m = 2100 kN m, bending the wing upwards. Moment of the weight of the fuel = 100 kN × 5.0 m = 500 kN m, in the opposite direction. Resultant moment = 2100 kN m − 500 kN m = 1600 kN m.',
    },
    {
      kind: 'mcq',
      prompt: 'The same mass of fuel can be carried in the body or in the wings. Why does the wing bend less at its root when the fuel is in the wings?',
      options: [
        'Fuel in the wings makes the plane lighter, so less lift is needed',
        'The weight of the fuel acts downwards on the wing, so its moment about the root opposes the moment of the lift',
        'Fuel in the wings pushes upwards on the wing from inside',
        'Fuel in the wings moves the pivot from the wing root to the wing tip',
      ],
      answer: 1,
      feedback: 'The total weight, and so the lift, is the same wherever the fuel is. In the wings the weight of the fuel acts downwards at a distance from the root, so it has a moment about the root in the opposite direction to the moment of the lift. The resultant moment that bends the wing is smaller.',
    },
  ],
};
