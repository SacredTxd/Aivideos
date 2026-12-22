// Launch pad, station 1: Lift-off. Wording and numbers follow section 6 of the build brief.
//
// One point is modelled more fully than the brief states it. The brief says "as fuel burns the mass falls,
// so the same thrust gives a larger acceleration (a = F/m)". As the mass falls the weight falls too, so the
// resultant force (thrust - weight) grows as well. The station keeps the brief's meaning and shows both.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const LIFT_OFF = {
  /** mass of the rocket on the pad, in kilograms (from the brief) */
  mass: 500_000,
  /** thrust with the lever fully forward, in newtons (from the brief) */
  fullThrust: 7_500_000,
  /** the lever moves the thrust in steps of this many newtons */
  thrustStep: 500_000,
  /** gravitational field strength, in N/kg, taken as constant over the short climb the station shows */
  g: 10,
  /**
   * Speed of the exhaust gas leaving the engines, in m/s. It sets how fast the fuel burns:
   * fuel burnt each second = thrust ÷ exhaust speed, so 2500 kg/s at full thrust.
   */
  exhaustSpeed: 3000,
  /** fuel and oxidiser on board at lift-off, in kilograms; the engines stop when it is used up */
  propellant: 300_000,
  /** the acceleration the student watches for, in m/s² */
  goal: 6,
} as const;

export const station: Station = {
  id: 'rocket-lift-off',
  hall: 'rocket',
  number: 1,
  title: 'Why does the rocket rise slowly at first, then faster and faster?',
  position: ringOf(ANCHORS['rocket-lift-off']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: resultant force, F = ma' }],
  sim: 'rocket-lift-off',
  tryIt: 'Push the thrust lever up until the rocket leaves its launch table. Then hold full thrust and watch the graph until the acceleration reaches 6 m/s².',
  explain: [
    'The weight of the rocket is the gravitational force on it: W = mg = 500\u00a0000 kg × 10 N/kg = 5\u00a0000\u00a0000 N, acting downwards. The engines give an upward force called thrust. While the thrust is less than the weight, the launch table holds the rocket up and it does not move.',
    'When the thrust exceeds the weight, there is an upward resultant force: resultant force = thrust − weight = 7\u00a0500\u00a0000 N − 5\u00a0000\u00a0000 N = 2\u00a0500\u00a0000 N.',
    'A resultant force makes the rocket accelerate: a = F ÷ m = 2\u00a0500\u00a0000 N ÷ 500\u00a0000 kg = 5 m/s². The rocket starts from rest and its speed increases every second, so it rises slowly at first and then faster.',
    'As the fuel burns, the mass of the rocket falls. Its weight falls too, so the same thrust gives a larger resultant force on a smaller mass. The acceleration (a = F/m) increases, as the graph showed, and the rocket rises faster and faster.',
  ],
  diagram: 'rocket-lift-off.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A rocket has a mass of 500\u00a0000 kg. Its engines give a thrust of 7\u00a0500\u00a0000 N. Take g = 10 N/kg. What is its acceleration at lift-off?',
      answer: 5,
      tolerance: 0.05,
      unit: 'm/s²',
      feedback: 'Weight = mg = 500\u00a0000 kg × 10 N/kg = 5\u00a0000\u00a0000 N. Resultant force = thrust − weight = 7\u00a0500\u00a0000 N − 5\u00a0000\u00a0000 N = 2\u00a0500\u00a0000 N upwards. Acceleration = F ÷ m = 2\u00a0500\u00a0000 N ÷ 500\u00a0000 kg = 5 m/s².',
    },
    {
      kind: 'mcq',
      prompt: 'The thrust stays the same during the climb. Why does the acceleration of the rocket increase?',
      options: [
        'Fuel burns, so the mass falls: the same thrust gives a larger acceleration',
        'The engines push harder against the air as the rocket speeds up',
        'The weight of the rocket increases as it climbs',
        'A moving object needs less force to keep accelerating',
      ],
      answer: 0,
      feedback: 'Burning fuel leaves the rocket, so its mass falls. Its weight falls with it, so the resultant force (thrust − weight) gets larger while the mass gets smaller. Since a = F/m, the acceleration increases.',
    },
  ],
};
