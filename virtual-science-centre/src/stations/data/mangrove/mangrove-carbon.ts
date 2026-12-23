// The carbon table in the shelter (station 2 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

/**
 * The balls on the table. These are the MODEL'S OWN NUMBERS: they show which way carbon moves and whether a
 * store grows or shrinks, not real amounts. The table says so.
 */
export const CARBON = {
  /** balls in each store at the start */
  start: { air: 10, tree: 6, animal: 2, mud: 12 },
  /** a model year with the forest standing: balls moved by each process */
  standing: { photosynthesis: 3, feeding: 1, respiration: 1, death: 2, decomposition: 1, buried: 1 },
  /** a model year with the forest cleared: balls that go to the air */
  cleared: { burnt: 1, decayed: 1, fromMud: 1 },
  /** different routes the marked ball must take back to the air */
  routes: 2,
} as const;

export const station: Station = {
  id: 'mangrove-carbon',
  hall: 'mangrove',
  number: 2,
  title: 'Where does the carbon go?',
  position: ringOf(ANCHORS['mangrove-carbon']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: the carbon cycle and carbon sinks' }],
  sim: 'mangrove-carbon',
  tryIt: 'Work the handles to take the gold ball of carbon from the air round the cycle and back to the air, by two different routes. Then turn the year crank to run a model year, predict with the arrow what clearing the forest will do, lift the tree block off and turn the crank again.',
  explain: [
    'Carbon dioxide is removed from the air by photosynthesis: green plants, such as the mangrove trees, use it to make food. The carbon then passes along food chains by feeding. Animals cannot take carbon dioxide from the air to build their bodies: they get their carbon only by feeding.',
    'Carbon dioxide is returned to the air by respiration, by decomposition and by combustion. Plants and animals respire. Decomposers feed on dead organisms and waste and release carbon dioxide by their respiration. Burning wood releases its carbon as carbon dioxide. That is why the gold ball could come back to the air by more than one route.',
    'A carbon sink takes in more carbon than it releases, and stores it. Forests and oceans are carbon sinks. In the model’s year with the forest standing, 3 balls left the air by photosynthesis and only 2 came back by respiration and decomposition, so the air lost 1 ball and the mud gained 1. Mangrove mud stores a great deal of carbon, because it is waterlogged and has very little oxygen, so decomposition is slow there.',
    'With the forest cleared, no carbon dioxide was removed by photosynthesis, while the felled trees decayed or were burnt and the disturbed mud released carbon: the air gained 3 balls in a year. Clearing forests adds carbon dioxide to the air and removes a carbon sink. More carbon dioxide in the atmosphere strengthens the greenhouse effect, which leads to global warming. (The numbers of balls are the model’s own. They show which way the carbon moves, not real amounts. The trees’ own respiration has already been taken off the photosynthesis figure.)',
  ],
  diagram: 'mangrove-carbon.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In a model of a forest, photosynthesis takes 120 units of carbon out of the air in a year. Respiration returns 70 units to the air and decomposition returns 40 units. How many units of carbon does the forest store in that year?',
      answer: 10,
      tolerance: 0,
      unit: 'units',
      feedback: 'Carbon stored = carbon taken in − carbon returned = 120 − (70 + 40) = 10 units. The forest takes in more carbon than it releases, so it is a carbon sink.',
    },
    {
      kind: 'mcq',
      prompt: 'Which one of these processes removes carbon dioxide from the air?',
      options: ['Respiration', 'Photosynthesis', 'Decomposition', 'Combustion'],
      answer: 1,
      feedback: 'Photosynthesis is the only one: plants take in carbon dioxide and use it to make food. Respiration, decomposition and combustion all release carbon dioxide into the air.',
    },
  ],
};
