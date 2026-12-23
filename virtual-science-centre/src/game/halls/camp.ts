// The stargazers' camp's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'camp-leader',
    name: 'Mr Zain',
    role: 'Camp leader',
    idle: [
      'Welcome to the camp. The stage is behind the fire, the singing place is on the grass to the south-west, and the star hill is to the east.',
      'We light the fire at dusk, and the stations open at 7 pm. By day it is a good place to sit.',
    ],
  },
  {
    id: 'camp-astronomer',
    name: 'Dr Lin Wei',
    role: 'Astronomer',
    idle: [
      'The telescope is on the deck on top of the hill. The path round the foot of the hill passes the other five stations.',
      'There are only red lamps on this side, and no white ones. Give your eyes some time, and you will see more and more stars.',
    ],
  },
  {
    id: 'camp-singer',
    name: 'Aisyah',
    role: 'Choir singer',
    idle: ['We practise on this stage every evening. The eight chime bars go up from low do to high do.', 'Take the challenge at the post beside the stage if you want to sing along. It is best with the sound on.'],
  },
];

/** being at the camp once it is night, and the choir's game: a game is reported as `mini-` and its id */
export const visits: string[] = ['camp-night', 'mini-campfire-choir'];

export const quests: Quest[] = [
  {
    id: 'camp-after-dark',
    giver: 'camp-leader',
    title: 'Come back after dark',
    summary: 'The camp wakes up at night. Mr Zain needs a hand at the fire and at the singing place.',
    steps: [
      { text: 'Be at the Stargazers’ camp after 7 pm, when the fire is lit', kind: 'visit', targets: ['camp-night'] },
      { text: 'Find out at the campfire how its heat reaches you', kind: 'station', targets: ['camp-campfire'] },
      { text: 'Find out at the singing place how a song gets across the camp', kind: 'station', targets: ['camp-singing'] },
      { text: 'Go back to Mr Zain by the fire', kind: 'talk', targets: ['camp-leader'] },
    ],
    offer: [
      'Hello, and welcome to the Stargazers’ camp. I am Mr Zain, and I look after the fire.',
      'By day this is a quiet place. Everything here happens after dark, so come back after 7 pm. You can set the clock at the top of your screen.',
      'When the fire is burning, push the poker and the stick into the embers for me. Then go to the singing place, on the grass to the south-west.',
    ],
    reminder: ['Our stations open at 7 pm. The first one is the fire itself, and the singing place is on the grass to the south-west, by the clap boards.'],
    thanks: [
      'So it is radiation that keeps us warm on these benches, while the hot air goes straight up.',
      'And you found out how far away the rock face is without walking there. You did all that after dark, too. Thank you!',
    ],
    badge: 'camp-night-owl',
  },
  {
    id: 'camp-one-more-voice',
    giver: 'camp-singer',
    title: 'One more voice',
    summary: 'The choir is one voice short tonight. Aisyah wants to hear you on the chime bars.',
    requires: 'camp-after-dark',
    steps: [
      { text: 'Play Campfire choir at the challenge post beside the stage', kind: 'visit', targets: ['mini-campfire-choir'] },
      { text: 'Tell Aisyah on the stage how it went', kind: 'talk', targets: ['camp-singer'] },
    ],
    offer: [
      'Hi, I am Aisyah. One of our singers is away tonight, so we are one voice short.',
      'Can you take their part on the chime bars? I sing, and you play the notes back to me.',
      'Go to the post beside the stage when you are ready. If you cannot hear the notes, watch the bars. They light up and show you every tune.',
    ],
    reminder: ['The challenge post is beside the stage, on the side of the star hill.'],
    thanks: ['That was lovely. The longer the bar, the lower the note: after a while your hand knows where to go.', 'You can join us any evening. Thank you!'],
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
      'Good evening. I am Dr Lin Wei, and this hill is the darkest place in the centre. That is why we keep only red lamps here.',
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
  { id: 'camp-night-owl', title: 'Night owl', text: 'Come back to the camp at night and help Mr Zain at the fire and at the singing place.' },
  {
    id: 'camp-stargazer',
    title: 'Stargazer',
    text: 'Complete all six stations on the star hill.',
    stations: ['camp-stargazing', 'camp-planets', 'camp-star-life', 'camp-big-bang', 'camp-dark-matter', 'camp-zodiac'],
  },
];

export const minigames: MiniGame[] = [
  {
    id: 'campfire-choir',
    title: 'Campfire choir',
    blurb: 'Listen to the singer and play the notes back on eight chime bars, for 75 seconds.',
    rules: [
      'Best with sound on. First say whether the second note is higher or lower, then find single notes, then play back tunes of four and five notes.',
      'Strike a chime bar to answer. The longer the bar, the lower its note.',
      'After a miss the bars light up and show you the notes, so you can also learn every tune by eye. Then you have a second try for half the points.',
      '5, 10 and 20 points for the three kinds of round, and a few more for a quick answer.',
    ],
    requires: 'camp-singing',
    seconds: 75,
    round: 'Round',
    length: '75 seconds',
    ending: 'time is up',
    how: { touch: 'Tap a chime bar to strike it, or use the buttons.', keys: 'Click a chime bar to strike it, or choose one with the left and right arrow keys and press Space. The up arrow plays the notes again.' },
    noScore: 'Play one round right to score.',
    medals: { bronze: 30, silver: 80, gold: 150 },
    maxScore: 420,
  },  {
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
