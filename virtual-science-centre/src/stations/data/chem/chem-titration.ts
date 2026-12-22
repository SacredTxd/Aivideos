// Titration, in the teaching laboratory (Chemistry works, station 1). The student runs sodium hydroxide from
// a burette into 25.0 cm³ of hydrochloric acid of unknown concentration, with phenolphthalein as the indicator,
// until two titres agree within 0.10 cm³, and the bench screen works the concentration out step by step.
//
// The indicator is phenolphthalein: colourless in the acid, pink in alkali. It suits a strong acid and a strong
// alkali because the pH rises very sharply at the end-point, through the range in which phenolphthalein changes
// colour, so one drop is enough to turn the flask pale pink. (Methyl orange would also be suitable.)
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const TITRATION = {
  /** volume of hydrochloric acid pipetted into the flask, in cm³ */
  acidVolume: 25.0,
  /** concentration of the sodium hydroxide in the burette, in mol/dm³ */
  alkaliConc: 0.1,
  /** what the bottle of acid really holds, in mol/dm³: the student finds it */
  acidConc: 0.08,
  /** one drop from the burette, in cm³; the burette is also read to the nearest 0.05 cm³ */
  drop: 0.05,
  /** the burette holds this much, in cm³ */
  burette: 50,
  /** titres that agree within this many cm³ are concordant */
  concordant: 0.1,
  /** the stream with the tap fully open, in cm³/s: faster than a real burette, so that a titration takes seconds */
  fullStream: 1.2,
} as const;

/** Neutralisation of hydrochloric acid by sodium hydroxide. */
export const EQUATION = {
  words: 'hydrochloric acid + sodium hydroxide → sodium chloride + water',
  symbols: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)',
} as const;

/** The indicator and its colours. */
export const INDICATOR = { name: 'phenolphthalein', inAcid: 'colourless', atEndPoint: 'pale pink', inAlkali: 'pink' } as const;

export const station: Station = {
  id: 'chem-titration',
  hall: 'chem',
  number: 1,
  title: 'How much acid is in the bottle?',
  position: ringOf(ANCHORS['chem-titration']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: concentration in mol/dm³ and the volumes of solutions that react' },
    { subject: 'Chemistry', code: 'K324', topic: 5, note: 'Acid-base chemistry: neutralisation and indicators' },
    { subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: the burette, the pipette and measuring volumes' },
  ],
  sim: 'chem-titration',
  tryIt: 'Turn the tap of the burette to run sodium hydroxide into the acid, swirl the flask, and stop at the first pale pink that stays. Read the burette at the bottom of the meniscus. Do a rough titration first, then accurate ones, until two titres agree within 0.10 cm³.',
  explain: [
    `A titration finds the volume of one solution that exactly reacts with a known volume of another. Here sodium hydroxide of known concentration is run from a burette into 25.0 cm³ of hydrochloric acid until the acid is just neutralised: ${EQUATION.symbols}.`,
    'An indicator shows the end-point. Phenolphthalein is colourless in the acid and pink in alkali, so the first pale pink that stays after swirling marks the end-point. It suits a strong acid and a strong alkali because the pH rises very sharply at the end-point: one drop of alkali is enough to change its colour.',
    'A rough titration shows about where the end-point is. In the accurate titrations the alkali is added drop by drop near the end-point, and the burette is read at the bottom of the meniscus. Titres that agree within 0.10 cm³ are averaged.',
    'The concentration comes from the equation and n = cV. A titre of 20.0 cm³ gives n(NaOH) = 0.100 × 20.0 ÷ 1000 = 0.00200 mol. One mole of NaOH reacts with one mole of HCl, so n(HCl) = 0.00200 mol in 25.0 cm³. Concentration of the acid = 0.00200 ÷ 0.0250 = 0.0800 mol/dm³.',
  ],
  diagram: 'chem-titration.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In another titration, 25.0 cm³ of hydrochloric acid is exactly neutralised by 30.0 cm³ of 0.100 mol/dm³ sodium hydroxide. What is the concentration of the acid, in mol/dm³?',
      answer: 0.12,
      tolerance: 0.0005,
      unit: 'mol/dm³',
      feedback: 'n(NaOH) = 0.100 × 30.0 ÷ 1000 = 0.00300 mol. HCl and NaOH react 1 : 1, so n(HCl) = 0.00300 mol. Concentration of the acid = 0.00300 ÷ 0.0250 = 0.120 mol/dm³.',
    },
    {
      kind: 'mcq',
      prompt: 'A student records titres of 20.60 cm³ (the rough titration), 20.00 cm³ and 20.05 cm³. Which titres should be averaged?',
      options: ['20.00 cm³ and 20.05 cm³ only', 'All three titres', '20.60 cm³ and 20.05 cm³', '20.60 cm³ only, because it was done first'],
      answer: 0,
      feedback: 'The rough titration went past the end-point, so it is left out. 20.00 cm³ and 20.05 cm³ agree within 0.10 cm³: they are concordant, so their mean is used.',
    },
  ],
};
