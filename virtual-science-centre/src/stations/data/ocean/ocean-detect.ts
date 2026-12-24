// Sonar detection, at the west end of the dive platform's north arm (hall 3, station 13; asked for by the owner for
// version 4). Station 11 times the echo of the seabed straight down. This one looks round: the student turns the sonar
// head, pings, and works out in which direction something lies, how far off it is and what it might be.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export type ContactId = 'wreck' | 'shoal' | 'whale';

export const DETECT = {
  /** speed of sound in seawater, in m/s: the figure station 11 uses */
  speed: 1500,
  /** everything out there lies between these two ranges, in metres; the second is the edge of the screen, where the console stops listening */
  nearest: 150,
  farthest: 1200,
  /**
   * The head's bearing in degrees: 0 is north, 90 east, 180 south, 270 west. It turns between two stops, over the open
   * sea; the shore lies behind it. `step` is what one press of a button turns it, `perTurn` one turn of the hand wheel.
   */
  head: { from: 210, to: 330, start: 270, step: 5, perTurn: 60 },
  /** the beam reaches this many degrees to each side of where the head points */
  halfBeam: 6,
  /** the range ring: its clicks, its farthest setting and what one turn of its wheel does, in metres */
  ring: { step: 10, max: 1200, perTurn: 400 },
  /** a range is accepted within this many metres of speed × time ÷ 2 */
  within: 10,
  /** one ping comes this many minutes after the last, so that a thing that swims has time to move */
  minutes: 1,
} as const;

/** where a thing lies as seen from the sonar head: degrees and metres */
export interface Fix {
  bearing: number;
  range: number;
}

/**
 * What is out there. Every range is chosen to give an echo time in whole hundredths of a second. The wreck and the
 * shoal stay where they are. The whale is at the next place at every ping, and swims round the same places again.
 */
export const CONTACTS: Record<ContactId, readonly Fix[]> = {
  wreck: [{ bearing: 318, range: 900 }],
  shoal: [{ bearing: 290, range: 450 }],
  whale: [
    { bearing: 222, range: 480 },
    { bearing: 225, range: 570 },
    { bearing: 228, range: 660 },
    { bearing: 231, range: 750 },
    { bearing: 233, range: 840 },
    { bearing: 235, range: 750 },
    { bearing: 232, range: 660 },
    { bearing: 227, range: 570 },
  ],
};

export const station: Station = {
  id: 'ocean-detect',
  hall: 'ocean',
  number: 13,
  title: 'What is out there in the sea, and how can sound find it?',
  position: ringOf(ANCHORS['ocean-detect']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: echoes and ultrasound' }],
  sim: 'ocean-detect',
  tryIt: 'Turn the brass wheel to point the sonar head, then strike the ping key. If an echo comes back, ping again to see whether the thing has moved. Work out its range, turn the range ring to it and log what it might be. Find three things.',
  explain: [
    'The sonar head sends a pulse of sound out in a narrow beam. It only finds what it points at, so you have to sweep. The direction the head points when an echo comes back is the bearing of the object, in degrees clockwise from north: 270° is west.',
    'The echo time gives the range. The sound goes out and back, so range = speed × time ÷ 2. For an echo after 0.60 s in seawater, that is 1500 m/s × 0.60 s ÷ 2 = 450 m.',
    'What comes back depends on the object. A large, hard surface, such as rock or the steel hull of a wreck, reflects much of the sound, so its echo is strong. Soft mud reflects less than rock. A shoal of fish usually gives a weaker, spread-out, flickering echo, and most of it comes from the gas-filled swim bladders inside the fish. Something that swims may be at another bearing or range when you ping again. These are clues, not proof.',
    'Many sonars use ultrasound, with a frequency above 20 kHz, which is too high for people to hear. This console plays a ping that you can hear. Loud sonar can disturb whales.',
  ],
  diagram: 'ocean-detect.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A fishing boat’s sonar points to one side and pings. An echo comes back after 0.80 s. Sound travels at 1500 m/s in seawater. How far away is the object, in metres?',
      answer: 600,
      tolerance: 5,
      unit: 'm',
      feedback: 'Range = speed × time ÷ 2 = 1500 m/s × 0.80 s ÷ 2 = 600 m. The sound travelled 1200 m in that time: 600 m out to the object and 600 m back.',
    },
    {
      kind: 'mcq',
      prompt: 'An echo is weak, spread out and flickering, and the next ping finds it in the same place. What has the sonar most likely found?',
      options: [
        'A shoal of fish',
        'The steel hull of a wreck',
        'A large rock',
        'One whale swimming away',
      ],
      answer: 0,
      feedback: 'A shoal is many small reflectors spread through the water, so its echo is usually weaker, spread out and flickering. Steel and rock are large, hard surfaces and give a strong echo. A whale that swims away would be further off at the next ping.',
    },
  ],
};
