// The breathing-roots tank (station 6 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'mangrove-breathing-roots',
  hall: 'mangrove',
  number: 6,
  title: 'How do roots breathe in mud without air?',
  position: ringOf(ANCHORS['mangrove-breathing-roots']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: how mangrove trees are adapted to mud without oxygen' },
    { subject: 'Biology', code: 'K325', topic: 2, note: 'Movement of substances: diffusion of oxygen, and active transport in roots, which needs energy' },
  ],
  enrichment: true,
  sim: 'mangrove-breathing-roots',
  tryIt: 'Plant each set of roots under the tree and read the oxygen in the air inside them after two days. Push the trunk by hand and read how far it leans. Cover the pores with wax or let the tide in, and see what happens to the oxygen. Then plant the roots that suit this shore best.',
  explain: [
    'Root cells need oxygen for aerobic respiration, which releases the energy they use, for example, to take in mineral ions by active transport. In garden soil the oxygen comes from the air between the soil particles. In mangrove mud those spaces are full of water, and oxygen diffuses about 10 000 times more slowly through water than through air. Bacteria use up the little that gets in.',
    'Bacteria that live without oxygen make hydrogen sulfide, which smells of rotten eggs. It reacts with iron compounds in the mud to form iron sulfide, which is black.',
    'Many mangrove trees have roots that stand in the air. Oxygen diffuses in through pores called lenticels and along air spaces inside the root to the parts in the mud. When the pores are covered no more oxygen gets in, but the cells go on using it. In real roots with grease on their pores, the oxygen fell from between 15% and 18% to 2% or less in two days. A high tide covers the pores for only a few hours.',
    'A part of the body that helps an organism to survive where it lives is a structural adaptation. Api-api (Avicennia) has pencil roots, tumu (Bruguiera) has knee roots and bakau (Rhizophora) has prop roots, which also hold the trunk steady. The tank uses model values: 17% oxygen in an open root, a fall of 7.5 percentage points a day, and angles made up for the model tree.',
  ],
  diagram: 'mangrove-breathing-roots.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The pores of a pencil root are covered with wax. Why does the amount of oxygen inside the root fall?',
      options: [
        'The root cells go on using oxygen for respiration, and no more oxygen can diffuse in through the pores',
        'The root cells stop respiring, so they give out the oxygen they had stored',
        'The wax takes in the oxygen from the root',
        'The oxygen is carried up to the leaves for photosynthesis',
      ],
      answer: 0,
      feedback: 'The living cells of the root respire all the time, day and night, and aerobic respiration uses oxygen. With the pores open, oxygen from the air diffuses in and replaces what is used. With the pores covered nothing replaces it, so the amount of oxygen falls.',
    },
    {
      kind: 'number',
      prompt: 'In the tank, the air in an open pencil root is 17% oxygen. Its pores are covered, and the oxygen falls by 7.5 percentage points each day. After how many days is it down to 2%?',
      answer: 2,
      tolerance: 0.05,
      unit: 'days',
      feedback: 'The oxygen falls by 17 − 2 = 15 percentage points. Time = 15 ÷ 7.5 = 2 days. That is about how long it took in real mangrove roots when their pores were covered with grease.',
    },
  ],
};
