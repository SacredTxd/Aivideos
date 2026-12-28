// The arrival plaza's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'gate-host',
    name: 'Auntie Mei',
    role: 'Welcome desk',
    idle: [
      'The main building is straight ahead, past the flags. The hotel is east of the plaza and the camp is south of it.',
      'If you want to know the time, have a look at the sundial. It is right as long as the Sun is out.',
      'Lost? The plan is on the board beside the flags.',
    ],
  },
  {
    id: 'gate-cook',
    name: 'Uncle Osman',
    role: 'Food stand',
    idle: [
      'Burgers and cola, and a question with every order.',
      'Ice first, then pour slowly. Otherwise half of the cola ends up on the counter.',
      'A good recipe is an equation. You only have to balance it once.',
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
    summary: 'Walk through the main building and say hello to Kai, who is waiting at the centre square.',
    badge: 'first-visit',
    steps: [{ text: 'Go in at the front of the main building and out at the back, follow the path to the centre square and talk to Kai', kind: 'talk', targets: ['guide'] }],
    offer: [
      'Welcome to the science centre! Everyone here calls me Auntie Mei. Walk with W, A, S and D and jump with Space, or use the stick and the buttons on a touch screen. Press E beside a person to talk, or beside a thing to use it.',
      'The clock at the top of your screen shows the time here. There is a bed for you at the hotel, on the east side of this plaza. Be in it by midnight.',
      'Now go straight ahead into the main building and out at the back. Kai is waiting for you at the centre square.',
    ],
    reminder: ['Go out at the back of the main building, turn left along the path, then right up the main path. Kai is at the centre square, beside the big map.'],
    thanks: ['You found Kai. Enjoy the rest of your visit!'],
  },
  {
    id: 'gate-science-lunch',
    giver: 'gate-cook',
    title: 'Science on the side',
    summary: 'Uncle Osman sells burgers and cola and wants to know what is going on in them. Five benches stand beside the food stand.',
    badge: 'gate-science-lunch',
    steps: [
      { text: 'Find out why ice floats on cola', kind: 'station', targets: ['gate-ice'] },
      { text: 'Find out why cola fizzes over, and what presses in a sealed bottle', kind: 'station', targets: ['gate-fizz', 'gate-bottle'] },
      { text: 'Build burgers until something runs out', kind: 'station', targets: ['gate-burger'] },
      { text: 'Measure how much energy is in a burger', kind: 'station', targets: ['gate-bomb'] },
      { text: 'Go back to Uncle Osman at the food stand', kind: 'talk', targets: ['gate-cook'] },
    ],
    offer: [
      'Welcome! Before you order, help me with something. Every day I drop ice into cola and it foams over. Every day I run out of cheese before I run out of buns. There must be a reason.',
      'The five benches beside my stand are for finding out. Start with the ice and work your way down to the burger. Then come and explain it to me.',
    ],
    reminder: ['The five benches stand in a row beside my stand, towards the camp. Come back when you have tried all five.'],
    thanks: ['So the ice only gives the bubbles a place to start, and the cheese is my limiting ingredient. I will buy more cheese. Thank you!'],
  },
];
export const badges: Badge[] = [
  { id: 'first-visit', title: 'First visit', text: 'Walk through the main building and meet Kai at the centre square.' },
  { id: 'gate-science-lunch', title: 'Science on the side', text: 'Find out for Uncle Osman what goes on in cola and burgers, at the five benches by the food stand.' },
];
export const minigames: MiniGame[] = [];
