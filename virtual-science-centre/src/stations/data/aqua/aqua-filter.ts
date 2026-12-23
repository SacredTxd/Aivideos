// The filters of the reef tank (Oceanarium, station 1). The student packs a filter column with gravel, sand and
// activated carbon, opens the valve, and samples the water before the filter, after it and after the living filter.
// The mangrove works (mangrove-filter) shows that a filter takes out mud and leaves salt. Here the question is what
// happens to the ammonia that passes through: bacteria deal with it, and they need a surface and oxygen.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/aqua/layout';
import type { Station } from '../../types';

export const AQUA_FILTER = {
  /** ammonia in the tank water, in mol/dm³: a MODEL VALUE, far more than a healthy tank has */
  ammonia: 1e-4,
  /** molar masses in g/mol: NH₃, NO₂⁻, NO₃⁻ */
  molar: { ammonia: 17, nitrite: 46, nitrate: 62 },
  /** how fast the bacteria work, in parts per second: MODEL VALUES, speeded up from hours to seconds */
  rate: { ammonia: 0.6, nitrite: 0.75 },
  /** below this many mg/dm³ a test reads 0.0 */
  shown: 0.05,
  /** seconds the first wash (water upwards) and the first run through the layers take, speeded up */
  washSeconds: 2.6,
  runSeconds: 2.6,
  /** seconds a bucket takes to empty into the column */
  pourSeconds: 1.1,
  /** the calculation in the second check: grams of ammonia */
  checkAmmonia: 3.4,
} as const;

export const station: Station = {
  id: 'aqua-filter',
  hall: 'aqua',
  number: 1,
  title: 'How do you clear a cloudy tank?',
  position: ringOf(ANCHORS['aqua-filter']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: filtration as a method of purification, and what it cannot remove' },
    { subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: moles and masses. The bacteria of the living filter are enrichment' },
  ],
  enrichment: true,
  sim: 'aqua-filter',
  tryIt: 'Tip the buckets into the column and open the valve. Hold a test tube under each tap: before the filter, after it, and after the living filter. Then get rid of the ammonia.',
  explain: [
    'Filtration removes insoluble solids. The tiny bits that make the water cloudy are caught between the sand grains. The gravel at the bottom, with large stones below and small ones above, only holds the sand up. The carbon lies on top because its grains are lighter than sand. A filter is washed by sending water upwards through it, and when the grains settle again the heavier sand sinks below the carbon.',
    'Activated carbon adsorbs dissolved coloured substances: their molecules stick to its surface, which is why the water loses its yellow tint. Ammonia is different. It is a dissolved substance that fish give off, mostly through their gills, and it is toxic. It passes through the sand and the carbon, so clear water is not always safe water.',
    'The living filter deals with the ammonia (enrichment). Bacteria grow as a thin film on the large surface of the plastic wheels. Some turn ammonia into nitrite, which is also harmful, and others turn nitrite into nitrate, which is far less harmful. This is called nitrification. It uses oxygen, so air has to bubble through the filter all the time.',
    'Nitrate stays in the water and builds up. Algae and plants take some in, and the keeper replaces part of the water regularly. Many aquariums also have a foam fractionator, in which fine bubbles carry away dissolved waste as foam. The concentrations here are model values and the work of hours takes seconds. A test for ammonia also counts the ammonium ions, NH₄⁺, that it forms in water.',
  ],
  diagram: 'aqua-filter.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The air pump of the living filter stops for a night. The sand filter keeps running. What does the keeper find in the morning?',
      options: [
        'Clear water with more ammonia in it, because the bacteria need oxygen to turn ammonia into nitrite and nitrate',
        'Cloudy water with no ammonia in it, because the bacteria have left the filter',
        'Clear water with no ammonia in it, because the sand has filtered the ammonia out',
        'Clear water with more nitrate in it, because the bacteria work faster without air',
      ],
      answer: 0,
      feedback: 'The sand still removes the insoluble bits, so the water is clear. Ammonia is dissolved and passes through the sand. Only the bacteria turn it into nitrite and then nitrate, and they use oxygen to do it. Without air the ammonia from the fish builds up.',
    },
    {
      kind: 'number',
      prompt: 'The bacteria turn 3.4 g of ammonia, NH₃, into nitrate ions, NO₃⁻. Each ammonia molecule gives one nitrate ion. What mass of nitrate ions forms? (Relative atomic masses: H = 1, N = 14, O = 16)',
      answer: 12.4,
      tolerance: 0.05,
      unit: 'g',
      feedback: 'The molar mass of NH₃ is 14 + 3 × 1 = 17 g/mol, so 3.4 g is 3.4 ÷ 17 = 0.20 mol. This gives 0.20 mol of nitrate ions. The molar mass of NO₃⁻ is 14 + 3 × 16 = 62 g/mol, so the mass is 0.20 × 62 = 12.4 g. It is more than 3.4 g because each nitrate ion contains three oxygen atoms.',
    },
  ],
};
