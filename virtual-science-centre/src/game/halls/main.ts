// The main building's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'main-host',
    name: 'Ms Devi',
    role: 'Information desk',
    idle: [
      'The back door leads to the campus, with the halls all round it. The front door leads to the Arrival plaza.',
      'Your medals hang on the blue wall in the west wing. There is a hook for every badge.',
      'Would you like a new look? Stand in front of the changing mirror in the west wing.',
      'The portraits are on the north wall. Each one has a panel you can read.',
    ],
  },
];
/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` */
export const visits: string[] = ['main-directory', 'main-honours', 'main-mirror'];
export const quests: Quest[] = [
  {
    id: 'main-look-round',
    giver: 'main-host',
    title: 'Look round the main building',
    summary: 'Find the directory, the hall of honours and the changing mirror.',
    steps: [
      { text: 'Find the directory, the hall of honours and the changing mirror', kind: 'visit', targets: ['main-directory', 'main-honours', 'main-mirror'] },
      { text: 'Go back to Ms Devi at the information desk', kind: 'talk', targets: ['main-host'] },
    ],
    offer: [
      'Welcome to the main building. I am Ms Devi, and this is the information desk.',
      'Three things here are for you. The directory on the east wall shows every part of the centre. The hall of honours on the west wall keeps your medals. The mirror beside it lets you change your look.',
      'Have a look at all three, then come back to me.',
    ],
    reminder: ['The directory is on the east wall. The hall of honours and the changing mirror are in the west wing.'],
    thanks: ['Now you know your way round the building. Come in whenever you want to check your medals.'],
  },
  {
    id: 'main-ten-swings',
    giver: 'main-host',
    title: 'Ten swings',
    summary: 'Find out what sets the time of a swing.',
    requires: 'main-look-round',
    badge: 'timekeeper',
    steps: [
      { text: 'Time the giant pendulum under the dome', kind: 'station', targets: ['main-pendulum'] },
      { text: 'Go back to Ms Devi at the information desk', kind: 'talk', targets: ['main-host'] },
    ],
    offer: ['Everyone who comes in stops to watch the giant pendulum. Many of them ask me what sets the time of a swing.', 'You can find out. It comes with a stop-clock, two more balls and a winch. Step into the glowing ring under the dome.'],
    reminder: ['The pendulum hangs under the dome, in the middle of the building. Step into the glowing ring beside it.'],
    thanks: ['Thank you. Now I know what to tell our visitors.'],
  },
];
export const badges: Badge[] = [{ id: 'timekeeper', title: 'Timekeeper', text: 'Find out for Ms Devi what sets the time of a swing.' }];
/** the run round the campus, started at the post by the centre square's pool (its course is in src/minigames/games/island-dash.model.ts) */
export const minigames: MiniGame[] = [
  {
    id: 'island-dash',
    title: 'Museum dash',
    blurb: 'Run round the campus through every gate, against the clock.',
    rules: [
      'Go through the 18 gates in order. The next gate glows, and the arrow at your feet points to it.',
      'Jump the hurdles. A hurdle you touch takes 2 seconds off the clock.',
      '20 points for each gate. At the finish, every full second left on the clock adds 5 more.',
    ],
    requires: 'campus-generator',
    open: true,
    seconds: 180,
    round: 'Gate',
    length: '180 seconds on the clock',
    ending: 'you reach the finish or time is up',
    how: { touch: 'Run with the stick on the left, and use the jump button on the right as you go.', keys: 'Run with W, A, S, D and Shift. Jump with Space.' },
    noScore: 'Go through a gate to score.',
    medals: { bronze: 660, silver: 860, gold: 960 },
    maxScore: 1150,
  },
];
