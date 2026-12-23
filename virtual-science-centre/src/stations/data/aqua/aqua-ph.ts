// The pH of the reef tank through day and night (Oceanarium, station 2). The student samples the water in the evening
// and in the morning, adds an indicator, matches the colour with a chart, and then finds a way to keep the pH steady.
// The tank stays alkaline all the time (above pH 7), so the title says that the pH falls, not that the tank is acidic.
// The ocean hall (ocean-shells) shows what carbon dioxide does to shells. Here it is about where the gas comes from,
// and why the pH goes up and down with the light.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/aqua/layout';
import type { Station } from '../../types';

export const AQUA_PH = {
  /** equilibrium constants of sea water at 25 °C and a salinity of 35, as pK values (rounded) */
  pK1: 5.847,
  pK2: 8.966,
  pKB: 8.597,
  pKW: 13.22,
  /** boron and alkalinity in mol/dm³. The alkalinity is a MODEL VALUE, inside the range reef keepers use */
  boron: 4.26e-4,
  alkalinity: 2.8e-3,
  /** dissolved carbon dioxide in balance with the air, in mol/dm³: 420 ppm × 0.0284 mol/dm³ per atmosphere */
  balance: 420e-6 * 0.0284,
  /** MODEL VALUES, in mol/dm³ per hour: what all living things give off, and what the algae take in under the lamps by
   *  day and under the small night lamp */
  respire: 2.2e-5,
  day: 4.4e-5,
  night: 2.2e-5,
  /** how fast the gas passes to or from the air, per hour: still water, and the air valve fully open (MODEL VALUES) */
  still: 0.1,
  bubbles: 8,
  /** the lamps are on from 7 am to 7 pm; the story starts at 7 pm with this pH */
  on: 7,
  off: 19,
  start: 8.2,
  /** where a reef tank is kept */
  low: 8.0,
  high: 8.4,
  /** the indicator changes from yellow to purple about this pH (cresol purple in sea water, rounded) */
  indicator: 8.0,
  /** the colours on the chart */
  chart: [7.4, 7.6, 7.8, 8.0, 8.2, 8.4, 8.6],
  /** first dissociation constant of carbon dioxide in pure water at 25 °C, for the comparison in the text */
  pureKa: 4.45e-7,
} as const;

export const station: Station = {
  id: 'aqua-ph',
  hall: 'aqua',
  number: 2,
  title: 'Why does the pH of the tank fall at night?',
  position: ringOf(ANCHORS['aqua-ph']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 5, note: 'Acid-base chemistry: pH, indicators, and carbon dioxide as an acidic oxide' },
    { subject: 'Biology', code: 'K325', topic: 10, note: 'Nutrition in plants: photosynthesis takes in carbon dioxide only in light, respiration goes on all the time' },
  ],
  enrichment: true,
  sim: 'aqua-ph',
  tryIt: 'Dip a test tube into the tank, add three drops of indicator and hold the tube against the colour chart. Turn the clock to 7 am and test again. Then keep the pH from falling at night.',
  explain: [
    'All living things in the tank respire day and night: fish, corals, algae and bacteria. Respiration gives off carbon dioxide. Some of it reacts with water: CO₂(aq) + H₂O(l) ⇌ H₂CO₃(aq) ⇌ H⁺(aq) + HCO₃⁻(aq). The more carbon dioxide is dissolved, the more H⁺ ions there are and the lower the pH.',
    'Under the lamps the algae also photosynthesise. They take in more carbon dioxide than all the living things give off, so the pH rises. In the dark photosynthesis stops and respiration goes on, so the pH falls until the lamps come on again. The tank does not become acidic: sea water at pH 7.8 is still slightly alkaline.',
    'Air bubbles help because the water holds more carbon dioxide at night than water in balance with the air. The extra gas diffuses out of the water into the bubbles. A lamp over the algae at night also works, because they then go on taking the gas in. The pH values come from a model of sea water with rounded constants.',
    'Enrichment: one step down the pH scale means ten times the concentration of H⁺ ions, so from pH 8.2 to 7.8 it becomes about 2.5 times as high. Carbonate ions in sea water take up most of the added H⁺ ions and become hydrogencarbonate ions. In pure water the same carbon dioxide would give a pH of about 5. The oceans also take in carbon dioxide from burning fuels. Since the industrial revolution the surface sea has gone from about pH 8.2 to 8.1, which is about a quarter more H⁺ ions.',
  ],
  diagram: 'aqua-ph.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why does the amount of dissolved carbon dioxide in the tank rise during the night?',
      options: [
        'Fish, corals, algae and bacteria go on respiring, but without light the algae do not photosynthesise',
        'Fish and corals respire only at night, when it is dark',
        'The algae photosynthesise only at night and give off carbon dioxide',
        'The algae stop respiring at night, so the carbon dioxide is left over',
      ],
      answer: 0,
      feedback: 'Respiration gives off carbon dioxide all day and all night, in animals, algae and bacteria. Photosynthesis takes carbon dioxide in, and it needs light. In the dark only respiration goes on, so carbon dioxide builds up and the pH falls.',
    },
    {
      kind: 'number',
      prompt: 'Each step down of 1 on the pH scale means 10 times the concentration of H⁺ ions. How many times the H⁺ concentration of sea water at pH 8 does pond water at pH 6 have?',
      answer: 100,
      tolerance: 0.5,
      unit: 'times',
      feedback: 'From pH 8 to pH 6 there are two steps down. Each step is 10 times, so it is 10 × 10 = 100 times the concentration of H⁺ ions.',
    },
  ],
};
