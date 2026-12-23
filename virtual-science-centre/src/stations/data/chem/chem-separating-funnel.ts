// The separating funnel, on an island bench of the laboratory (Chemistry works, station 11). The student hangs the
// funnel in its ring, lets oil and water settle, takes the stopper out, runs the lower layer off, shuts the tap just
// as the boundary reaches it, and pours the upper layer out of the top.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const SEPARATE = {
  /** cm³ in the funnel, and densities in g/cm³ */
  water: 60,
  oil: 40,
  rho: { water: 1.0, oil: 0.92 },
  /** seconds the layers take to separate, and cm³/s with the tap fully open (model values, speeded up) */
  settle: 4.5,
  flow: 13,
  /** cm³ that run out with the stopper in before the flow stops (model value) */
  starve: 2,
  /** the tap is shut in time with no more than this much water left, and too late once this much oil is lost, in cm³ */
  left: 2,
  lost: 1,
} as const;

export const station: Station = {
  id: 'chem-separating-funnel',
  hall: 'chem',
  number: 11,
  title: 'How do you separate oil and water?',
  position: ringOf(ANCHORS['chem-separating-funnel']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: use of a separating funnel for immiscible liquids of different densities' }],
  sim: 'chem-separating-funnel',
  tryIt: 'Goggles on. Hang the funnel in the ring and put a beaker under it. Wait for two layers, then turn the tap to run off the lower one. Shut the tap just as the boundary reaches it, and pour the upper layer out of the top.',
  explain: [
    'Oil and water are immiscible: they do not dissolve in each other. Left to stand, they form two layers. The denser liquid is at the bottom. Water has a density of 1.00 g/cm³ and this oil has a density of 0.92 g/cm³, so the oil floats on the water.',
    'The tap lets the lower layer run out first. The stopper must come out before the tap is opened. With the stopper in, no air can enter as the liquid leaves. The pressure above the liquid falls, and the flow soon stops.',
    'The tap is turned down as the boundary comes near it, and shut just as the boundary reaches it. The oil is then poured out of the top into a clean beaker. If it went through the tap, it would pick up the water that still wets the tap and the stem.',
    'A separating funnel works only for immiscible liquids. Ethanol and water mix completely, so they need fractional distillation. The density of a liquid is its mass divided by its volume. (The settling and the flow are speeded up here. A real oil and water mixture can take many minutes to separate fully.)',
  ],
  diagram: 'chem-separating-funnel.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A student collects 45 cm³ of an oil from a separating funnel. Its mass is 40.5 g. What is the density of the oil, in g/cm³?',
      answer: 0.9,
      tolerance: 0.005,
      unit: 'g/cm³',
      feedback: 'Density is mass divided by volume: 40.5 ÷ 45 = 0.90 g/cm³. This is less than the 1.00 g/cm³ of water, so the oil was the upper layer.',
    },
    {
      kind: 'mcq',
      prompt: 'Liquid X does not mix with water. Its density is 1.3 g/cm³. A mixture of X and water has settled in a separating funnel. Which liquid runs out first when the tap is opened, and why?',
      options: [
        'Water, because water is always the lower layer',
        'Water, because it flows more easily than X',
        'Both together, because the tap mixes them again',
        'X, because it is denser than water and forms the lower layer',
      ],
      answer: 3,
      feedback: 'The denser liquid is at the bottom. X has a density of 1.3 g/cm³ and water has 1.00 g/cm³, so X is the lower layer here. Water is the lower layer only when the other liquid is less dense than water, as oil is.',
    },
  ],
};
