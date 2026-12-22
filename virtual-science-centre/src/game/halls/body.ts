// The Body hall's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'body-nurse',
    name: 'Nurse Hui Min',
    role: 'Nurse educator',
    idle: [
      'Welcome to the Body hall. Every organ here is a model you can walk up to, and some you can walk into.',
      'The pink tunnel on your left is the gut. Walk in at the mouth and you come out at the far end of the small intestine.',
      'The spiral ramp at the far end of the hall climbs round a giant double helix to the genes gallery upstairs.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'body-round-trip',
    giver: 'body-nurse',
    title: 'Round trip',
    summary: 'Nurse Hui Min wants one red blood cell followed all the way round its circuit.',
    steps: [
      { text: 'Work the hand pumps at the foot of the giant heart', kind: 'station', targets: ['body-heart'] },
      { text: 'Go back to Nurse Hui Min inside the Body hall door', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Hello! I am Hui Min, a nurse. I show visitors round the Body hall.',
      'The giant heart in the middle of the hall is cut open so that you can walk into it. At its foot, on the left as you face it, is a model with two rubber bulbs.',
      'Could you take one red blood cell all the way round with the bulbs? Count how many times it passes through the heart on the way.',
    ],
    reminder: ['The hand pumps are at the foot of the giant heart, on its left as you face it. Step into the glowing ring in front of them.'],
    thanks: ['Through the heart twice in one circuit: once on the way to the lungs, and once on the way to the rest of the body.', 'That is what the two sides are for. Thank you!'],
  },
  {
    id: 'body-breath-and-code',
    giver: 'body-nurse',
    title: 'A breath and a code',
    summary: 'Two more models need a pair of hands: the bell jar by the giant lungs and the DNA bench in the genes gallery.',
    requires: 'body-round-trip',
    steps: [
      { text: 'Breathe for the bell-jar model in front of the giant lungs', kind: 'station', targets: ['body-lungs'] },
      { text: 'Build the second strand at the DNA bench beside the spiral ramp', kind: 'station', targets: ['body-dna'] },
      { text: 'Go back to Nurse Hui Min inside the Body hall door', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Two more models need a pair of hands.',
      'In front of the giant lungs, on the right of the hall, is a bell jar with two balloons in it. Work its diaphragm and its ribs, and watch the gauge.',
      'Then walk on to the genes gallery at the far end. Beside the spiral ramp is a bench with a stretch of DNA that is missing one strand. Build it for me.',
    ],
    reminder: ['The bell jar stands in front of the giant lungs, on the east side of the hall. The DNA bench is at the far end, beside the spiral ramp round the double helix.'],
    thanks: [
      'So a bigger volume in the chest means a lower pressure in the lungs, and air is forced in.',
      'And on the bench A paired only with T, and C only with G. Thank you: you have worked every model that is ready today.',
    ],
  },
];

export const badges: Badge[] = [];
