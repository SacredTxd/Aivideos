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
      'The pink tunnel on your left is the gut. Walk in at the mouth and you come out at the far end of the small intestine. The large intestine is not part of this model.',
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
    reminder: ['The hand pumps are at the foot of the giant heart, on your left as you face it. Step into the glowing ring in front of them.'],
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
      'And on the bench A paired only with T, and C only with G. Thank you! Come back when you are ready for more.',
    ],
  },
  {
    id: 'body-food-and-fuel',
    giver: 'body-nurse',
    title: 'Food and fuel',
    summary: 'The amylase bench in the mouth of the gut and the exercise machine in the gym corner both need a tester.',
    requires: 'body-breath-and-code',
    steps: [
      { text: 'Test the three tubes at the amylase bench, inside the mouth of the gut', kind: 'station', targets: ['body-enzymes'] },
      { text: 'Turn the crank of the exercise machine in the gym corner', kind: 'station', targets: ['body-exercise'] },
      { text: 'Go back to Nurse Hui Min inside the Body hall door', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Two benches on the west side of the hall are waiting for you.',
      'Just inside the mouth of the gut is a bench with three tubes of starch solution in water baths. Add the amylase and find out which tube loses its starch first.',
      'Then try the exercise machine in the gym corner, against the west wall near the door. Count the pulse, turn the crank, and watch what happens after you stop.',
    ],
    reminder: ['Both are on the west side of the hall: the amylase bench is just inside the mouth of the pink gut tunnel, and the exercise machine is in the gym corner near the door.'],
    thanks: [
      'So the cold amylase was only less active, and it worked again once it was warmed. The heated amylase was denatured, and it never worked again.',
      'And after the sprint the pulse and the breathing stayed fast, to supply the extra oxygen that removes the lactic acid: the oxygen debt. Thank you!',
    ],
  },
  {
    id: 'body-nerves-and-kidneys',
    giver: 'body-nurse',
    title: 'Quick hands, clean blood',
    summary: 'Nurse Hui Min asks for a hand in the nerve bay and at the dialysis machine in the clinic bay.',
    requires: 'body-food-and-fuel',
    steps: [
      { text: 'Catch the ruler and build the reflex arc in the nerve bay', kind: 'station', targets: ['body-reflex'] },
      { text: 'Run the dialysis machine in the clinic bay', kind: 'station', targets: ['body-dialysis'] },
      { text: 'Go back to Nurse Hui Min inside the Body hall door', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Now for the east side of the hall.',
      'In the nerve bay, on the east wall near the door, a clip drops a ruler for you to catch. Then put the three neurones of the reflex arc in their places.',
      'Further along the east wall, past the giant lungs, is the clinic bay. Join the model arm to the dialysis machine and find the bottle of dialysis fluid that cleans the blood safely.',
    ],
    reminder: ['Both are against the east wall: the nerve bay is near the door, and the clinic bay with the dialysis machine is further north, past the giant lungs.'],
    thanks: [
      'The hand moved before the pain was felt. The reflex arc runs through the spinal cord, and the brain does not have to decide.',
      'And at the machine the urea diffused out of the blood while the glucose stayed, because the fluid had the same concentration of glucose as healthy blood. Thank you!',
    ],
  },
  {
    id: 'body-tall-and-short',
    giver: 'body-nurse',
    title: 'Tall and short',
    summary: 'Upstairs in the genes gallery, a board of pea plants has a puzzle: two tall parents with a short offspring.',
    requires: 'body-nerves-and-kidneys',
    steps: [
      { text: 'Work the Punnett board upstairs in the genes gallery', kind: 'station', targets: ['body-punnett'] },
      { text: 'Go back to Nurse Hui Min inside the Body hall door', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'One last puzzle, and it is upstairs.',
      'Climb the spiral ramp round the double helix to the genes gallery. On the board there, two tall pea plants are crossed, and one of their offspring is short.',
      'Could you find out how that can happen? There is a mystery plant to identify as well.',
    ],
    reminder: ['The Punnett board is upstairs in the genes gallery. Climb the spiral ramp at the far end of the hall.'],
    thanks: [
      'Both tall parents were Tt, so each could pass on a t. The short plant got a t from each of them.',
      'And the test cross showed that the mystery plant was Tt as well. You have worked every model in the Body hall. Thank you!',
    ],
  },
];

export const badges: Badge[] = [
  {
    id: 'body-explorer',
    title: 'Body explorer',
    text: 'Complete all eight stations in the Body hall.',
    stations: ['body-heart', 'body-lungs', 'body-enzymes', 'body-exercise', 'body-dialysis', 'body-reflex', 'body-dna', 'body-punnett'],
  },
];
