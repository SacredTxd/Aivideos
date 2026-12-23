// What is dissolved in the reef tank (Oceanarium, station 3). The student makes artificial sea water by weighing salts,
// tests a top-up solution whose label is lost, and doses it until the calcium in the big tank is right.
// The wet laboratory (chem-ion-tests) has the tests for six cations. Here one unknown solution is tested for a cation
// and for its anion, because the answer decides whether it may go into the tank.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/aqua/layout';
import type { Station } from '../../types';

export const AQUA_MINERALS = {
  /** grams of salts in 1 kg of sea water, and the density of sea water in kg/dm³ */
  perKg: 35,
  density: 1.025,
  /** density of fresh water in kg/dm³ at 20 °C */
  fresh: 0.998,
  /** the jug, in dm³ */
  jug: 2.0,
  /** the scoop holds this many grams, and the buttons add these */
  scoop: 40,
  steps: [10, 1],
  /** what the balance can carry on the dish, in grams */
  most: 120,
  /** the reef tank: its volume in dm³, calcium ions now and wanted, in g/dm³ */
  tank: 2000,
  now: 0.36,
  wanted: 0.42,
  /** the top-up solution: calcium chloride, 1.0 mol/dm³, with 40 g of calcium ions in every dm³ */
  stock: 40,
  /** the dosing cylinder, in dm³, and the step of the button */
  cylinder: 5,
  dose: 1,
  /** the main ions in 1 kg of sea water, in grams (salinity 35, rounded) */
  ions: { chloride: 19.35, sodium: 10.78, sulfate: 2.71, magnesium: 1.28, calcium: 0.412, potassium: 0.399 },
  /** the calculation in the first check: tank in dm³, from and to in g/dm³ */
  check: { tank: 500, from: 0.38, to: 0.42 },
} as const;

export const station: Station = {
  id: 'aqua-minerals',
  hall: 'aqua',
  number: 3,
  title: 'What is dissolved in sea water?',
  position: ringOf(ANCHORS['aqua-minerals']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: concentration in g/dm³ and the mass of solute in a volume of solution' },
    { subject: 'Chemistry', code: 'K324', topic: 6, note: 'Qualitative analysis: tests for calcium, chloride and sulfate ions' },
  ],
  enrichment: true,
  sim: 'aqua-minerals',
  tryIt: 'Weigh salts for 2.0 dm³ of sea water, stir them in and check with the hydrometer. Then test the top-up solution that has lost its label, and dose the reef tank with it.',
  explain: [
    'There are 35 g of dissolved salts in every 1 kg of sea water. One dm³ of sea water has a mass of 1.025 kg, so it contains 35 × 1.025 = 35.9 g, and 2.0 dm³ needs about 71.8 g. In a laboratory the salts are dissolved in a little less water, and water is then added up to the 2.0 dm³ mark. That small change in volume is left out here. Most of it is sodium ions and chloride ions. A hydrometer floats higher in a denser liquid, so it shows whether there is enough salt. Too much or too little harms the animals, because it changes how much water they lose or gain by osmosis.',
    'Corals build their skeletons from calcium ions and hydrogencarbonate ions: Ca²⁺(aq) + 2HCO₃⁻(aq) → CaCO₃(s) + H₂O(l) + CO₂(aq). They use up both, so the keeper has to add them again. The reef tank needs 0.42 − 0.36 = 0.06 g more calcium ions in every dm³. For 2000 dm³ that is 0.06 × 2000 = 120 g. The top-up solution has 40 g in every dm³, so 120 ÷ 40 = 3.0 dm³.',
    'The tests show what is in the solution. A white precipitate with aqueous sodium hydroxide that does not dissolve in excess, and no precipitate with aqueous ammonia, shows calcium ions. A white precipitate with dilute nitric acid and aqueous silver nitrate shows chloride ions. No precipitate with dilute nitric acid and aqueous barium nitrate shows that there are no sulfate ions.',
    'The test with sodium hydroxide would not prove calcium in sea water itself. Sea water also contains magnesium ions, about 1.3 g in every dm³, and they give a white precipitate with sodium hydroxide too (enrichment). That is why keepers use a special test kit for calcium in tank water. The volume of the tank and its calcium concentration are model values.',
  ],
  diagram: 'aqua-minerals.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Another tank holds 500 dm³ of sea water with 0.38 g/dm³ of calcium ions. The keeper wants 0.42 g/dm³. What mass of calcium ions must be added? (Ignore the small change in volume.)',
      answer: 20,
      tolerance: 0.1,
      unit: 'g',
      feedback: 'Each dm³ needs 0.42 − 0.38 = 0.04 g more. For 500 dm³ that is 0.04 × 500 = 20 g of calcium ions.',
    },
    {
      kind: 'mcq',
      prompt: 'A solution gives a white precipitate with dilute nitric acid and aqueous barium nitrate. With dilute nitric acid and aqueous silver nitrate there is no precipitate. What does this show?',
      options: [
        'It contains sulfate ions and no chloride ions',
        'It contains chloride ions and no sulfate ions',
        'It contains calcium ions and no chloride ions',
        'It contains both sulfate ions and chloride ions',
      ],
      answer: 0,
      feedback: 'Barium nitrate with dilute nitric acid tests for sulfate ions: the white precipitate is barium sulfate. Silver nitrate with dilute nitric acid tests for chloride ions, which would give white silver chloride. There is none, so there are no chloride ions.',
    },
  ],
};
