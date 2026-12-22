// Butterfly pea, at the indicator bench in the herb garden (section 17 of the build brief, station 4).
import { ringOf } from '../../../core/anchor';
import { CAMPUS_ANCHORS } from '../../../world/campus/layout';
import type { Station } from '../../types';

/**
 * The figures behind the bench. They describe a model, not a measurement: the tea is treated as tap water at
 * pH 7 that holds a little hydrogencarbonate, lime juice as one weak acid, and no carbon dioxide escapes.
 * The pH meter therefore shows whole numbers only.
 */
export const TEA = {
  /** flowers that must steep before the tea is blue enough to pour */
  flowersNeeded: 3,
  /** flowers on the vine */
  flowers: 8,
  /** glasses on the bench */
  glasses: 4,
  /** tea poured into each glass, in cm³ */
  glassVolume: 200,
  /** hydrogencarbonate and dissolved carbon dioxide in the tap water, in mol/dm³ */
  tapCarbonate: 0.0006,
  /** one drop of lime juice, in cm³ */
  dropVolume: 0.1,
  /** acid in lime juice, as citric acid, in mol/dm³ */
  limeAcid: 0.3,
  /** acid dissociation constant of citric acid (first step), in mol/dm³ */
  limeKa: 7.4e-4,
  /** one squirt of sodium carbonate solution, in cm³ */
  squirtVolume: 1,
  /** the dilute sodium carbonate solution, in mol/dm³ */
  carbonate: 0.05,
  /** acid dissociation constants of carbonic acid, in mol/dm³ */
  carbonicKa1: 4.3e-7,
  carbonicKa2: 4.7e-11,
  /** ionic product of water at room temperature */
  kw: 1e-14,
  /** the most that fits in a glass */
  maxDrops: 14,
  maxSquirts: 8,
} as const;

export const station: Station = {
  id: 'campus-butterfly-pea',
  hall: 'campus',
  number: 4,
  title: 'Why does blue pea tea turn purple when lime juice is added?',
  position: ringOf(CAMPUS_ANCHORS['campus-butterfly-pea']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 5, note: 'Acid-base chemistry: indicators and pH' }],
  sim: 'campus-butterfly-pea',
  tryIt: 'Pick three flowers and brew the tea. Pour four glasses, then use lime juice and sodium carbonate solution to make one glass each of blue, purple, pink and green.',
  explain: [
    'The blue pigment in butterfly pea petals is a natural indicator: a substance that has different colours in acidic, neutral and alkaline solutions. The tea is blue because it is neutral, or close to neutral, with a pH of about 7.',
    'Lime juice is acidic. Adding it lowers the pH of the tea. As the pH falls, the indicator turns purple, and with more acid it turns pink.',
    'Sodium carbonate solution is alkaline. Adding it raises the pH above 7, and the indicator turns green.',
    'The colour follows the pH, whatever was added first. When you add the alkaline solution to the pink tea, the pH rises again and the colour goes back through purple to blue.',
  ],
  diagram: 'campus-butterfly-pea.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Butterfly pea tea is added to three colourless liquids. Liquid X turns pink, liquid Y stays blue and liquid Z turns green. Which line is correct?',
      options: ['X is acidic, Y is neutral, Z is alkaline', 'X is alkaline, Y is neutral, Z is acidic', 'X is neutral, Y is acidic, Z is alkaline', 'X is acidic, Y is alkaline, Z is neutral'],
      answer: 0,
      feedback: 'The indicator is pink in an acidic solution, blue in a solution that is neutral or close to neutral, and green in an alkaline solution. So X is acidic (low pH), Y is neutral (about pH 7) and Z is alkaline (pH above 7).',
    },
    {
      kind: 'mcq',
      prompt: 'A glass of butterfly pea tea is purple. Sodium carbonate solution is added to it a little at a time. What happens?',
      options: ['It turns blue and then green, because the pH rises', 'It turns pink, because the pH falls', 'It stays purple, because an indicator can change colour only once', 'It turns blue and stays blue, however much is added'],
      answer: 0,
      feedback: 'Sodium carbonate solution is alkaline, so adding it raises the pH. The purple tea goes back to blue as it becomes neutral, and then turns green once the solution is alkaline.',
    },
  ],
};
