// Graphs and what each number in their equations does, flown by a drone on the flying field (station 2). Mathematics is here
// as enrichment: y = a(x − h)² + k and y = a sin bx + c are in the O-Level Additional Mathematics syllabus (K341, A1 and G1),
// the transformations of any graph y = f(x) in H2 Mathematics (9758, topic 1.2).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/sky/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'sky-curves',
  hall: 'sky',
  number: 2,
  title: 'What does each number in an equation do to its graph?',
  position: ringOf(ANCHORS['sky-curves']),
  syllabus: [{ subject: 'Mathematics', note: 'Additional Mathematics: y = a(x − h)² + k and y = a sin bx + c. Transformations of any graph are A-Level' }],
  sim: 'sky-curves',
  tryIt: 'Move the sliders until the graph goes through all the rings, then let the drone fly along it. Try one number at a time: which one moves the graph sideways, which one lifts it, and which one bends it?',
  explain: [
    'A quadratic written as y = a(x − h)² + k shows its turning point at once: it is (h, k). The square is never negative. So for a positive a the smallest value of y is k, and it comes where x = h. For a negative a the graph opens downwards, and k is the largest value. The further a is from 0, the steeper the curve.',
    'Every quadratic can be brought into this form by completing the square. For y = 0.5x² − 5x + 14.5 take out the 0.5 and half the 10: y = 0.5(x − 5)² + 2. That is the curve through the first three rings, with its lowest point at (5, 2).',
    'In y = a sin bx + c the line y = c runs through the middle of the wave. The amplitude, the distance from this line to the top, is a (without its sign). One wave takes 2π ÷ b along the x-axis: this is the period. So y = 3 sin x + 5 swings between 2 and 8 and repeats every 2π = 6.28, with its first top at x = π/2.',
    'If a is negative, the sine curve is upside down and begins by going down. A larger b squeezes more waves into the same width. For y = −2 sin 2x + 6 the period is only 2π ÷ 2 = 3.14.',
  ],
  further: [
    'The same rules move any graph y = f(x). In y = a f(b(x − h)) + k the numbers outside f work on y: a stretches the graph parallel to the y-axis by the factor a (and turns it over if a is negative), and k moves it up. The numbers inside f work on x, and the other way round from what one expects: b stretches it parallel to the x-axis by the factor 1/b, and x − h moves it h to the right.',
    'Why the other way round? A point of y = f(x) at x = 1 is found on y = f(2x) where 2x = 1, at x = 0.5. The graph has become half as wide. The order counts too: f(2x − 6) is f(2(x − 3)), so it is first made half as wide and then moved 3 to the right. Move first, and it must be by 6.',
    'The bell curve of the third course is f(x) = e^(−x²). Its top is 1, and at x = ±1 it has fallen to e⁻¹ = 0.37. The rings at (3, 5.84) and (7, 5.84) are 2 on either side of the top, so it has been stretched to twice its width: b = 0.5. They lie 1.84 above the line y = 4, which is 0.37 of the height 5.',
  ],
  diagram: 'sky-curves.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'What is the greatest value of y for y = −2(x − 3)² + 7?',
      answer: 7,
      tolerance: 0,
      unit: '',
      feedback: 'The square is never negative, so −2(x − 3)² is never more than 0. It is 0 when x = 3, and then y = 7. The turning point is a maximum at (3, 7). The answer has no unit.',
    },
    {
      kind: 'mcq',
      prompt: 'A graph has the equation y = 4 sin 2x + 1. What are its greatest value and its period?',
      options: ['5 and π', '4 and π', '5 and 2π', '5 and 4π'],
      answer: 0,
      feedback: 'It swings 4 above and 4 below the line y = 1, so the greatest value is 5. The period is 2π ÷ 2 = π: with b = 2 there are two waves where sin x has one.',
    },
  ],
};
