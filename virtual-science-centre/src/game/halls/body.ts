// The Body hall's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'body-nurse',
    name: 'Nurse Hui Min',
    role: 'Nurse educator',
    idle: [
      'Welcome to the Body hall. This giant is a model of a body, and you can walk right through it.',
      'The mouth is one way in. At the back of the throat you choose: down the oesophagus with the food, or down the windpipe with the air.',
      'The other way in is a round door in the left side of the body. Follow the path past the left arm and you are at the heart.',
      'A path runs right round the body. The cell nucleus with the double helix stands beside the left knee.',
    ],
  },
];

/** places and things of the hall that quests ask for, reported by the hall itself (src/world/body/play.ts) */
export const visits: string[] = [
  'body-mouth',
  'body-epiglottis',
  'body-oesophagus',
  'body-stomach',
  'body-small-intestine',
  'body-appendix',
  'body-large-intestine',
  'body-way-out',
  'body-windpipe',
  'body-alveoli',
  'body-heart-hall',
];

export const quests: Quest[] = [
  {
    id: 'body-meal',
    giver: 'body-nurse',
    title: 'Follow that meal',
    summary: 'A mouthful of food is on its way through the giant body. Take the same way, from the mouth to the way out.',
    steps: [
      { text: 'Walk in at the mouth and swing the epiglottis shut in the throat', kind: 'visit', targets: ['body-epiglottis'] },
      { text: 'Go down the oesophagus to the stomach', kind: 'visit', targets: ['body-stomach'] },
      { text: 'Walk through the small intestine and look into the appendix', kind: 'visit', targets: ['body-small-intestine', 'body-appendix'] },
      { text: 'Follow the large intestine to the way out', kind: 'visit', targets: ['body-large-intestine', 'body-way-out'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Hello! I am Hui Min, a nurse. I show visitors round the Body hall.',
      'Would you like to go where a mouthful of food goes? Walk in over the tongue. In the throat there is a flap called the epiglottis. Swing it shut, and watch where the mouthful goes.',
      'Then follow it down. Read the signs on the way, and look into the appendix before you go on. You will come out at the other end.',
    ],
    reminder: ['Walk in at the mouth, swing the epiglottis shut, and take the oesophagus on the right. After the small intestine the appendix is a side pocket on your right.', 'The path beside the body brings you back to me.'],
    thanks: ['Mouth, oesophagus, stomach, small intestine, large intestine, rectum and anus. You have been the whole way.', 'There is another way down from the throat. Ask me about it when you have your breath back.'],
  },
  {
    id: 'body-airway',
    giver: 'body-nurse',
    title: 'Follow that breath',
    summary: 'Air takes the other way from the throat. Follow it to the alveoli, and go on with the oxygen to the heart.',
    requires: 'body-meal',
    badge: 'body-right-through',
    steps: [
      { text: 'Go down the windpipe from the throat', kind: 'visit', targets: ['body-windpipe'] },
      { text: 'Find the big bunch of alveoli in the right lung', kind: 'visit', targets: ['body-alveoli'] },
      { text: 'Go through the left lung and along the pulmonary vein to the heart', kind: 'visit', targets: ['body-heart-hall'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'This time, go where a breath goes.',
      'In the throat take the windpipe, on the left. It splits into two bronchi. The one on the left leads to the right lung, where the biggest bunch of alveoli is.',
      'Then cross to the left lung. A vein leads from it straight into the heart, and the round door there takes you out.',
    ],
    reminder: ['Take the windpipe from the throat. The right lung is on your left as you walk in, and the left lung is on your right, because the giant lies face down and you are walking towards the feet.'],
    thanks: ['Windpipe, bronchi, bronchioles, alveoli, and on to the heart with the oxygen. Thank you!', 'Now you know both ways through the body.'],
  },
  {
    id: 'body-round-trip',
    giver: 'body-nurse',
    title: 'Round trip',
    summary: 'Nurse Hui Min wants one red blood cell followed all the way round its circuit.',
    steps: [
      { text: 'Work the hand pumps in the right ventricle of the heart', kind: 'station', targets: ['body-heart'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'The heart of this giant is big enough to stand in. Follow the path past the left arm to the round door, or go in through the left lung.',
      'In the right ventricle, the blue room on the far side, is a model with two rubber bulbs.',
      'Could you take one red blood cell all the way round with the bulbs? Count how many times it passes through the heart on the way.',
    ],
    reminder: ['The hand pumps are in the right ventricle, the blue room of the heart. From the round door go straight on into the right atrium, then turn right through the valve. Step into the glowing ring in front of them.'],
    thanks: ['Through the heart twice in one circuit: once on the way to the lungs, and once on the way to the rest of the body.', 'That is what the two sides are for. Thank you!'],
  },
  {
    id: 'body-breath-and-code',
    giver: 'body-nurse',
    title: 'A breath and a code',
    summary: 'Two more models need a pair of hands: the bell jar in the left lung and the DNA bench beside the cell nucleus.',
    requires: 'body-round-trip',
    steps: [
      { text: 'Breathe for the bell-jar model in the left lung', kind: 'station', targets: ['body-lungs'] },
      { text: 'Build the second strand at the DNA bench beside the cell nucleus', kind: 'station', targets: ['body-dna'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Two more models need a pair of hands.',
      'In the left lung is a bell jar with two balloons in it. Work its diaphragm and its ribs, and watch the gauge.',
      'Then go out by the round door and follow the path towards the feet. Beside the cell nucleus is a bench with a stretch of DNA that is missing one strand. Build it for me.',
    ],
    reminder: ['The bell jar stands in the left lung, next door to the heart. The DNA bench is outside, on the path near the left knee, beside the cell nucleus.'],
    thanks: [
      'So a bigger volume in the chest means a lower pressure in the lungs, and air is forced in.',
      'And on the bench A paired only with T, and C only with G. Thank you! Come back when you are ready for more.',
    ],
  },
  {
    id: 'body-food-and-fuel',
    giver: 'body-nurse',
    title: 'Food and fuel',
    summary: 'The amylase bench in the small intestine and the exercise machine beside the left arm both need a tester.',
    requires: 'body-breath-and-code',
    steps: [
      { text: 'Test the three tubes at the amylase bench, at the start of the small intestine', kind: 'station', targets: ['body-enzymes'] },
      { text: 'Turn the crank of the exercise machine beside the left arm', kind: 'station', targets: ['body-exercise'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Two machines are waiting for you, one inside the body and one outside.',
      'Just past the stomach, at the start of the small intestine, is a bench with three tubes of starch solution in water baths. Add the amylase and find out which tube loses its starch first.',
      'Then try the exercise machine on the path beside the left arm. Count the pulse, turn the crank, and watch what happens after you stop.',
    ],
    reminder: ['The amylase bench is at the start of the small intestine: go down the oesophagus and through the stomach. The exercise machine is outside, on the path beside the left arm.'],
    thanks: [
      'So the cold amylase was only less active, and it worked again once it was warmed. The heated amylase was denatured, and it never worked again.',
      'And after the sprint the pulse and the breathing stayed fast, to supply the extra oxygen that removes the lactic acid: the oxygen debt. Thank you!',
    ],
  },
  {
    id: 'body-nerves-and-kidneys',
    giver: 'body-nurse',
    title: 'Quick hands, clean blood',
    summary: 'Nurse Hui Min asks for a hand with the falling ruler beside the right knee and with the dialysis machine at the kidney.',
    requires: 'body-food-and-fuel',
    steps: [
      { text: 'Catch the ruler and build the reflex arc beside the right knee', kind: 'station', targets: ['body-reflex'] },
      { text: 'Run the dialysis machine beside the kidney window', kind: 'station', targets: ['body-dialysis'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'Now for a walk round the outside.',
      'On the path beside the right knee a clip drops a ruler for you to catch. Then put the three neurones of the reflex arc in their places.',
      'On the other side, past the round door to the heart, there is a window with a kidney in it. Beside it is a dialysis machine. Join the model arm to the dialysis machine and find the bottle of dialysis fluid that cleans the blood safely.',
    ],
    reminder: ['The path runs right round the body. The ruler is beside the right knee, and the dialysis machine is on the left side of the waist, beside the kidney window.'],
    thanks: [
      'The hand moved before the pain was felt. The reflex arc runs through the spinal cord, and the brain does not have to decide.',
      'And at the machine the urea diffused out of the blood while the glucose stayed, because the fluid had the same concentration of glucose as healthy blood. Thank you!',
    ],
  },
  {
    id: 'body-tall-and-short',
    giver: 'body-nurse',
    title: 'Tall and short',
    summary: 'A board of pea plants beside the cell nucleus has a puzzle: two tall parents with a short offspring.',
    requires: 'body-nerves-and-kidneys',
    steps: [
      { text: 'Work the Punnett board beside the cell nucleus', kind: 'station', targets: ['body-punnett'] },
      { text: 'Go back to Nurse Hui Min beside the mouth', kind: 'talk', targets: ['body-nurse'] },
    ],
    offer: [
      'One last puzzle, and it is about genes.',
      'Beside the cell nucleus, next to the DNA bench, is a board with pea plants. On it two tall pea plants are crossed, and one of their offspring is short.',
      'Could you find out how that can happen? There is a mystery plant to identify as well.',
    ],
    reminder: ['The Punnett board is on the path near the left knee, beside the cell nucleus and next to the DNA bench.'],
    thanks: [
      'Both tall parents were Tt, so each could pass on a t. The short plant got a t from each of them.',
      'And the test cross showed that the mystery plant was Tt as well. You have worked every model in the Body hall. Thank you!',
    ],
  },
];

export const badges: Badge[] = [
  { id: 'body-right-through', title: 'Right through', text: 'Follow a meal and a breath through the giant body.' },
  {
    id: 'body-explorer',
    title: 'Body explorer',
    text: 'Complete all eight stations in the Body hall.',
    stations: ['body-heart', 'body-lungs', 'body-enzymes', 'body-exercise', 'body-dialysis', 'body-reflex', 'body-dna', 'body-punnett'],
  },
];
