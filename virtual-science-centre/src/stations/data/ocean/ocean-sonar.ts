// Sonar, in the submarine's cabin (hall 3, station 11 of the build brief). The wording follows the brief.
// The student times the echo by hand, so the station is honest about what a hand can do: a time is taken to
// 0.1 s, a stop within a few tenths of a second of the echo is accepted, and the result says how far out
// such a time can be.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const SONAR = {
  /** speed of sound in seawater, in m/s (the brief's figure) */
  speed: 1500,
  /**
   * How deep the seabed lies under the dive platform, in metres. The helm's deepest stop, the vent field, is at
   * 2000 m, where the cabin hovers a few metres above the seabed: far less than a hand-timed echo can show.
   */
  seabed: 2000,
  /** a stop of the watch counts if it comes no more than this long before the echo, or this long after, in seconds */
  early: 0.2,
  late: 0.3,
  /** what a time taken by hand is good to, in seconds */
  hand: 0.2,
  /** the working is accepted within this many metres of speed × time ÷ 2 */
  working: 30,
  /** the second reading must be taken at least this many metres deeper or shallower than the first */
  apart: 150,
  /** nearer the seabed than this the echo comes back too soon to time by hand, in metres */
  nearest: 150,
  /** the depth dial: its clicks, its top, and how far one turn of the wheel takes it, in metres */
  dialStep: 10,
  dialMax: 4000,
  perTurn: 500,
  /** the station's own dive buttons go down and up by this much, and no deeper than the second figure, in metres */
  diveStep: 200,
  deepest: 1800,
} as const;

export const station: Station = {
  id: 'ocean-sonar',
  hall: 'ocean',
  number: 11,
  title: 'How does the submarine tell how deep the seabed is?',
  position: ringOf(ANCHORS['ocean-sonar']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: echoes and ultrasound' }],
  sim: 'ocean-sonar',
  tryIt: 'Dive, so that the sonar head under the keel is in the water. Strike the ping key and stop the watch the moment the echo comes back. Work out how far below the seabed is, set the depth dial and log it. Then measure again from a deeper stop.',
  explain: [
    'Sonar sends a pulse of sound down through the water. The pulse is reflected by the seabed and comes back as an echo, and the sonar times how long this takes.',
    'In that time the sound has travelled down to the seabed and back up again, which is twice the distance to the seabed. So distance = speed × time ÷ 2.',
    'Sound travels at about 1500 m/s in seawater. An echo that comes back after 4.0 s means the seabed is 1500 m/s × 4.0 s ÷ 2 = 3000 m away.',
    'Many sonars use ultrasound: sound with a frequency above 20 kHz, which is too high for people to hear. The console in the cabin plays a ping and its echo so that you can time them. A time taken by hand is only good to about 0.2 s, and an error of 0.2 s in the time changes the answer by 1500 m/s × 0.2 s ÷ 2 = 150 m.',
  ],
  diagram: 'ocean-sonar.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A sonar pulse is sent straight down from the submarine. Its echo comes back after 4.0 s. Sound travels at 1500 m/s in seawater. How far below the submarine is the seabed, in metres?',
      answer: 3000,
      tolerance: 30,
      unit: 'm',
      feedback: 'Distance = speed × time ÷ 2 = 1500 m/s × 4.0 s ÷ 2 = 3000 m. In 4.0 s the sound travels 6000 m, but that is down to the seabed and back, so the seabed is half as far away.',
    },
    {
      kind: 'mcq',
      prompt: 'A student works out 1500 m/s × 4.0 s = 6000 m and says the seabed is 6000 m below. What has the student really found?',
      options: [
        'The distance the sound travelled, down to the seabed and back: twice the distance to the seabed',
        'The distance to the seabed: the student is right',
        'Half the distance to the seabed',
        'The speed of the echo on its way back',
      ],
      answer: 0,
      feedback: 'Speed × time gives the whole distance the sound travelled in 4.0 s. The pulse went down to the seabed and its echo came back, so 6000 m is twice the distance to the seabed. Dividing by 2 gives 3000 m.',
    },
  ],
};
