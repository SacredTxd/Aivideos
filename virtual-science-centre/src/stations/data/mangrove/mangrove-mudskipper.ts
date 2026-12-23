// The mudskipper bench (station 8 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'mangrove-mudskipper',
  hall: 'mangrove',
  number: 8,
  title: 'How does a fish walk on land?',
  position: ringOf(ANCHORS['mangrove-mudskipper']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: how an animal is adapted to life on a mudflat' },
    { subject: 'Biology', code: 'K325', topic: 2, note: 'Movement of substances: diffusion of oxygen through a moist surface' },
  ],
  enrichment: true,
  sim: 'mangrove-mudskipper',
  tryIt: 'Swing the fins of the big mudskipper until it reaches the puddle, then roll it over. Push its eyes in and lift its gill cover. Lead the small one down its burrow with air for the eggs. Then sort the cards you have found into three kinds of adaptation.',
  explain: [
    'An adaptation is a feature that helps an organism to survive and reproduce where it lives. A structural adaptation is a part of its body. The front fins of a mudskipper are thick with muscle and bend like arms, so it can push itself over the mud as a person moves on crutches. Its eyes sit on top of its head and look out over the mud and the water. Pulling them down into their sockets wets them, because a mudskipper has no tears. Closed gill chambers hold water that keeps the gills wet.',
    'A physiological adaptation is a process that works well inside the body. A mudskipper takes in much of its oxygen from the air through its skin and the lining of its mouth. This works only while they are wet, because oxygen dissolves in the film of water and then diffuses into the blood just below.',
    'A behavioural adaptation is something the animal does. A mudskipper rolls in puddles to keep its skin wet. It digs a burrow, where it hides from birds and lays its eggs. The water and mud in the burrow hold almost no oxygen, so a parent carries down mouthfuls of air to the egg chamber.',
    'The big model is three times as large as a giant mudskipper 25 cm long. A mouthful of 10 cm³ and eggs that use 6.3 cm³ of oxygen in an hour are model values, and real skin dries more slowly than here. Mudskippers do not walk on legs, and they are still fish, with gills and fins.',
  ],
  diagram: 'mangrove-mudskipper.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A mudskipper that stays on dry sand in the sun soon has trouble getting enough oxygen. Why?',
      options: [
        'Its skin dries, and oxygen must first dissolve in water on the skin before it can diffuse into the blood',
        'There is less oxygen in air than in the water of the mudflat',
        'Its fins cannot take in oxygen when they are used for moving',
        'Its skin takes in oxygen by osmosis, which stops in air',
      ],
      answer: 0,
      feedback: 'Air holds far more oxygen than water does, so there is plenty around the fish. The oxygen must dissolve in the film of water on the skin and the lining of the mouth before it can diffuse into the blood. When the skin dries, little oxygen gets in. That is why the fish rolls in puddles. Osmosis is the movement of water molecules, not of oxygen.',
    },
    {
      kind: 'number',
      prompt: 'Each mouthful a mudskipper carries down holds 10 cm³ of air, and 21% of air is oxygen. The eggs use 6.3 cm³ of oxygen in one hour. How many mouthfuls bring that much oxygen?',
      answer: 3,
      tolerance: 0.05,
      unit: 'mouthfuls',
      feedback: 'Oxygen in one mouthful = 21% × 10 cm³ = 2.1 cm³. Number of mouthfuls = 6.3 cm³ ÷ 2.1 cm³ = 3. These are model values. Real parents make many trips while the tide is out.',
    },
  ],
};
