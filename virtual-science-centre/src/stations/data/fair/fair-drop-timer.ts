// Drop timer, beside the drop tower (the Fun fair, station 1).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/fair/layout';
import type { Station } from '../../types';

/** The figures behind the drop timer. The simulation's model and the exhibit both read them from here. */
export const DROP = {
  /** the three heights the balls can be let go from, in metres above the landing plates */
  heights: [1.25, 3.2, 5.0],
  /** the two balls are the same size; their masses in kilograms */
  steel: 2.0,
  wood: 0.2,
  /** how far the coin and the feather fall in the tube, in metres */
  tube: 1.8,
  /** the steady speed the feather settles to in air, in m/s (its terminal velocity) */
  featherTerminal: 0.5,
  /** strokes of the hand pump that empty the tube: each takes out this share of the air the tube started with */
  strokes: 4,
  /** the times on the prediction cards, in seconds */
  cards: [0.25, 0.5, 0.64, 0.8, 1.0],
} as const;

export const station: Station = {
  id: 'fair-drop-timer',
  hall: 'fair',
  number: 1,
  title: 'Does a heavy ball fall faster than a light one?',
  position: ringOf(ANCHORS['fair-drop-timer']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 2, note: 'Kinematics: free fall, with the acceleration of free fall near the Earth taken as constant' },
    { subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: falling with and without air resistance, and terminal velocity' },
  ],
  sim: 'fair-drop-timer',
  tryIt: 'Lift the steel ball and the wooden ball into the claws, slide the carriage to a height mark and pull the lever. Time them from two heights, then predict the time from the third before you let go. Drop the coin and the feather in the tube too: once with the air in, once with the air pumped out.',
  explain: [
    'When air resistance is negligible, every object falling near the Earth has the same acceleration: the acceleration of free fall, g = 10 m/s². It does not depend on the mass. So the 2.0 kg steel ball and the 0.2 kg wooden ball, let go together from the same height, land together.',
    'The steel ball\'s weight is ten times greater (W = mg: 20 N against 2 N), but its mass is ten times greater too. So the acceleration, a = F/m, is the same for both: 20 N ÷ 2.0 kg = 10 m/s² and 2 N ÷ 0.2 kg = 10 m/s².',
    'A ball that falls from rest for a time t reaches a speed v = gt. The distance fallen is the area under its speed–time graph, a triangle: h = ½ × t × gt = ½gt². From 5.0 m: 5.0 = ½ × 10 × t², so t = 1.0 s, and it lands at v = 10 × 1.0 = 10 m/s. From 1.25 m the fall takes 0.50 s, and from 3.2 m it takes 0.80 s.',
    'Air resistance acts against the motion and increases as the speed increases. On the balls and the coin it stays small compared with their weight, so they are close to free fall. The feather has a very small weight and a large area: after a very short fall the air resistance on it is as large as its weight, the resultant force is zero, and it falls at a slow, steady speed, its terminal velocity. With the air pumped out of the tube there is no air resistance, and the feather and the coin fall together.',
  ],
  diagram: 'fair-drop-timer.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A ball is dropped from rest and falls freely for 0.80 s. What is its speed just before it lands? Take g = 10 m/s².',
      answer: 8,
      tolerance: 0.05,
      unit: 'm/s',
      feedback: 'v = gt = 10 m/s² × 0.80 s = 8.0 m/s.',
    },
    {
      kind: 'mcq',
      prompt: 'A 2.0 kg steel ball and a 0.2 kg wooden ball of the same size are dropped together from 5.0 m. Air resistance is negligible. Which lands first?',
      options: [
        'The steel ball, because its weight is greater',
        'The wooden ball, because a smaller mass is easier to accelerate',
        'They land together, because both have the same acceleration, g',
        'It depends on the height they are dropped from',
      ],
      answer: 2,
      feedback: 'With negligible air resistance, all objects in free fall have the same acceleration, g = 10 m/s². The steel ball\'s weight is ten times greater, but so is its mass, so a = F/m is the same for both and they land together.',
    },
  ],
};
