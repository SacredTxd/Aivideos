// The salt bench (station 7 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'mangrove-salt',
  hall: 'mangrove',
  number: 7,
  title: 'How does a tree live in salt water?',
  position: ringOf(ANCHORS['mangrove-salt']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: how mangrove trees are adapted to salt water and tides' },
    { subject: 'Biology', code: 'K325', topic: 10, note: 'Nutrition in plants: the parts of a leaf, stomata and the waxy cuticle' },
  ],
  enrichment: true,
  sim: 'mangrove-salt',
  tryIt: 'Put each root in the pump, work the lever and measure the salt in the sap that comes out. Look at both leaves under the lens. Then pull seedlings off the bough at low tide and at high tide.',
  explain: [
    'Most plants cannot take in water from seawater, because its water potential is lower than that of their cells. A mangrove tree can. Transpiration pulls the water in its xylem up so strongly that more is drawn in through the roots, and most of the salt stays outside. The pump does by hand what this pull does in the tree. Water comes through only above about 25 times the pressure of the air.',
    'Bakau (Rhizophora) keeps nearly all the salt out at its roots. Api-api (Avicennia) lets a little more in. Salt glands in its leaves use energy to push the extra salt out onto the leaf, where the water evaporates and white crystals are left. Both trees also save water. Bakau leaves have a thick waxy cuticle, cells that store water and sunken stomata. Api-api leaves have fine hairs that hold moist air over the stomata.',
    'A bakau seed starts to grow while it is still on the tree. When the seedling falls at low tide it may stick in the mud. Many fall flat, and those can still grow roots and lift themselves upright. At high tide it floats, and it can stay alive for weeks until it reaches mud somewhere else.',
    'The sap values are a model. Measured trees keep out from about 90% to more than 99% of the salt. Real bakau seedlings can be 30 cm to 60 cm long, and how many stand or fall flat on the bench is made up.',
  ],
  diagram: 'mangrove-salt.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Seawater has 35 g of salt in each dm³. The sap from the api-api root has 3.5 g in each dm³. What percentage of the salt did the root keep out?',
      answer: 90,
      tolerance: 0.5,
      unit: '%',
      feedback: 'Salt kept out of each dm³ = 35 g − 3.5 g = 31.5 g. Percentage kept out = 31.5 ÷ 35 × 100% = 90%. For the bakau root it is (35 − 0.7) ÷ 35 × 100% = 98%.',
    },
    {
      kind: 'mcq',
      prompt: 'White crystals are found on the upper surface of an api-api leaf. How did they get there?',
      options: [
        'Salt glands in the leaf pushed out salt that came in through the roots, and the water around it evaporated',
        'The leaf made the salt in photosynthesis',
        'Salt came out through the stomata as water vapour',
        'The roots kept out all the salt, so it moved up the outside of the trunk to the leaves',
      ],
      answer: 0,
      feedback: 'Api-api roots keep out about 90% of the salt. The rest travels up the xylem to the leaves with the water. Salt glands use energy to push it out onto the leaf surface. The water evaporates and the salt is left behind as crystals. Only water vapour leaves through the stomata, and photosynthesis makes glucose and oxygen, not salt.',
    },
  ],
};
