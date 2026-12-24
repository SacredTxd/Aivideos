// The flying field's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'sky-pilot',
    name: 'Captain Suri',
    role: 'Pilot',
    idle: [
      'Both aircraft are ready. The helicopter climbs to 1500 m, and the balloon goes where the wind goes.',
      'Look at the windsock before you fly. It shows which way the wind blows near the ground.',
      'If you come down outside the field, stay where you are. The recovery truck will find you.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'sky-first-jump',
    giver: 'sky-pilot',
    title: 'Your first jump',
    summary: 'Captain Suri wants you to know what the air does to you before you jump into it.',
    steps: [
      { text: 'Measure drag at the station at the helicopter’s door', kind: 'station', targets: ['sky-drag'] },
      { text: 'Skydive from 1500 m and land safely', kind: 'visit', targets: ['mini-skydive'] },
      { text: 'Go back to Captain Suri beside the hut', kind: 'talk', targets: ['sky-pilot'] },
    ],
    offer: [
      'Good to see you! I am Captain Suri. I fly the little helicopter.',
      'You want to jump? First find out what the air can do. There is an arm at the helicopter’s door that holds a shape out in the wind. Try all the shapes.',
      'Then board at the post beside the helicopter. Open your parachute at 500 m. Not later!',
    ],
    reminder: ['First the drag station, in the glowing ring at the helicopter’s door. Then the jump: stand at the post in front of the helicopter.'],
    thanks: [
      'I watched you all the way down. That was a proper jump!',
      'You fell fast, and then you came down slowly, with the same weight all the time. It was the air that made the difference.',
    ],
    badge: 'sky-diver',
  },
  {
    id: 'sky-balloon-hand',
    giver: 'sky-pilot',
    title: 'Lighter than you think',
    summary: 'The balloon needs a crew that can bring it up, hold it still and set it down gently.',
    requires: 'sky-first-jump',
    steps: [
      { text: 'Fly the hot air balloon and land it gently', kind: 'visit', targets: ['mini-balloon'] },
      { text: 'Go back to Captain Suri beside the hut', kind: 'talk', targets: ['sky-pilot'] },
    ],
    offer: [
      'Now for something slower. The balloon has no engine and no steering.',
      'Start on the rope. Pull the burner’s lever, wait, and feel how long the balloon takes to answer.',
      'When you can hold it still, let go of the rope and ring the three bells.',
    ],
    reminder: ['The balloon stands beside the helicopter. Stand at the post in front of it. The rope is the easy way to begin.'],
    thanks: ['Gently down, and not a scratch on the basket. You can fly with me any time.'],
    badge: 'sky-balloonist',
  },
];

export const badges: Badge[] = [
  { id: 'sky-diver', title: 'Skydiver', text: 'Jump from the helicopter and land safely, for Captain Suri.' },
  { id: 'sky-balloonist', title: 'Balloonist', text: 'Fly the hot air balloon and land it gently, for Captain Suri.' },
];

/** both flights report a safe landing as these visits (the game does it when a score is kept) */
export const visits: string[] = ['mini-skydive', 'mini-balloon'];

export const minigames: MiniGame[] = [
  {
    id: 'skydive',
    title: 'Skydive',
    blurb: 'Jump from 1500 m, reach terminal velocity and land on the rings.',
    rules: [
      'Pull up the red lever in the helicopter. At 1500 m, jump out of the open door.',
      'Watch the graph while you fall. Call “Terminal velocity!” when your velocity stops rising.',
      'Pull the red handle on your chest at 500 m to open your parachute. Open it too late and you crash.',
      'Steer with the two handles above your head, and land on the rings.',
    ],
    requires: 'sky-drag',
    open: true,
    seconds: null,
    rounds: 1,
    round: 'Dive',
    length: 'One dive',
    ending: 'you have landed',
    how: { touch: 'Pull the levers and handles, or use the buttons. Drag anywhere else to look round.', keys: 'Pull the levers and handles with the mouse, or use the buttons and the keys named on them. Drag anywhere else to look round.' },
    noScore: 'Open your parachute at 500 m to land safely.',
    medals: { bronze: 500, silver: 700, gold: 850 },
    maxScore: 1000,
  },
  {
    id: 'balloon',
    title: 'Hot air balloon',
    blurb: 'Heat the air inside to rise, and choose the wind that takes you to the kites.',
    rules: [
      'Hold the yellow lever overhead to light the burner. Pull the red rope to let hot air out at the top.',
      'The balloon answers slowly. Burn early, and wait for it.',
      'First go: stay on the rope. Keep between 15 m and 25 m for 10 s, then land gently.',
      'Free flight: unhook the rope before you take off. The wind blows in a different direction at each height. Reach the three kites, then land on the field.',
      'Touch down at 4 m/s or slower. Faster than that is a crash.',
    ],
    requires: 'sky-drag',
    open: true,
    seconds: null,
    rounds: 1,
    round: 'Flight',
    length: 'One flight',
    ending: 'you have landed',
    how: { touch: 'Hold the lever or the red rope, or use the buttons. Drag anywhere else to look round.', keys: 'Hold the lever or the red rope with the mouse, or hold Space for the burner and the down arrow for the vent. Drag anywhere else to look round.' },
    noScore: 'Land at 4 m/s or slower to score.',
    medals: { bronze: 250, silver: 600, gold: 850 },
    maxScore: 1000,
  },
];
