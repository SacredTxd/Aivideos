// Fractional distillation, on an island bench of the laboratory (Chemistry works, station 10). The student sets up
// a fractionating column over a flask of ethanol and water, controls the burner by its gas tap and its air hole so
// that the thermometer at the top stays at 78 °C, and changes the flask when it begins to rise.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const FRACTIONS = {
  /** the mixture, in cm³ */
  ethanol: 40,
  water: 60,
  /** boiling points in °C */
  ethanolBoils: 78,
  waterBoils: 100,
  /** the heat of the flame, 0 to 1: how much of it a yellow flame gives, the least that drives vapour to the top, the
   *  most that lets only ethanol through, and the share of water carried over at full heat (model values) */
  heat: { yellow: 0.18, low: 0.22, high: 0.55, carry: 0.36 },
  /** °C at the start, °C gained each second at full heat, and the temperature at which the mixture in the flask boils
   *  (model values: the mixture's real boiling point rises slowly as the ethanol leaves) */
  room: 25,
  warms: 24,
  flaskBoils: 84,
  /** cm³ a second for each unit of heat above the least; how much slower it gets as the ethanol runs out; the last cm³
   *  of ethanol over which that happens; the ethanol left when the flask should be changed (model values) */
  rate: 6,
  lull: 0.3,
  tail: 4,
  nearly: 4,
  /** cm³ of water that spoil the first flask, cm³ to collect in the second one, and how many of them at a steady 100 °C */
  spoils: 5,
  second: 10,
  flat: 6,
  /** what the top shows just before the vapour arrives, in °C, and how fast the thermometer follows, per second */
  lag: 60,
  quick: 1.8,
} as const;

export const station: Station = {
  id: 'chem-fractional-distillation',
  hall: 'chem',
  number: 10,
  title: 'How do you separate ethanol from water?',
  position: ringOf(ANCHORS['chem-fractional-distillation']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: fractional distillation of miscible liquids with different boiling points' }],
  sim: 'chem-fractional-distillation',
  tryIt: 'Goggles on. Set up the column, the thermometer and the condenser. Light the burner with its air hole shut, then open the hole. Turn the gas tap until the top of the column stays at 78 °C. When the temperature begins to rise, change the flask.',
  explain: [
    'Ethanol and water are miscible: they mix completely, so a filter or a separating funnel cannot separate them. Their boiling points are different: ethanol boils at 78 °C and water at 100 °C. When the mixture boils, vapour of both liquids rises, with more ethanol in it than the liquid has.',
    'The column is packed with glass beads, which give a large surface. Vapour condenses on them and boils again, many times. Water condenses more easily and runs back into the flask. The column is hottest at the bottom and coolest at the top, so ethanol vapour goes on up and into the condenser. The thermometer stays at 78 °C while ethanol distils over, then rises and stays at 100 °C when water does.',
    'The heating has to be gentle. Heated too hard, water vapour is driven to the top before it can condense on the beads. The temperature goes above 78 °C and water comes over with the ethanol. The flask is changed as soon as the temperature begins to rise. Fractional distillation also separates petroleum into fractions, and liquid air into nitrogen, argon and oxygen.',
    'Beyond the syllabus: the ethanol collected is not perfectly pure. About 95% is the best that distillation can give, because at that point the vapour has the same composition as the liquid. (This bench counts that liquid as ethanol. Its heating rates and the water carried over are model values. Ethanol catches fire easily, so in a real laboratory an electric heater is safer than a flame.)',
  ],
  diagram: 'chem-fractional-distillation.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A mixture contains methanol (boiling point 65 °C), ethanol (78 °C) and propan-1-ol (97 °C). It is separated by fractional distillation. What temperature, in °C, does the thermometer at the top of the column show while the first liquid distils over?',
      answer: 65,
      tolerance: 0.5,
      unit: '°C',
      feedback: 'The liquid with the lowest boiling point distils over first. That is methanol, so the thermometer stays at 65 °C until almost all of the methanol has come over. Then it rises to 78 °C for ethanol, and last to 97 °C for propan-1-ol.',
    },
    {
      kind: 'mcq',
      prompt: 'The thermometer at the top of the column climbs from 78 °C to 84 °C while most of the ethanol is still in the flask. What should the student do?',
      options: [
        'Change the flask, because all the ethanol has come over',
        'Turn the gas down, because water vapour is reaching the top of the column',
        'Turn the gas up, so that the ethanol comes over before the water',
        'Push the thermometer down into the liquid to get the right reading',
      ],
      answer: 1,
      feedback: 'Above 78 °C, it is not only ethanol that reaches the top. With less heat, the water vapour condenses on the glass beads and runs back into the flask, and the temperature falls to 78 °C again. The flask is changed when the temperature rises because the ethanol has nearly run out.',
    },
  ],
};
