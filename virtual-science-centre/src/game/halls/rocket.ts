// The Launch pad's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'rocket-engineer',
    name: 'Ms Kavitha',
    role: 'Launch engineer',
    idle: [
      'The rocket flies itself back to its launch table after every launch. Give it a moment and it is ready to go again.',
      'The lift in the gantry goes all the way up to the crew capsule. Step into the car, send it up, and walk across the access arm.',
      'Each bay of the gravity exhibit by the north wall has its own gravity. Stand on the pad in front of a bay and jump.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'rocket-launch',
    giver: 'rocket-engineer',
    title: 'Launch day',
    summary: 'The rocket is fuelled and Ms Kavitha needs someone at launch control.',
    steps: [
      { text: 'Step into launch control on the viewing deck and send the rocket up', kind: 'station', targets: ['rocket-lift-off'] },
      { text: 'Go back to Ms Kavitha on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'Hello! I am Kavitha, the launch engineer on this pad.',
      'The rocket is fuelled and ready, and I have my hands full. Would you take launch control? It is the mount with the screen and the red lever, here on the deck.',
      'Push the thrust lever up, and keep an eye on the graph of acceleration while the rocket climbs.',
    ],
    reminder: ['Launch control is on this deck, by the rail that faces the rocket. Step into its glowing ring and push the red lever up.'],
    thanks: ['A clean launch!', 'It took more thrust than weight to leave the table, and the acceleration kept growing as the fuel burnt. The rocket is on its way back for the next visitor.'],
  },
  {
    id: 'rocket-crew',
    giver: 'rocket-engineer',
    title: 'Ready for space',
    summary: 'New crew find out two things before they fly: what happens to their weight, and why they need a radio.',
    requires: 'rocket-launch',
    steps: [
      { text: 'Try the gravity bays and the bell jar, on the north side of the pad', kind: 'station', targets: ['rocket-weigh-yourself', 'rocket-space-radio'] },
      { text: 'Go back to Ms Kavitha on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'You launched it well. Now for what every new crew member finds out before flying.',
      'Go down the ramp to the north side of the pad. Carry the 5 kg mass round the three gravity bays, and pump the air out of the bell jar.',
      'Then come and tell me which readings changed, and what still got across the jar.',
    ],
    reminder: ['The gravity bays and the bell jar are on the floor by the north wall, either side of the path from the tunnel. Step into the glowing ring at each.'],
    thanks: [
      'So the mass stayed 5 kg in every bay, and only its weight changed.',
      'And the sound of the bell faded as the air left the jar, while the radio signal still got across. You are ready: ride the gantry lift up and step into the crew capsule.',
    ],
  },
];

export const badges: Badge[] = [];
