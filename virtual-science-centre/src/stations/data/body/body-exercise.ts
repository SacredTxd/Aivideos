// Body hall, station 4: the hand-crank exercise machine beside the left arm of the giant.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/**
 * The machine's model values. Pulse rates are in beats per minute, breathing rates in breaths per minute,
 * times in minutes of the machine's clock (which runs fast: `secondsPerMinute` real seconds for each minute),
 * and crank paces in turns per second. The pulse light alone keeps real time, so that it can be counted.
 */
export const EXERCISE = {
  rest: 72,
  gentle: 120,
  sprint: 168,
  breathing: { rest: 15, gentle: 25, sprint: 40 },
  /** the resting pulse is counted for this many seconds, and a count within `tolerance` beats is accepted */
  countSeconds: 15,
  tolerance: 1,
  secondsPerMinute: 3,
  /** slower than `gentlePace` is resting; `sprintPace` and faster is a sprint */
  gentlePace: 0.2,
  sprintPace: 1.2,
  /** how fast the pulse climbs during exercise, in beats per minute each minute */
  rise: 96,
  /** minutes of gentle exercise that make a fair test */
  gentleMinutes: 2,
  /** minutes of sprinting before the muscles are fatigued */
  fatigueAfter: 1.5,
  /** minutes for the pulse to come back to resting: after gentle exercise, and after a sprint to fatigue */
  gentleRecovery: 2,
  sprintRecovery: 6,
} as const;

export const station: Station = {
  id: 'body-exercise',
  hall: 'body',
  number: 4,
  title: 'Why are you still out of breath after you stop running?',
  position: ringOf(ANCHORS['body-exercise']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 6, note: 'Respiration in humans' },
    { subject: 'Biology', code: 'K325', topic: 5, note: 'Transport in humans' },
  ],
  sim: 'body-exercise',
  tryIt:
    'Find the resting pulse first: tap the green key once for every flash of the pulse light, for 15 s. Then turn the crank by hand, gently, stop, and watch the pulse recover. Then turn it as fast as you can until the muscles are fatigued, and compare the two recoveries.',
  explain: [
    'Your muscles get the energy they need from respiration. In aerobic respiration, glucose reacts with oxygen and a large amount of energy is released: glucose + oxygen → carbon dioxide + water. In symbols: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O.',
    'When you exercise, your muscles need more energy, so they respire faster. Your heart beats faster and you breathe faster and deeper. More oxygen and glucose reach the muscles, and more carbon dioxide is carried away.',
    'In a sprint the muscles need energy faster than aerobic respiration alone can release it, so they respire anaerobically as well: glucose → lactic acid. Anaerobic respiration releases only a small amount of energy from each glucose molecule. Lactic acid builds up in the muscles and causes fatigue and muscle pain.',
    'After hard exercise you go on breathing fast, and your heart goes on beating fast, even though you have stopped. The extra oxygen is used to remove the lactic acid. The amount of oxygen needed to do this is called the oxygen debt. Recovery takes longer after a sprint because the pulse has further to fall and there is lactic acid to remove. (The pulse rates, breathing rates and times on this machine are model values, and its clock is speeded up.)',
  ],
  diagram: 'body-exercise.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A student counts 21 beats of her pulse in 15 s. What is her pulse rate?',
      answer: 84,
      tolerance: 0,
      unit: 'beats per minute',
      feedback: 'There are four lots of 15 s in one minute, so pulse rate = 21 × 4 = 84 beats per minute.',
    },
    {
      kind: 'mcq',
      prompt: 'A runner finishes a hard sprint. Why does she keep breathing fast for several minutes after she stops?',
      options: [
        'Her muscles can now respire only anaerobically',
        'Extra oxygen is needed to remove the lactic acid that built up in her muscles: she is repaying the oxygen debt',
        'Her lungs have to breathe out the lactic acid as a gas',
        'Her muscles are still using energy as fast as they did in the sprint',
      ],
      answer: 1,
      feedback:
        'In the sprint her muscles also respired anaerobically, and lactic acid built up. After she stops, fast breathing and a fast heartbeat go on supplying extra oxygen to her body. It is used to remove the lactic acid, and the amount needed is the oxygen debt.',
    },
  ],
};
