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

/**
 * The student as one of the loads: a seat for them takes the place of the heavy crate (west, anticlockwise side)
 * and sandbags take the place of the light one (east, clockwise side).
 *
 * The seat clicks into place at the numbered half-metre marks and a sandbag weighs 250 N, because then the place
 * where the sandbags balance the student is a whole number of centimetres for every whole-kilogram mass:
 * 10 N/kg × m × s ÷ (250 N × bags). Every mass from 20 kg to 150 kg can be balanced somewhere on the beam
 * (worked for each one in tests/unit/seesaw-rider.test.ts).
 */
export const SEESAW_RIDE = {
  /** mass of the person on the seat, in whole kilograms: the limits, and the value the field starts with */
  minKg: 20,
  maxKg: 150,
  startKg: 50,
  /** where the middle of the seat can be, in metres from the pivot */
  seats: [0.5, 1.0, 1.5, 2.0],
  seatStart: 1.5,
  /** mass of one sandbag, and how many there are */
  bagKg: 25,
  bags: 2,
  /** where the middle of the sandbags starts, and the limits they slide between, in metres from the pivot */
  bagStart: 2.0,
  bagMin: 0.4,
  bagMax: 2.2,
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
    tryIt: 'Push the 300 N crate along the beam until it balances the 150 N crate fixed 2.0 m from the pivot. Or sit on the seesaw and be one of the loads yourself.',
    explain: [
      'The moment of a force is its turning effect. Moment of a force = force × perpendicular distance from the pivot. Its unit is the newton metre (N m).',
      'The 150 N crate is 2.0 m from the pivot, so its clockwise moment is 150 N × 2.0 m = 300 N m.',
      'The beam balances when the total clockwise moment equals the total anticlockwise moment about the pivot. This is the principle of moments. The beam is uniform and pivoted at its middle, so its own weight acts at the pivot and has no moment about it.',
      'At 1.0 m the 300 N crate has an anticlockwise moment of 300 N × 1.0 m = 300 N m. A light load balances a heavy one by being further from the pivot. The same goes for you: the closer you sit to the pivot, the smaller the load that balances you.',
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
