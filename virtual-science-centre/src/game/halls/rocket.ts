// The Launch pad's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'rocket-engineer',
    name: 'Ms Farah',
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
    summary: 'The rocket is fuelled and Ms Farah needs someone at launch control.',
    steps: [
      { text: 'Step into launch control on the viewing deck and send the rocket up', kind: 'station', targets: ['rocket-lift-off'] },
      { text: 'Go back to Ms Farah on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'Hello! I am Farah, the launch engineer on this pad.',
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
      { text: 'Go back to Ms Farah on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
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
  {
    id: 'rocket-engines',
    giver: 'rocket-engineer',
    title: 'What pushes a rocket?',
    summary: 'Two exhibits on the west apron show what drives the rocket and what it carries in its tanks.',
    requires: 'rocket-crew',
    steps: [
      { text: 'Cross to the west apron and try the exhaust chamber and the fuel tank bench', kind: 'station', targets: ['rocket-exhaust', 'rocket-fuel-tanks'] },
      { text: 'Go back to Ms Farah on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'People often ask me what a rocket pushes against once it has left the air behind.',
      'Go round to the west apron, on the far side of the rocket from this deck. Fire the model rocket in the clear chamber with the air in, then pump the air out and fire it again.',
      'The fuel tank bench is beside it. Break and make the bonds, then squeeze and cool the gas. Come and tell me what you find.',
    ],
    reminder: ['The exhaust chamber and the fuel tank bench are on the west apron, on the far side of the rocket from this deck. Step into the glowing ring at each.'],
    thanks: [
      'The same acceleration with the air pumped out. The gas pushes the rocket and the rocket pushes the gas, so no air is needed.',
      'And you saw why the tanks hold liquids: squeezed and cooled, the same particles take up far less room.',
    ],
  },
  {
    id: 'rocket-home',
    giver: 'rocket-engineer',
    title: 'The way home',
    summary: 'A crew needs electricity in orbit and a cool cabin on the way down.',
    requires: 'rocket-engines',
    steps: [
      { text: 'Turn the solar panel on the north side of the pad and run the fuel cell', kind: 'station', targets: ['rocket-solar-panels'] },
      { text: 'Ride the gantry lift to the top and test the heat shield tiles', kind: 'station', targets: ['rocket-heat-shield'] },
      { text: 'Go back to Ms Farah on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'Two last jobs before I sign you off as crew.',
      'On the north side of the pad there is a solar panel under a lamp, with a fuel cell beside it. Find out how to get the most power from the panel.',
      'Then ride the gantry lift to the top. The heat shield bench is up there: test the tiles and fit the best one to the capsule.',
    ],
    reminder: ['The solar panel is on the floor by the north wall. The heat shield bench is at the top of the gantry: step into the lift car and send it up.'],
    thanks: [
      'The panel gave the most power when it faced the lamp, and the fuel cell gave out nothing but water.',
      'And the tile that is a poor thermal conductor kept the cabin wall cool. You have worked every exhibit on this pad. Welcome to the crew!',
    ],
  },
];

export const badges: Badge[] = [
  {
    id: 'launch-crew',
    title: 'Launch crew',
    text: 'Complete all seven experiments on the Launch pad.',
    stations: ['rocket-lift-off', 'rocket-exhaust', 'rocket-fuel-tanks', 'rocket-weigh-yourself', 'rocket-heat-shield', 'rocket-space-radio', 'rocket-solar-panels'],
  },
];
