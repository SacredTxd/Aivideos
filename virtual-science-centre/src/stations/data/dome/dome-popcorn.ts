// The popcorn box: the largest volume and the least card, with differentiation. Mathematics is here as enrichment: stationary points
// by differentiation are in the O-Level Additional Mathematics syllabus (K341, C1) and in H2 Mathematics (9758, topic 5.1).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/dome/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'dome-popcorn',
  hall: 'dome',
  number: 1,
  title: 'How do you fold the box that holds the most popcorn?',
  position: ringOf(ANCHORS['dome-popcorn']),
  syllabus: [{ subject: 'Mathematics', note: 'Additional Mathematics: maximum and minimum by differentiation. The box with the least card is A-Level' }],
  sim: 'dome-popcorn',
  tryIt: 'Squares are cut from the corners of a card, and its sides are folded up. Choose how large the squares are, fold the box and see how much it holds. There are five sheets in a pack, so look at your earlier boxes on the screen before you cut the next one.',
  explain: [
    'Small squares give a wide box with low sides. Large squares give high sides, but hardly any base is left. Somewhere between them is the box that holds the most.',
    'Call the side of the squares x. From a card of 30 cm by 30 cm the box is (30 − 2x) cm long and wide and x cm high, so its volume is V = x(30 − 2x)² = 4x³ − 120x² + 900x.',
    'At the highest point of the curve the tangent is level, so the gradient is 0. The gradient is dV/dx = 12x² − 240x + 900 = 12(x − 5)(x − 15). It is 0 at x = 5 and at x = 15. With x = 15 nothing is left of the base, so the answer is x = 5: a box of 20 cm by 20 cm by 5 cm, which holds 2000 cm³.',
    'To be sure that it is a maximum, take the second derivative: d²V/dx² = 24x − 240. At x = 5 it is −120. It is negative, so the curve bends downwards there, and x = 5 gives a maximum.',
  ],
  further: [
    'The card of 48 cm by 30 cm works the same way: V = x(48 − 2x)(30 − 2x) = 4x³ − 156x² + 1440x, and dV/dx = 12x² − 312x + 1440 = 12(x − 6)(x − 20). Only x = 6 fits on the card, as 2x must be less than 30. The box is 36 cm by 18 cm by 6 cm and holds 3888 cm³.',
    'A shop asks the other question: which box for 4000 cm³ needs the least card? Call the side of the square base x and the height h. There are two unknowns and one condition, x²h = 4000, so h = 4000/x². The card is A = x² + 4xh = x² + 16 000/x.',
    'Then dA/dx = 2x − 16 000/x². It is 0 when x³ = 8000, so x = 20 and h = 10, and A = 1200 cm². The second derivative, 2 + 32 000/x³, is positive for every positive x, so this is a minimum. The best open box is half as high as it is wide, whatever volume it has to hold.',
  ],
  diagram: 'dome-popcorn.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Squares of side x cm are cut from the corners of a card of 12 cm by 12 cm, so V = x(12 − 2x)² and dV/dx = 12(x − 2)(x − 6). What is the largest volume, in cm³?',
      answer: 128,
      tolerance: 0,
      unit: 'cm³',
      feedback: 'dV/dx is 0 at x = 2 and at x = 6, but at x = 6 no base is left. So x = 2, and V = 2 × (12 − 4)² = 2 × 64 = 128 cm³.',
    },
    {
      kind: 'mcq',
      prompt: 'At a point on a curve dy/dx = 0 and d²y/dx² = 5. What kind of point is it?',
      options: ['A maximum', 'A point where the curve crosses the x-axis', 'A minimum', 'It cannot be told'],
      answer: 2,
      feedback: 'dy/dx = 0 means that the tangent is level. d²y/dx² is positive, so the gradient is growing: it goes from negative through 0 to positive. The curve comes down, turns and goes up again, which is a minimum.',
    },
  ],
};
