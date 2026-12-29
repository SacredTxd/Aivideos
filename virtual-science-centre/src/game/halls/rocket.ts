// The Launch pad's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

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
  {
    id: 'rocket-moon',
    giver: 'rocket-engineer',
    title: 'Down gently',
    summary: 'The crew have a model lander to practise with, and Ms Farah wants to see you land it.',
    requires: 'rocket-home',
    badge: 'rocket-soft-landing',
    steps: [
      { text: 'Land the lander in the Moon yard, at the foot of the deck’s south ramp', kind: 'visit', targets: ['mini-moon-landing'] },
      { text: 'Go back to Ms Farah on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'Going up is one thing. Coming down is another, and the crew practise it here.',
      'Go down the south ramp of this deck. The Moon yard is in front of you, with a lander and a red thrust lever. Bring it down at 2 m/s or less.',
    ],
    reminder: ['The Moon yard is at the foot of the deck’s south ramp: grey ground in front of a black sky. Stand by the stopwatch to start.'],
    thanks: ['A safe landing. The crew will be pleased to have you on board.'],
  },
  {
    id: 'rocket-orbit',
    giver: 'rocket-engineer',
    title: 'A satellite for Singapore',
    summary: 'Your suit is ready. Fly to space, and take a satellite to its place above Singapore.',
    requires: 'rocket-crew',
    badge: 'rocket-orbit',
    steps: [
      { text: 'Press the launch button beside the spacesuit, east of the rocket, and find out if there is gravity in space', kind: 'station', targets: ['rocket-gravity'] },
      { text: 'Score in “Put it in orbit”, by the stopwatch beside the spacesuit', kind: 'visit', targets: ['mini-orbit'] },
      { text: 'Go back to Ms Farah on the viewing deck', kind: 'talk', targets: ['rocket-engineer'] },
    ],
    offer: [
      'This time you are not staying on the ground. There is a seat in the capsule for you.',
      'Your suit is on its stand by the launch table, just below this deck, with the launch button beside it. First find out whether there is any gravity up there.',
      'Then take a satellite up. It has to stay above Singapore, day and night.',
    ],
    reminder: ['The spacesuit and the launch button are on the floor of the pad, between this deck and the rocket. The stopwatch for the satellite is a few steps to the south of them.'],
    thanks: ['There is a new star over Singapore that never moves, and you put it there.', 'It is falling all the time, just as you were. It only never comes down.'],
  },
];

export const badges: Badge[] = [
  {
    id: 'launch-crew',
    title: 'Launch crew',
    text: 'Complete all eight experiments on the Launch pad.',
    stations: ['rocket-lift-off', 'rocket-exhaust', 'rocket-fuel-tanks', 'rocket-weigh-yourself', 'rocket-heat-shield', 'rocket-space-radio', 'rocket-solar-panels', 'rocket-gravity'],
  },
  { id: 'rocket-orbit', title: 'In orbit', text: 'Take a satellite to space, for Ms Farah.' },
  { id: 'rocket-soft-landing', title: 'Soft landing', text: 'Land safely in the Moon yard, for Ms Farah.' },
];

/** a score in a game is reported as a visit: a safe landing in the Moon yard, a satellite in orbit */
export const visits: string[] = ['mini-moon-landing', 'mini-orbit'];

export const minigames: MiniGame[] = [
  {
    id: 'moon-landing',
    title: 'Moon landing',
    blurb: 'Bring a lander down on the Moon, softly and with fuel to spare.',
    rules: [
      'The lander has a mass of 2000 kg. On the Moon it weighs 2000 kg × 1.6 N/kg = 3200 N. The mass of the fuel it burns is left out.',
      'The lever sets the thrust of the engine. With thrust below 3200 N the lander falls faster and faster. With thrust above 3200 N it slows down, and if you keep that up it starts to climb. At exactly 3200 N its speed stays the same.',
      'Three landings, from 40 m, 60 m and 80 m. Touch down at 2 m/s or less. A crash scores nothing.',
      'The softer you land and the more fuel you have left, the more points you win: up to 300, 300 and 400.',
    ],
    requires: 'rocket-weigh-yourself',
    seconds: null,
    rounds: 3,
    round: 'Landing',
    length: 'Three landings',
    ending: 'the third landing is over',
    how: { touch: 'Slide the red lever up and down, or use the buttons.', keys: 'Slide the red lever, or use the up and down arrow keys. Space starts each descent.' },
    noScore: 'Touch down at 2 m/s or less to score.',
    medals: { bronze: 400, silver: 700, gold: 880 },
    maxScore: 1000,
  },
  {
    id: 'orbit',
    title: 'Put it in orbit',
    blurb: 'Fly to space with a satellite, and bring it to its place above Singapore.',
    rules: [
      'You ride the rocket up and let a satellite go. From then on only the Earth’s gravity acts on it, and short burns of its engine.',
      'Round 1: find the speed that keeps it on a circle 1000 km up. You have four tries. If you like to work it out: in a circle the field strength g is also the acceleration towards the centre, v²/r. Mind the units.',
      'Round 2: climb to the high ring, 42 160 km from the Earth’s centre, where one round takes exactly as long as one turn of the Earth. It takes two burns, one at each end of the climb. The clock stands still while you set them.',
      'Round 3: the burns are set for you. Choose the moment to leave, so that you arrive above Singapore.',
      'Up to 300, 300 and 400 points. The orbits lie above the equator, seen from over the North Pole, and Singapore is taken to be on it.',
    ],
    requires: 'rocket-gravity',
    open: true,
    seconds: null,
    rounds: 3,
    round: 'Round',
    length: 'A launch and three rounds',
    ending: 'the satellite has reached the high ring for the second time',
    how: { touch: 'Drag the blue arrow, or use the buttons beside the big one. Hold a button to go on changing.', keys: 'Drag the blue arrow, or use the left and right arrow keys. Space lets go and burns.' },
    noScore: 'Too slow it falls, too fast it flies away. Try about 7 km/s in the first round.',
    medals: { bronze: 400, silver: 700, gold: 900 },
    maxScore: 1000,
  },
];
