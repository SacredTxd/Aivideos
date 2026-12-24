// The Chinese medicine hall's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'tcm-physician',
    name: 'Physician Koh',
    role: 'TCM physician',
    idle: [
      'Welcome to the Chinese medicine hall. The herb counter is on your right as you come in, the bronze figure is on your left, and the tuina bench is at the back.',
      'Do you see the lines on the porch columns? They are an old wish of medicine shops: may nobody in the world be ill, even if the medicines gather dust on the shelf.',
    ],
  },
  {
    id: 'tcm-leader',
    name: 'Mdm Lau',
    role: 'Exercise class leader',
    idle: ['We meet on this court every morning, rain or shine. When it rains, we squeeze under the porch!', 'Everyone follows at their own pace. The movements are slow, so there is time to watch first.'],
  },
];

/**
 * Joining the exercise class, and matching the drawn tongues: a mini-game reports itself as `mini-` and its id. The
 * last three are reported by the pages of the drawers, the chart and the scroll, once enough of them has been read.
 */
export const visits: string[] = ['mini-baduanjin', 'mini-tongue-check', 'tcm-saw-drawers', 'tcm-saw-chart', 'tcm-saw-scroll'];

/** the tongue reader, a page of its own (src/pages/tongue-check.ts): points only for matching drawn tongues */
export const minigames: MiniGame[] = [
  {
    id: 'tongue-check',
    title: 'Tongue diagnosis',
    prompt: 'Start tongue diagnosis',
    blurb: 'Match drawn tongues to the names that Chinese medicine gives them.',
    rules: [
      'Six rounds, each with four drawn tongues and four names. Drag each tongue to its name.',
      '10 points at the first try, 5 at the second and 2 at the third.',
      'A round without a mistake earns up to 10 more for speed.',
    ],
    requires: 'tcm-pulse',
    open: true,
    page: 'tongue-check',
    seconds: null,
    rounds: 6,
    round: 'Round',
    length: 'six rounds',
    ending: 'all six rounds are done',
    how: { touch: 'Drag a tongue to its name, or tap a tongue and then a name.', keys: 'Drag a tongue to its name, or choose both with Tab and Enter.' },
    noScore: 'Match a tongue to score.',
    medals: { bronze: 140, silver: 200, gold: 250 },
    maxScore: 300,
  },
];

