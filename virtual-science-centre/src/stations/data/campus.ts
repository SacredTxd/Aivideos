// Outdoor campus stations. The wording and numbers follow section 17 of the build brief, which is a draft
// until the owner has checked the science. Do not change them without asking.
import type { Station } from '../types';

export const SEESAW = {
  /** weight of the crate the student pushes, on the anticlockwise (west) side */
  heavyN: 300,
  /** weight of the fixed crate, on the clockwise (east) side */
  lightN: 150,
  /** where the light crate is fixed, in metres from the pivot */
  lightDistance: 2.0,
  /** where the heavy crate starts, and the limits it can be pushed between */
  heavyStart: 2.0,
  heavyMin: 0.4,
  heavyMax: 2.2,
  /** the crate snaps to marks this far apart */
  step: 0.1,
} as const;

export const campusStations: Station[] = [
  {
    id: 'campus-seesaw',
    hall: 'campus',
    number: 1,
    title: 'How can a light load balance a heavy one?',
    position: [10.4, 0, 14.6],
    syllabus: [{ subject: 'Physics', code: 'K323', topic: 4, note: 'Turning effects of forces: principle of moments' }],
    sim: 'seesaw',
    tryIt: 'Push the 300 N crate along the beam until it balances the 150 N crate fixed 2.0 m from the pivot.',
    explain: [
      'The moment of a force is its turning effect. Moment of a force = force × perpendicular distance from the pivot. Its unit is the newton metre (N m).',
      'The 150 N crate is 2.0 m from the pivot, so its clockwise moment is 150 N × 2.0 m = 300 N m.',
      'The beam balances when the total clockwise moment equals the total anticlockwise moment about the pivot. This is the principle of moments.',
      'At 1.0 m the 300 N crate has an anticlockwise moment of 300 N × 1.0 m = 300 N m. A light load balances a heavy one by being further from the pivot.',
    ],
    diagram: 'seesaw-moments.svg',
    checks: [
      {
        kind: 'number',
        prompt: 'A 200 N crate rests 1.5 m from the pivot. What is its moment about the pivot?',
        answer: 300,
        tolerance: 0.5,
        unit: 'N m',
        feedback: 'Moment = force × perpendicular distance from the pivot = 200 N × 1.5 m = 300 N m.',
      },
      {
        kind: 'mcq',
        prompt: 'A 100 N load is 3.0 m from the pivot. Where must a 600 N load go on the other side to balance the beam?',
        options: ['0.5 m from the pivot', '2.0 m from the pivot', '3.0 m from the pivot', '18 m from the pivot'],
        answer: 0,
        feedback: 'Clockwise moment = anticlockwise moment, so 100 N × 3.0 m = 600 N × d. d = 300 N m ÷ 600 N = 0.5 m.',
      },
    ],
  },
];
