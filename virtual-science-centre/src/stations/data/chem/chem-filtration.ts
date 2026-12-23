// Filtration, on the first island bench of the laboratory (Chemistry works, station 8). The student folds a filter
// paper, sets up the funnel, pours a mixture of sand and salt solution down a glass rod without letting it go over
// the edge of the paper, washes the residue, names residue and filtrate, and evaporates the filtrate to dryness.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const FILTRATION = {
  /** the mixture: sand stirred into salt solution. Masses in g, volume in cm³ */
  sand: 12,
  salt: 6,
  solution: 60,
  /** the filter paper is a circle this wide, in cm: a common size */
  paper: 11,
  /** cm³ of solution that cling to the wet sand until it is washed (model value) */
  held: 4,
  /** cm³ of distilled water the residue is washed with */
  wash: 10,
  /** cm³/s that come through when the liquid stands at the edge of the paper (model value, speeded up) */
  through: 5,
  /** cm³ of water boiled off each second (model value, speeded up) */
  boil: 10,
  /** solubility of sodium chloride in water at 100 °C, in g per 100 g of water (taken as 100 cm³) */
  solubility: 39,
  /** the beaker's tilt in degrees: where a full and an almost empty beaker begin to pour, the most it turns, one press
   *  of the button, and cm³/s for each degree past the start, up to a most (all model values) */
  tilt: { full: 50, empty: 90, limit: 115, step: 8, rate: 1.5, most: 40 },
} as const;

export const station: Station = {
  id: 'chem-filtration',
  hall: 'chem',
  number: 8,
  title: 'How do you get the sand out of salt water?',
  position: ringOf(ANCHORS['chem-filtration']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: filtration, evaporation to dryness and crystallisation as methods of separation and purification' }],
  sim: 'chem-filtration',
  tryIt: 'Goggles on. Set up the funnel, fold the filter paper twice and open it in the funnel. Pour the mixture down the glass rod and keep it below the edge of the paper. Then wash the sand, name what you have, and get the salt back.',
  explain: [
    'Filtration separates an insoluble solid from a liquid. Sand is insoluble in water, and its grains are too big for the tiny holes in the filter paper, so it stays behind as the residue. Salt is soluble. Its particles are spread out in the water and pass through with it. The liquid that comes through is the filtrate.',
    'The mixture is poured slowly down a glass rod, and it must stay below the edge of the paper. Over the edge, it runs down between the paper and the funnel and carries sand into the flask. A little distilled water then washes the last of the salt solution off the residue.',
    'To get the salt back, the filtrate is heated until all the water has evaporated. As water leaves, the solution becomes saturated: it holds as much dissolved salt as it can at that temperature. After that, salt crystals form. This is evaporation to dryness, and it suits salt because salt does not decompose when it is heated.',
    'Sugar decomposes when it is heated strongly, and copper(II) sulfate crystals lose their water of crystallisation and turn to a white powder. Solids like these are crystallised instead. The solution is heated only until it is saturated, then left to cool. The solid is less soluble in cold water, so crystals form. They are filtered off, rinsed with a little cold distilled water and dried between sheets of filter paper. (Times on this bench are speeded up, and the bench ignores the small losses of a real experiment.)',
  ],
  diagram: 'chem-filtration.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A student stirs 12.0 g of a mixture of sand and salt into water and filters it. The residue is washed and dried. Its mass is 7.5 g. What percentage of the mixture, by mass, was salt?',
      answer: 37.5,
      tolerance: 0.05,
      unit: '%',
      feedback: 'The residue is the sand: 7.5 g. The salt dissolved and went into the filtrate, so its mass was 12.0 − 7.5 = 4.5 g. The percentage of salt is 4.5 ÷ 12.0 × 100% = 37.5%.',
    },
    {
      kind: 'mcq',
      prompt: 'You have a solution of copper(II) sulfate and you want blue crystals of copper(II) sulfate. What should you do?',
      options: [
        'Heat it until it is saturated, let it cool, then filter off the crystals and dry them between sheets of filter paper',
        'Heat it to dryness and keep heating until no more steam comes off',
        'Filter it and collect the crystals from the filter paper',
        'Leave it to cool without heating it first, then pour the liquid away',
      ],
      answer: 0,
      feedback: 'Copper(II) sulfate is dissolved, so filtering the solution collects nothing. Heating to dryness drives off the water of crystallisation and leaves a white powder. Heating only until the solution is saturated and then letting it cool gives blue crystals, because the solid is less soluble in cold water.',
    },
  ],
};
