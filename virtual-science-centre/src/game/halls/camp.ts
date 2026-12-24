// The stargazers' camp's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'camp-astronomer',
    name: 'Dr Lin Wei',
    role: 'Astronomer',
    idle: [
      'Lie down on one of the loungers round the red lantern, and look straight up. That is how the camp got its name.',
      'The telescope is on the deck on top of the hill. The path round the foot of the hill passes the other five stations.',
      'There are only red lamps on this side, and no white ones. Give your eyes some time, and you will see more and more stars.',
    ],
  },
];

/** being at the camp once it is night */
export const visits: string[] = ['camp-night'];

export const quests: Quest[] = [
  {
    id: 'camp-after-dark',
    giver: 'camp-astronomer',
    title: 'Come back after dark',
    summary: 'The camp wakes up at night. Dr Lin Wei would like you to try the singing place while the hill gets dark.',
    steps: [
      { text: 'Be at the Stargazers’ camp after 7 pm, when it gets dark', kind: 'visit', targets: ['camp-night'] },
      { text: 'Find out at the singing place how a song gets across the camp', kind: 'station', targets: ['camp-singing'] },
      { text: 'Go back to Dr Lin Wei at the foot of the hill', kind: 'talk', targets: ['camp-astronomer'] },
    ],
    offer: [
      'Hello, and welcome to the Stargazers’ camp. I am Dr Lin Wei, and I look after the telescope.',
      'By day this is a quiet place. Everything here happens after dark, so come back after 7 pm. You can set the clock at the top of your screen.',
      'Your eyes need some time to get used to the dark. While you wait, go to the singing place, on the grass past the loungers, and send a song across to the rock face.',
    ],
    reminder: ['Our stations open at 7 pm. The singing place is on the grass to the south-west, by the clap boards.'],
    thanks: ['I could hear you from here, and then I heard you again from the rock face.', 'And you found out how far away that rock is without walking there. You did it after dark, too. Thank you!'],
    badge: 'camp-night-owl',
  },
  {
    id: 'camp-first-look-up',
    giver: 'camp-astronomer',
    title: 'First look up',
    summary: 'Dr Lin Wei has set up the telescope on the star hill, and wants to show you the sky over Singapore.',
    steps: [
      { text: 'Look at the sky from the deck on top of the star hill', kind: 'station', targets: ['camp-stargazing'] },
      { text: 'Visit the planets station on the path round the hill', kind: 'station', targets: ['camp-planets'] },
      { text: 'Go back to Dr Lin Wei at the foot of the hill', kind: 'talk', targets: ['camp-astronomer'] },
    ],
    offer: [
      'Good evening. This hill is the darkest place in the centre. That is why we keep only red lamps here.',
      'Start on the deck at the top, then come down and take the path round the foot of the hill to the planets.',
      'The stations open at 7 pm. If it is still light, wait for the night or set the clock.',
    ],
    reminder: ['The path goes up the hill on this side. The planets are on the path round its foot, to the north-west.'],
    thanks: ['Now you know your way about up there. There is a lot more to see on this path. Thank you!'],
  },
  {
    id: 'camp-long-story',
    giver: 'camp-astronomer',
    title: 'A very long story',
    summary: 'Three stations on the path tell of the stars, of the beginning of the Universe and of what nobody has seen yet.',
    requires: 'camp-first-look-up',
    steps: [
      { text: 'Visit the three stations on the far side of the hill: the life of a star, the Big Bang and dark matter', kind: 'station', targets: ['camp-star-life', 'camp-big-bang', 'camp-dark-matter'] },
      { text: 'Go back to Dr Lin Wei at the foot of the hill', kind: 'talk', targets: ['camp-astronomer'] },
    ],
    offer: ['You have seen what is up there. Would you like to know where it all came from?', 'Follow the path round the hill. The next three stations tell one long story, and scientists are still working on the end of it.'],
    reminder: ['The three stations are on the far side of the hill: the life of a star, then the Big Bang, then dark matter.'],
    thanks: ['The best part of my work is that some of the questions are still open. Perhaps you will answer one of them. Thank you!'],
  },
  {
    id: 'camp-signs-and-stars',
    giver: 'camp-astronomer',
    title: 'Signs and stars',
    summary: 'Visitors keep asking Dr Lin Wei about star signs. One station on the path looks at them the way a scientist does.',
    requires: 'camp-first-look-up',
    steps: [
      { text: 'Visit the zodiac station on the path round the hill', kind: 'station', targets: ['camp-zodiac'] },
      { text: 'Go back to Dr Lin Wei at the foot of the hill', kind: 'talk', targets: ['camp-astronomer'] },
    ],
    offer: ['Every night somebody asks me for their star sign. I am an astronomer, and that is a different thing from an astrologer.', 'There is a station about it, on the path to the south-west of the hill. Have a look, and make up your own mind.'],
    reminder: ['The zodiac station is on the path round the hill, on the south-west side.'],
    thanks: ['A claim is worth testing, however old it is and however many people like it. Thank you!'],
  },
];

export const badges: Badge[] = [
  { id: 'camp-night-owl', title: 'Night owl', text: 'Come back to the camp at night and send a song across to the rock face.' },
  {
    id: 'camp-stargazer',
    title: 'Stargazer',
    text: 'Complete all six stations on the star hill.',
    stations: ['camp-stargazing', 'camp-planets', 'camp-star-life', 'camp-big-bang', 'camp-dark-matter', 'camp-zodiac'],
  },
];

export const minigames: MiniGame[] = [
  {
    id: 'star-names',
    title: 'Name that constellation',
    blurb: 'Join the stars of a constellation by hand, or name the one you see: eight charts of the real sky.',
    rules: [
      'In half of the rounds you see a piece of the real sky and four names. Choose the right one. You may have the lines drawn first, but then the answer is worth half.',
      'In the other half you get a drawing of a constellation. Find it among the stars and join them.',
      '20 points a round. A wrong line costs 5 points, but a finished figure always brings at least 5.',
      'The charts get harder, and later ones are turned, as in the real sky.',
    ],
    requires: 'camp-stargazing',
    page: 'star-names',
    seconds: null,
    rounds: 8,
    round: 'Round',
    length: '8 rounds',
    ending: 'the eighth round is over',
    how: { touch: 'Drag from star to star, or tap one star and then the next.', keys: 'Drag from star to star. Or move with the arrow keys, and press Space to start a line and to join the next star.' },
    noScore: 'Join or name one constellation to score.',
    medals: { bronze: 60, silver: 105, gold: 140 },
    maxScore: 160,
  },
];
