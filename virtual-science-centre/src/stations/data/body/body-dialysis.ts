// Body hall, station 5: the dialysis machine outside the kidney window.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/**
 * The machine's model values. Concentrations are in made-up "units": only their sizes against each other matter.
 * `same` and `opposite` are the fraction of the difference between blood and fluid that is evened out in one
 * pass. With the two flowing the same way they can at best end equal, each half-way: 0.5. Flowing opposite
 * ways the blood always meets fresher fluid, and the model takes 0.9.
 */
export const DIALYSIS = {
  blood: { urea: 30, glucose: 5, salts: 12 },
  healthy: { glucose: 5, salts: 10 },
  same: 0.5,
  opposite: 0.9,
  /** turns of the pump wheel that send the blood once through the tubing */
  passTurns: 2,
  /** the dialysis fluid is kept at body temperature, in °C */
  temperature: 37,
} as const;

export const station: Station = {
  id: 'body-dialysis',
  hall: 'body',
  number: 5,
  title: 'How can a machine do the work of a kidney?',
  position: ringOf(ANCHORS['body-dialysis']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 7, note: 'Excretion in humans' }],
  sim: 'body-dialysis',
  tryIt:
    'Join the red line and the blue line to the ports on the model arm. Lift a bottle of dialysis fluid into the holder and turn the pump wheel to send the blood through the tubing. Try all three bottles, throw the lever to change the direction of the fluid, and tap each lane of the magnified panel.',
  explain: [
    'Your kidneys remove urea, excess water and excess mineral salts from the blood. They leave the body as urine. Removing waste substances that the body has made is called excretion. If the kidneys fail, urea builds up in the blood, and too much of it is harmful.',
    'In a dialysis machine the blood is pumped through tubing whose wall is a partially permeable membrane. The tubing lies in dialysis fluid. Small molecules such as urea, glucose and mineral salts can pass through the membrane. Blood cells and large protein molecules cannot, so they stay in the blood.',
    'The dialysis fluid has the same concentrations of glucose and mineral salts as healthy blood, and no urea. So urea diffuses out of the blood, down its concentration gradient, and so do excess mineral salts. There is no net movement of glucose, so the blood keeps its glucose.',
    'The fluid flows in the opposite direction to the blood. This keeps a concentration gradient along the whole length of the tubing, so more urea diffuses out. The tubing is long, narrow and coiled, which gives a large surface area for diffusion. The fluid is kept at body temperature so that the blood is not cooled, and it is always replaced with fresh fluid so that urea does not build up in it. (The units and percentages on this machine are model values. A real machine also removes excess water, which this model leaves out.)',
  ],
  diagram: 'body-dialysis.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Blood enters a dialysis machine with 40 units of urea. It goes back to the arm with 6 units. What percentage of the urea was removed?',
      answer: 85,
      tolerance: 0.5,
      unit: '%',
      feedback: 'Urea removed = 40 − 6 = 34 units. As a percentage of what came in: 34 ÷ 40 × 100 = 85 %.',
    },
    {
      kind: 'mcq',
      prompt: 'Glucose molecules are small enough to pass through the membrane. Why does the blood not lose its glucose in the machine?',
      options: [
        'Glucose molecules are too large to pass through the membrane',
        'The dialysis fluid has the same concentration of glucose as healthy blood, so there is no net movement of glucose',
        'The pump pushes the glucose back into the blood',
        'The dialysis fluid contains no glucose at all',
      ],
      answer: 1,
      feedback:
        'Net diffusion needs a concentration gradient. The dialysis fluid holds as much glucose as healthy blood, so there is no gradient and no net movement of glucose. A fluid with no glucose would be harmful: glucose would diffuse out of the blood.',
    },
  ],
};
