// Chinese medicine hall, station 5: the pulse table beside Physician Koh.
//
// Where the facts come from (looked up in December 2026):
// - Three fingers: the middle one on guan, beside the bump at the end of the radius; the index finger on cun, towards
//   the hand; the ring finger on chi; light, medium and heavy pressure. PMC6358741; PMC4481997.
// - 28 kinds of pulse in modern textbooks; 24 in Wang Shuhe's Pulse Classic (3rd century), 27 in Li Shizhen's
//   Binhu Maixue (1564). J. Trad. Chin. Med. Sci. 2022, 10.1016/j.jtcms.2022.09.010.
// - Four to five beats to a breath is normal, fewer is slow (about under 60 a minute), more is rapid (about over
//   90 a minute): textbook tables of the pulse kinds.
// - A clinic: 60 to 100 beats per minute at rest for teenagers and adults; index and middle fingers on the thumb's
//   side of the wrist; 30 s, doubled (British Heart Foundation, Cleveland Clinic, Mayo Clinic).
// - The pulse wave goes at about 5 to 10 m/s in the large arteries, the blood at well under 1 m/s.
// - Physicians who feel the same pulse: agreement ranges from poor to good from study to study. Jacobson et al. 2019,
//   systematic review of 21 studies, PMC6864748.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/tcm/layout';
import type { Station } from '../../types';

/** The model person's numbers, and the measures of the wrist (in cm on a life-size wrist). */
export const PULSE = {
  /** beats per minute */
  rest: 72,
  stairs: 132,
  /** how much stronger the beat feels after the stairs */
  stronger: 1.45,
  /** the stopwatch runs for this many seconds */
  window: { rest: 30, stairs: 15 },
  /** a count this many beats out is accepted */
  tolerance: 1,
  /** breaths per minute at rest, for "beats to a breath" */
  breaths: 16,
  /** the traditional bounds of slow and rapid, in beats per minute */
  slow: 60,
  rapid: 90,
  /** guan: from the wrist crease towards the elbow; the artery: from the middle of the wrist towards the thumb */
  guan: 2.0,
  artery: 1.45,
  /** how near is near enough, across and along the arm; and the edge of the wrist */
  near: 0.62,
  nearAlong: 0.9,
  edge: 3.4,
  dial: { start: 60, min: 20, max: 200 },
  /** the reasons offered for the change, and which of them is right */
  reasons: [
    'The heart has to make new blood for the legs',
    'The muscles need more oxygen and glucose, so the heart beats faster',
    'The arteries squeeze the blood along faster',
  ],
  reason: 1,
} as const;

export const station: Station = {
  id: 'tcm-pulse',
  hall: 'tcm',
  number: 5,
  title: 'What can three fingers feel at the wrist?',
  position: ringOf(ANCHORS['tcm-pulse']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 5, note: 'Transport in humans: the pulse, arteries and the heart' },
    { subject: 'Biology', code: 'K325', topic: 6, note: 'Respiration in humans: why the heart beats faster in exercise' },
  ],
  sim: 'tcm-pulse',
  tryIt:
    'Lay the three fingers on the model wrist and find the place, and the pressure, where the beat is clearest. Count it against the stopwatch and turn the dial to the rate in beats per minute. Then send the wooden runner up the stairs and find the rate again.',
  explain: [
    'When the left ventricle contracts, it pushes blood into the aorta at high pressure. The elastic artery walls stretch and spring back, and this bulge runs along the arteries as a wave. That wave is the pulse. It travels several metres each second, at least ten times faster than the blood itself. You feel it best where an artery lies close to the skin over a bone, like the radial artery on the thumb side of the wrist.',
    'At rest there were 36 beats in 30 s, and 36 × 2 = 72 beats per minute. After the stairs there were 33 beats in 15 s, and 33 × 4 = 132 beats per minute. Working muscles respire faster, so they need more oxygen and glucose. The heart beats faster and pumps out more blood with each beat, so the pulse is faster and stronger.',
    'A physician of Chinese medicine lays three fingers on cun, guan and chi 寸关尺 and feels how fast, how deep, how strong and how even the pulse is. Tradition names 28 kinds of pulse. Four to five beats to one breath is called normal, under about 60 a minute slow 迟, and over about 90 a minute rapid 数. With 16 breaths a minute, 72 ÷ 16 = 4.5 beats to a breath.',
    'A clinic counts the rate, checks that the rhythm is even, and measures blood pressure with a cuff. For teenagers and adults at rest, 60 to 100 beats per minute is usual. When researchers asked several physicians to feel the same pulses, some studies found that they agreed well and others that they often did not. So the 28 kinds are a tradition and not a measurement. (The arm, its rates and its strengths are a model.)',
  ],
  diagram: 'tcm-pulse.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'At rest a student counts 35 beats in 30 s. After running up the stairs, the count is 31 beats in 15 s. By how many beats per minute has the pulse rate risen?',
      answer: 54,
      tolerance: 0,
      unit: 'beats per minute',
      feedback: 'Turn each count into a rate first. At rest: 35 × 2 = 70 beats per minute. After the stairs: 31 × 4 = 124 beats per minute. The rise is 124 − 70 = 54 beats per minute. The two counts cannot be compared directly, because they were taken over different times.',
    },
    {
      kind: 'mcq',
      prompt: 'Your fingers feel a beat at the wrist a fraction of a second after the heart contracts. What has reached them?',
      options: [
        'A wave of pressure that runs along the elastic artery wall',
        'The same blood that has just left the heart',
        'A squeeze that the artery makes by itself',
        'A signal that runs down a nerve from the brain',
      ],
      answer: 0,
      feedback: 'The contraction of the left ventricle sends a wave of pressure along the arteries, and their elastic walls bulge as it passes. The blood itself moves much more slowly, so the blood that has just left the heart takes several beats to reach the wrist. Arteries do not beat by themselves.',
    },
  ],
};