export const quests: Quest[] = [
  {
    id: 'tcm-pot-of-tea',
    giver: 'tcm-physician',
    title: 'A pot for the class',
    summary: 'Physician Koh wants a pot of chrysanthemum and wolfberry tea ready for when the exercise class ends.',
    steps: [
      { text: 'Weigh, boil and strain the tea at the herb counter', kind: 'station', targets: ['tcm-herbs'] },
      { text: 'Go back to Physician Koh inside the Chinese medicine hall', kind: 'talk', targets: ['tcm-physician'] },
    ],
    offer: [
      'Come in, come in. I am Physician Koh, and this is my hall.',
      'The exercise class outside finishes soon, and they always come in thirsty. Could you make them a pot of chrysanthemum and wolfberry tea?',
      'Everything is at the herb counter, in front of the wall of drawers. The slip on the counter says how much to weigh.',
    ],
    reminder: ['The herb counter is on your right as you come in, in front of the wall of drawers. Step into the glowing ring and follow the slip.'],
    thanks: [
      'Six grams and twelve grams, with one small weight. You have a steady hand.',
      'And you saw that fanning harder gives more steam, not hotter water. So a gentle fire is enough once it boils. Thank you!',
    ],
  },
  {
    id: 'tcm-thumb-and-needle',
    giver: 'tcm-physician',
    title: 'Practice and proof',
    summary: 'Before a student may treat anyone, they practise. Physician Koh asks for a try at the rice bag and at the bronze figure.',
    requires: 'tcm-pot-of-tea',
    steps: [
      { text: 'Push on the rice bag at the tuina bench, at the back of the hall', kind: 'station', targets: ['tcm-tuina'] },
      { text: 'Sit the examination at the bronze figure and run the fair test', kind: 'station', targets: ['tcm-acupuncture'] },
      { text: 'Go back to Physician Koh inside the Chinese medicine hall', kind: 'talk', targets: ['tcm-physician'] },
    ],
    offer: [
      'Nobody here starts on people. Students of tuina begin on a bag of rice, and long ago students of acupuncture sat their examination on a bronze figure.',
      'Try both. The tuina bench is at the back of the hall, and the bronze figure stands by the opposite wall.',
      'Beside the figure is a second part that I care about even more: the fair test. Finding a point is one thing. Finding out whether a needle there helps is another.',
    ],
    reminder: ['The tuina bench is at the back of the hall, on the right. The bronze figure is on the left as you come in.'],
    thanks: [
      'The same push, and the thumb sank much deeper than the palm: a smaller area, so a greater pressure.',
      'And you compared real needles with sham needles, not only with no needles. That is the question to ask of any treatment, old or new. Thank you!',
    ],
  },
  {
    id: 'tcm-look-and-feel',
    giver: 'tcm-physician',
    title: 'Look, then feel',
    summary: 'Physician Koh examines with the eyes and the fingertips. Match the drawn tongues, then find a pulse and count it.',
    requires: 'tcm-pot-of-tea',
    steps: [
      { text: 'Match the drawn tongues to their names at the tongue diagnosis stand, beside the front door', kind: 'visit', targets: ['mini-tongue-check'] },
      { text: 'Find and count the pulse at the pulse table, by the south wall', kind: 'station', targets: ['tcm-pulse'] },
      { text: 'Go back to Physician Koh inside the Chinese medicine hall', kind: 'talk', targets: ['tcm-physician'] },
    ],
    offer: [
      'When someone comes to me, I look first, and I put my fingers on the wrist later. Would you like to try both?',
      'The stand with the mirror, just outside the front door, opens my book of drawn tongues. See if you can match all of them to their names.',
      'Then come to the pulse table, just behind me. Bring a steady hand, and count every beat.',
    ],
    reminder: ['The tongue diagnosis stand is on the porch, on your right as you go out by the front door. The pulse table stands by the wall behind me.'],
    thanks: ['Seventy-two at rest, and a hundred and thirty-two after the stairs. Your fingers found the right place.', 'And remember that two physicians may read the same tongue or the same pulse differently. That is why I count, and why I ask questions too. Thank you!'],
  },
  {
    id: 'tcm-moxa-smoke',
    giver: 'tcm-physician',
    title: 'Why the bench is outside',
    summary: 'The moxa bench stands out in the court. Make a stick there by hand, and find how far it must stay from the skin.',
    requires: 'tcm-pot-of-tea',
    badge: 'tcm-steady-hands',
    steps: [
      { text: 'Make a moxa stick and test it at the bench in the court', kind: 'station', targets: ['tcm-moxibustion'] },
      { text: 'Tell Physician Koh what the foil did', kind: 'talk', targets: ['tcm-physician'] },
    ],
    offer: [
      'Do you smell something like burnt leaves? That is moxa. I keep the bench out in the court, because of the smoke.',
      'You can make a stick there yourself, from the dried leaf to the last bit of glue. The skin at the end is a model, with a thermometer on it.',
      'This is only for the museum. With real people it is work for trained hands.',
    ],
    reminder: ['The moxa bench is out in the court, on the north side, beside the garden gate.'],
    thanks: ['So the foil stopped the infrared radiation, and the skin cooled at once. Now you know what does most of the warming.', 'And four centimetres was warm, while two was far too hot. A small distance makes a great difference. Thank you!'],
  },
  {
    id: 'tcm-read-the-walls',
    giver: 'tcm-physician',
    title: 'Read the walls',
    summary: 'The drawers, the chart and the scroll in the hall all open up for anyone who stops to look. Read all three.',
    requires: 'tcm-pot-of-tea',
    badge: 'tcm-well-read',
    steps: [
      { text: 'Slide open five drawers, press five points on the chart, and read all four parts of the scroll', kind: 'visit', targets: ['tcm-saw-drawers', 'tcm-saw-chart', 'tcm-saw-scroll'] },
      { text: 'Go back to Physician Koh inside the Chinese medicine hall', kind: 'talk', targets: ['tcm-physician'] },
    ],
    offer: [
      'People walk past my walls every day and never stop. Will you be the one who stops?',
      'Three of the drawers are standing open at the end of the wall. The chart hangs beside them, and the scroll with four characters is on the west wall, past my table.',
      'You will find old ideas there, tested ones, and a few very odd ones. Each page tells you which is which.',
    ],
    reminder: ['The open drawers and the chart are on the north wall. The scroll with four characters is on the west wall, at the back.'],
    thanks: ['All three! Now you know more about my walls than most of my visitors.', 'And you saw how the pages keep tradition and tests apart. Do the same with everything you read. Thank you!'],
  },
  {
    id: 'tcm-morning-class',
    giver: 'tcm-leader',
    title: 'Join the class',
    summary: 'Mdm Lau has room in the front row. First find out why everyone stands so wide, then follow the eight movements.',
    steps: [
      { text: 'Topple the wooden figure on the tilting board, at the south side of the court', kind: 'station', targets: ['tcm-baduanjin'] },
      { text: 'Join the morning class at the challenge post on the court', kind: 'visit', targets: ['mini-baduanjin'] },
      { text: 'Tell Mdm Lau how it went', kind: 'talk', targets: ['tcm-leader'] },
    ],
    offer: [
      'Good morning! I am Mdm Lau. There is room for one more in the front row.',
      'Newcomers always ask why we stand so wide. The tilting board at the south side of the court will show you: go and topple the wooden figure.',
      'Then come to the post by the path and join us. If your device has a camera, you can do the movements yourself, and your place in the row will move as you move. If not, you can follow by hand.',
    ],
    reminder: ['The tilting board is at the south side of the court. The post for joining the class is by the path, at the north side.'],
    thanks: ['You kept up with all of us! A wide base and a low centre of gravity: now you know why we stand the way we do.', 'The class is here every morning. Come back and see how close you can follow. Thank you!'],
    badge: 'tcm-classmate',
  },
];

export const badges: Badge[] = [
  { id: 'tcm-steady-hands', title: 'Steady hands', text: 'Make a moxa stick and find the distance that keeps the skin safe.' },
  { id: 'tcm-well-read', title: 'Well read', text: 'Read the drawers, the chart and the scroll in the Chinese medicine hall.' },
  { id: 'tcm-classmate', title: 'Classmate', text: 'Follow the eight movements with Mdm Lau\'s class.' },
  {
    id: 'tcm-four-arts',
    title: 'Four arts',
    text: 'Complete the stations on tuina, acupuncture, herbs and Baduanjin.',
    stations: ['tcm-tuina', 'tcm-acupuncture', 'tcm-herbs', 'tcm-baduanjin'],
  },
];
