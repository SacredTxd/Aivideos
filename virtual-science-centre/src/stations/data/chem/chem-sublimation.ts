// Sublimation, on an island bench of the laboratory (Chemistry works, station 14). The student covers a mixture of
// sand and iodine with an upside-down funnel, warms it gently, and scrapes the crystals of iodine off the cold glass.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const SUBLIME = {
  /** the mixture, in g */
  iodine: 0.5,
  sand: 4.5,
  /** temperatures in °C: the room, the dish with the flame right under it, and cool enough to touch */
  room: 28,
  hot: 165,
  cool: 45,
  /** iodine: its melting point (°C) with its vapour pressure there (kPa), and its enthalpy of sublimation (J/mol) */
  triple: { t: 113.7, p: 12.1 },
  enthalpy: 62400,
  /** time constants in s: warming, cooling with the flame away, cooling with the gas off (model values, speeded up) */
  warms: 14,
  cools: 8,
  coolsOff: 4.5,
  /** g of iodine that leave the dish each second at 100 °C (model value, speeded up) */
  rate: 0.025,
  /** the share of the vapour that never settles, the share that gets past the wool above the melting point, and the
   *  grams that may be lost before the run is spoiled (model values) */
  stays: 0.04,
  past: 0.5,
  allowed: 0.1,
  /** the gentle range the panel shows, in °C */
  gentle: [80, 113],
} as const;

export const station: Station = {
  id: 'chem-sublimation',
  hall: 'chem',
  number: 14,
  title: 'How do you get iodine out of a mixture with sand?',
  position: ringOf(ANCHORS['chem-sublimation']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: sublimation as a method of separation, and the choice of a suitable method for a mixture' }],
  sim: 'chem-sublimation',
  tryIt: 'Gloves and goggles on. Put the funnel upside down over the dish and close its stem with cotton wool. Light the burner and warm the dish gently. Move the burner away before the dish gets too hot. When no violet vapour is left, let it cool, lift the funnel and scrape off the crystals.',
  explain: [
    'Iodine sublimes. When it is warmed gently, the solid turns straight into a violet vapour, without becoming a liquid first. On the cold glass of the funnel the vapour turns straight back into solid crystals. This is called deposition. Sand does not sublime, so it stays in the dish. Sublimation separates a solid that sublimes from a solid that does not.',
    'The funnel stands upside down, so that the vapour rises onto cold glass. The cotton wool in the stem holds the vapour back, but it still lets air through, so no pressure builds up under the funnel. Sublimation is a physical change. The vapour and the crystals are both made of I₂ molecules.',
    'Warm the dish gently. Iodine does have a melting point, 114 °C. Well below it, the solid already gives off plenty of vapour, and the violet colour shows it. If the dish gets hotter than 114 °C, the iodine melts, and so much vapour forms that some of it gets past the cotton wool. (The amounts are model values, and warming and cooling are speeded up here.)',
    'Dry ice, which is solid carbon dioxide, sublimes too, and so does naphthalene. Ammonium chloride looks as if it does the same, but it decomposes into two gases, ammonia and hydrogen chloride. They combine again on a cold surface. That is a chemical change. Iodine vapour is harmful to breathe in, so at school this experiment is done in a fume cupboard.',
  ],
  diagram: 'chem-sublimation.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A mixture of iodine and sand has a mass of 6.0 g. It is warmed gently until all the iodine has sublimed. The sand that is left has a mass of 4.5 g. What percentage of the mixture, by mass, was iodine?',
      answer: 25,
      tolerance: 0.5,
      unit: '%',
      feedback: 'Mass of iodine = 6.0 − 4.5 = 1.5 g. Percentage of iodine = 1.5 ÷ 6.0 × 100 % = 25 %.',
    },
    {
      kind: 'mcq',
      prompt: 'Which mixture can be separated in the same way, by gentle heating under an upside-down funnel?',
      options: ['Sand and sodium chloride', 'Naphthalene and sodium chloride', 'Ethanol and water', 'Sand and iron filings'],
      answer: 1,
      feedback: 'Naphthalene sublimes when it is warmed gently, and sodium chloride stays behind as a solid. In sand with sodium chloride, and in sand with iron, neither solid sublimes. Ethanol and water are both liquids, and they are separated by fractional distillation.',
    },
  ],
};
