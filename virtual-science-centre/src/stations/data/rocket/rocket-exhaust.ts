// Launch pad, station 2: Exhaust. Wording follows section 6 of the build brief. The brief gives no check
// questions and no numbers for this row: the model's mass, the force and the checks below were written for
// the exhibit and are worked in tests/unit/stations/rocket-exhaust.test.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const EXHAUST = {
  /** mass of the model rocket with its gas bottle, in kilograms */
  mass: 0.4,
  /** the force of the gas on the model while its valve is open, in newtons: the same size as the force of the model on the gas */
  force: 0.2,
  /** the gas leaves the nozzle at this speed, in m/s, and at this rate, in kg/s: 0.001 kg/s × 200 m/s = 0.2 N */
  gasSpeed: 200,
  gasRate: 0.001,
  /** distance between the two light gates, in metres */
  gates: 1,
  /** air pressure in the chamber before any pumping, in kilopascals */
  atmosphere: 100,
  /** one turn of the pump's wheel leaves this fraction of the air that was in the chamber */
  stroke: 2 / 3,
  /** the least air a hand pump like this can leave, as a fraction of what was there at the start */
  floor: 0.01,
  /** with this fraction of the air left, or less, the chamber counts as pumped out */
  pumpedOut: 0.05,
  /** with this fraction of the air or more, a run counts as a run in air */
  full: 0.95,
} as const;

export const station: Station = {
  id: 'rocket-exhaust',
  hall: 'rocket',
  number: 2,
  title: 'What pushes the rocket up when there is no air to push against?',
  position: ringOf(ANCHORS['rocket-exhaust']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: "Dynamics: Newton's third law" }],
  sim: 'rocket-exhaust',
  tryIt: 'Pull the firing lever and time the model rocket along the track. Then crank the pump to take the air out of the chamber and fire it again. Compare the two accelerations.',
  explain: [
    'The rocket pushes exhaust gas backwards, and the gas pushes the rocket forwards. You saw the two arrows: the force of the rocket on the gas and the force of the gas on the rocket. They are equal in size and opposite in direction, and they act on different bodies.',
    "This is Newton's third law: if body A exerts a force on body B, then body B exerts an equal and opposite force on body A. The two forces are called an action-reaction pair. Here the pair acts between the rocket and its own gas.",
    'The air is not part of the pair, so no air is needed. With the air pumped out of the chamber, the gas still pushed the model forwards with a force of 0.2 N, and the 0.4 kg model still accelerated at 0.5 m/s² (a = F ÷ m).',
    'That is why a rocket works in space, where there is no air to push against. It carries its own gas to push on. (A real rocket engine pushes at least as hard in a vacuum as in air: a little harder, in fact.)',
  ],
  diagram: 'rocket-exhaust.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A rocket fires its engine in space. Which two forces are the action-reaction pair that drives it forwards?',
      options: [
        'The force of the rocket on the gas and the force of the gas on the rocket',
        'The force of the gas on the rocket and the weight of the rocket',
        'The force of the gas on the air and the force of the air on the rocket',
        'The force of the gas on the rocket and the resultant force on the rocket',
      ],
      answer: 0,
      feedback: "An action-reaction pair is two forces between the same two bodies: the rocket pushes the gas backwards and the gas pushes the rocket forwards with a force of the same size. The pair acts between the rocket and the gas, so no air is needed. The force of the gas and the weight both act on the rocket, so they cannot be a pair.",
    },
    {
      kind: 'number',
      prompt: 'In the chamber with the air pumped out, the 0.4 kg model pushes its gas backwards with a force of 0.2 N. Friction is small enough to ignore. What is the acceleration of the model?',
      answer: 0.5,
      tolerance: 0.02,
      unit: 'm/s²',
      feedback: "By Newton's third law the gas pushes the model forwards with a force of the same size, 0.2 N. This is the resultant force on the model, so a = F ÷ m = 0.2 N ÷ 0.4 kg = 0.5 m/s². It is the same with air in the chamber or without.",
    },
  ],
};
