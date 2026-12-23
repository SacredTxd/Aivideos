// The arrival plaza's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'gate-host',
    name: 'Auntie Mei',
    role: 'Welcome desk',
    idle: [
      'The way to the science centre is through the big arch. The hotel is east of the plaza and the camp is south of it.',
      'If you want to know the time, have a look at the sundial. It is right as long as the Sun is out.',
      'Lost? The plan is on the board next to the arch.',
    ],
  },
];
/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` */
export const visits: string[] = ['gate-sundial'];
export const quests: Quest[] = [
  {
    id: 'first-visit',
    giver: 'gate-host',
    title: 'First visit',
    summary: 'Go through the arch and say hello to Kai, who is waiting at the forecourt.',
    badge: 'first-visit',
    steps: [{ text: 'Go through the arch, follow the path to the forecourt and talk to Kai', kind: 'talk', targets: ['guide'] }],
    offer: [
      'Welcome to the science centre! Everyone here calls me Auntie Mei. Walk with W, A, S and D and jump with Space, or use the stick and the buttons on a touch screen. Press E beside a person to talk, or beside a thing to use it.',
      'The clock at the top of your screen shows the time here. There is a bed for you at the hotel, on the east side of this plaza. Be in it by midnight.',
      'Now go through the big arch and follow the path. Kai is waiting for you at the forecourt.',
    ],
    reminder: ['Go through the arch and along the path by the hedge, then turn right up the main path. Kai is at the forecourt, in front of the main building.'],
    thanks: ['You found Kai. Enjoy the rest of your visit!'],
  },
];
export const badges: Badge[] = [{ id: 'first-visit', title: 'First visit', text: 'Come in through the arch and meet Kai at the forecourt.' }];
export const minigames: MiniGame[] = [];
