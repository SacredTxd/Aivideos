// Rates of reaction, on the east wall of the teaching laboratory (Chemistry works, station 5). The student
// reacts marble (calcium carbonate) with dilute hydrochloric acid in a conical flask joined to a gas syringe,
// and a chart recorder draws the volume of carbon dioxide against time. Changing one thing at a time (large
// chips or powder, 1.0 or 2.0 mol/dm³ acid, 25 °C or 45 °C) shows what makes the reaction faster, and every
// 0.50 g run ends at the same 120 cm³ because the marble is the limiting reactant.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const RATES = {
  /** relative atomic masses, as on the bench */
  ar: { Ca: 40, C: 12, O: 16 },
  /** volume of one mole of any gas at room temperature and pressure, in dm³ */
  molarVolume: 24,
  /** mass of marble in a portion from either jar, in g */
  portion: 0.5,
  /** mass of large chips in the small dish, in g: the run the student predicts */
  half: 0.25,
  /** volume of acid poured in for every run, in cm³ */
  acidVolume: 50,
  /** the two bottles of hydrochloric acid, in mol/dm³ */
  acids: [1.0, 2.0],
  /** the stand is at room temperature and the water bath is warmer, in °C */
  roomTemp: 25,
  bathTemp: 45,
  /** the base run (large chips, 1.0 mol/dm³, 25 °C) is over at this time, in s: the model's own choice */
  baseOver: 120,
  /** "over" means within this many cm³ of the final volume of a 0.50 g run */
  within: 1,
  /** powder, 2.0 mol/dm³ acid and 45 °C each multiply the rate constant by this: the model's own round figure */
  faster: 2,
  /** the stop-clock runs this many times as fast as real time, and the bench says so */
  speed: 10,
  /** the prediction cards for the 0.25 g run, in cm³ */
  cards: [30, 60, 120],
  /** how many curves the chart keeps */
  keep: 6,
} as const;

/** Calcium carbonate and hydrochloric acid. */
export const EQUATION = {
  words: 'calcium carbonate + hydrochloric acid → calcium chloride + water + carbon dioxide',
  symbols: 'CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)',
} as const;

export const station: Station = {
  id: 'chem-rates',
  hall: 'chem',
  number: 5,
  title: 'How do you make a reaction go faster?',
  position: ringOf(ANCHORS['chem-rates']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 10, note: 'Rate of reactions: particle size, concentration and temperature, explained by collisions between particles' },
    { subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: moles, the molar gas volume and the limiting reactant' },
  ],
  sim: 'chem-rates',
  tryIt: 'Goggles on. Pour 50 cm³ of acid into the flask, then tip in 0.50 g of marble: the bung goes in, the clock starts and the gas syringe fills. Run it again with one thing changed (powder, the stronger acid, or the flask in the 45 °C water bath) and compare the curves. Last, predict the final volume for 0.25 g of marble and test it.',
  explain: [
    `Marble is calcium carbonate. It reacts with dilute hydrochloric acid and gives off carbon dioxide: ${EQUATION.symbols}. The gas pushes out the plunger of the gas syringe, so a graph of the volume of gas against time shows how fast the reaction goes. The gradient of the curve shows the rate: it is steepest at the start and zero when the reaction is over.`,
    'Particles react only when they collide. Powder has a smaller particle size than large chips, so a larger surface area is exposed to the acid and collisions are more frequent. Acid of a higher concentration has more particles in the same volume, so collisions are more frequent too.',
    'At a higher temperature the particles move faster. They collide more often, and more of the collisions have energy equal to or greater than the activation energy, so more of the collisions are effective.',
    'The acid is in excess, so the marble is the limiting reactant: the amount of carbon dioxide depends only on the mass of marble. 0.50 g ÷ 100 g/mol = 0.0050 mol of CaCO₃ gives 0.0050 mol of CO₂, which is 0.0050 × 24 = 0.12 dm³ = 120 cm³ at room temperature and pressure. A faster run reaches 120 cm³ sooner, but every 0.50 g run ends at the same volume.',
  ],
  diagram: 'chem-rates.svg',
  checks: [
    {
      kind: 'number',
      prompt: '0.75 g of calcium carbonate reacts completely with excess dilute hydrochloric acid. What volume of carbon dioxide is given off, in cm³, at room temperature and pressure? (Mr of CaCO₃ = 100. One mole of gas occupies 24 dm³ at r.t.p.)',
      answer: 180,
      tolerance: 0.5,
      unit: 'cm³',
      feedback: 'Amount of CaCO₃ = 0.75 ÷ 100 = 0.0075 mol. One mole of CaCO₃ gives one mole of CO₂, so 0.0075 mol of CO₂ forms. Volume = 0.0075 × 24 = 0.18 dm³ = 180 cm³.',
    },
    {
      kind: 'mcq',
      prompt: 'Two runs use the same mass of marble, the same acid and the same temperature. One uses large chips and the other uses powder. Which statement is correct?',
      options: [
        'The powder reacts faster because a larger surface area is exposed to the acid, so collisions are more frequent. The final volume of gas is the same.',
        'The powder reacts faster and gives more gas, because powder contains more calcium carbonate.',
        'The powder reacts faster because powder has a lower activation energy.',
        'The two runs have the same rate, because the mass of marble is the same.',
      ],
      answer: 0,
      feedback: 'Powder has a smaller particle size, so a larger surface area is exposed to the acid and the particles collide more frequently: the rate is higher. The mass of marble, the limiting reactant, is the same, so the same amount of carbon dioxide forms and both curves end at the same volume.',
    },
  ],
};
