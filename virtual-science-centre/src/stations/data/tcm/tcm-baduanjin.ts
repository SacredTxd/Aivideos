// The tilting board (the Chinese medicine hall, station 4, out in the court beside the exercise class): when does a
// standing figure topple?
//
// The lengths are round figures for a grown-up. The wooden figure is half life size; the angles at which it topples
// depend only on the ratio of two lengths, so they are the same at any size.
// What is not physics, and where it comes from:
// - Reviews of trials in older adults: Frontiers in Medicine 2022 (balance better by the Berg scale, "more high-quality
//   studies are required") and Frontiers in Public Health 2025 (40 studies, "overall quality relatively low").
// - The old name of the last movement, 背后七颠百病消, says that seven drops of the heels chase illness away.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/tcm/layout';
import type { Station } from '../../types';

/** The figures behind the board, in metres for a life-size person. The model and the exhibit both read them from here. */
export const STANCE = {
  /** facing you, tilted sideways: half the width of the base and the height of the centre of gravity */
  together: { half: 0.1, height: 1.0 },
  horse: { half: 0.45, height: 0.75 },
  /** side on, tilted forwards: half the length of the base */
  flat: { half: 0.13, height: 1.0 },
  toes: { half: 0.04, height: 1.08 },
  /** the wooden figure's size compared with a person's */
  scale: 0.5,
  /** the board stops at this angle, in degrees */
  most: 40,
} as const;

export const station: Station = {
  id: 'tcm-baduanjin',
  hall: 'tcm',
  number: 4,
  title: 'Why is a wide stance harder to topple?',
  position: ringOf(ANCHORS['tcm-baduanjin']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 4, note: 'Turning effects of forces: centre of gravity and stability' }],
  sim: 'tcm-baduanjin',
  tryIt: 'Lift the red handle to tilt the board until the wooden figure topples. Then drag its feet apart into the wide horse stance of the Baduanjin exercises and tilt again. Last, turn it side on, lift its heels and see how little it takes.',
  explain: [
    'The weight of the figure acts straight down from its centre of gravity: the plumb line showed this line of action. As the board tilts, the line moves towards the lower edge of the base. While it passes inside the base, the moment of the weight about that edge holds the feet down. Once it passes outside the base, the moment turns the figure over, and it topples.',
    'It topples when tan(angle) = half the width of the base ÷ the height of the centre of gravity. For a life-size person with feet together this is 0.10 m ÷ 1.00 m = 0.10, so 5.7°. The horse stance has a wider base and a lower centre of gravity: 0.45 m ÷ 0.75 m = 0.60, so 31°. The model is half life size, but halving both lengths leaves the angle the same. It takes a bigger push to tip you sideways, too: for a weight of 600 N, the moment to overcome in the wide stance is 600 N × 0.45 m = 270 N m.',
    'Side on, it is the length of the feet that counts, so a wide stance helps mainly against tipping sideways. With the feet flat this is 0.13 m ÷ 1.00 m = 0.13, so 7.4°. On its toes the base is much shorter and the centre of gravity is higher: 0.04 m ÷ 1.08 m = 0.037, so only 2.1°. A living person stays up on tiptoe because the muscles keep bringing the centre of gravity back over the toes.',
    'Baduanjin (八段锦, "eight pieces of brocade") is a traditional set of eight slow exercises. Several use the wide horse stance, and the last is seven drops of the heels. The old names of the movements promise good health, and those claims are the tradition\'s own. What has been tested? Reviews of trials in older adults find that Baduanjin improves balance, but they rate the quality of many of the trials as low and ask for better ones.',
  ],
  diagram: 'tcm-baduanjin.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A person who weighs 600 N stands on level ground with feet together. The line of action of the weight passes 0.10 m from the edge of the base. What is the moment of the weight about that edge?',
      answer: 60,
      tolerance: 0.5,
      unit: 'N m',
      feedback: 'Moment = force × perpendicular distance from the pivot = 600 N × 0.10 m = 60 N m. In the horse stance the distance is 0.45 m, so the moment is 270 N m: a push has to turn the person against a moment 4.5 times as great.',
    },
    {
      kind: 'mcq',
      prompt: 'A tall standing fan falls over too easily. Which change makes it more stable?',
      options: ['A longer pole, with the same base', 'A narrower base of the same weight', 'A wider base, with a heavy weight low down in it', 'A heavier motor at the top'],
      answer: 2,
      feedback: 'A wider base and a lower centre of gravity both help: the fan has to be tilted further before the line of action of its weight passes outside the base. A longer pole or a heavier motor at the top raises the centre of gravity, and a narrower base brings its edge closer.',
    },
  ],
};
