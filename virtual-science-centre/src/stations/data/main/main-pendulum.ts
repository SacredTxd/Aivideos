// The giant pendulum in the main building.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/main/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'main-pendulum',
  hall: 'main',
  number: 1,
  title: 'What sets the time of a swing?',
  position: ringOf(ANCHORS['main-pendulum']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 1, note: 'Measurement: the period of a simple pendulum' }],
  sim: 'main-pendulum',
  tryIt: 'Pull the ball aside and let it go, then time ten swings with the stop-clock. Test a heavier ball, then turn the winch to test a different string. Change only one thing at a time to find out what sets the time of a swing.',
  explain: [
    'The time for one complete swing, there and back, is called the period. For small swings the period depends on the length of the string. A ball of 5 kg, 10 kg or 20 kg on the same string takes the same time, and so does a pull of 5° or 10°.',
    'You timed ten swings and divided by 10. Your reaction time, a few tenths of a second, is then shared between ten swings, so the period is more accurate than if you time one swing. Start counting at zero as you start the clock, because the first swing ends at the count of one.',
    'With these strings, ten swings take 19.9 s for 1.00 m, 29.8 s for 2.25 m and 39.7 s for 4.00 m. The string of 4.00 m is four times as long as the string of 1.00 m, but its period is only twice as long.',
    'Beyond the syllabus: T = 2π√(l/g), where T is the period, l is the length from the clamp to the middle of the ball and g = 10 N/kg. There is no mass in this equation. It is for a small ball on a light string and for small swings. A much wider swing takes a little longer.',
  ],
  diagram: 'main-pendulum.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A student times 10 complete swings of a pendulum. The stop-watch reads 29.8 s. What is the period of the pendulum?',
      answer: 2.98,
      tolerance: 0.005,
      unit: 's',
      feedback: 'The period is the time for one complete swing: 29.8 s ÷ 10 = 2.98 s.',
    },
    {
      kind: 'mcq',
      prompt: 'A pendulum swings through a small angle. Which change makes its period longer?',
      options: ['Use a heavier ball of the same size', 'Use a longer string', 'Use a shorter string', 'Pull it aside by 5° instead of 10°'],
      answer: 1,
      feedback: 'A longer string gives a longer period. For small swings, the mass of the ball and the size of the pull make no difference that you can measure with a stop-watch.',
    },
  ],
};
