// The Chinese medicine hall's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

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

/** joining the exercise class: the mini-game reports it as `mini-` and its id */
export const visits: string[] = ['mini-baduanjin'];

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
  { id: 'tcm-classmate', title: 'Classmate', text: 'Follow the eight movements with Mdm Lau\'s class.' },
  {
    id: 'tcm-four-arts',
    title: 'Four arts',
    text: 'Complete all four stations in the Chinese medicine hall.',
    stations: ['tcm-tuina', 'tcm-acupuncture', 'tcm-herbs', 'tcm-baduanjin'],
  },
];
