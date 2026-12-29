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

quests.push({
  id: 'sky-rings',
  giver: 'sky-pilot',
  title: 'Fly by equation',
  summary: 'Captain Suri’s new drone has no stick. It flies along whatever graph it is given.',
  badge: 'sky-rings',
  steps: [
    { text: 'Find out what each number does to a graph, at the frame with the grid west of the landing rings', kind: 'station', targets: ['sky-curves'] },
    { text: 'Play Drone rings at the post beside it, and score', kind: 'visit', targets: ['mini-drone-rings'] },
    { text: 'Go back to Captain Suri beside the hut', kind: 'talk', targets: ['sky-pilot'] },
  ],
  offer: [
    'Have you seen the big frame on the other side of the way? It is for my new drone.',
    'The drone has no stick. You give it an equation and it flies along the graph. I keep sending it into the grass.',
    'Practise with the sliders first. Then try the courses, where you have to work the numbers out before it flies.',
  ],
  reminder: ['The frame stands south of the way, on your right as you come in from the gateway. The post for the game is in front of it.'],
  thanks: ['Through the rings, and you worked it out before it took off! That is what I call a flight plan.'],
});

export const badges: Badge[] = [
  { id: 'sky-rings', title: 'Flight planner', text: 'Send Captain Suri’s drone through the rings with nothing but an equation.' },
  { id: 'sky-diver', title: 'Skydiver', text: 'Jump from the helicopter and land safely, for Captain Suri.' },
  { id: 'sky-balloonist', title: 'Balloonist', text: 'Fly the hot air balloon and land it gently, for Captain Suri.' },
];

/** the drone game reports a score as a visit, and both flights report a safe landing as these visits (the game does it when a score is kept) */
export const visits: string[] = ['mini-skydive', 'mini-balloon', 'mini-drone-rings'];

export const minigames: MiniGame[] = [
  {
    id: 'drone-rings',
    title: 'Drone rings',
    blurb: 'Work out the equation of a graph that goes through every ring, and let the drone fly it.',
    rules: [
      'The drone flies along a graph. Read the places of the rings and set the numbers of the equation.',
      'You see the graph only when it flies. A grey line then shows where it went.',
      'You have four flights for each course. All the rings on the first flight: 200 points. On the second 160, then 120 and 80.',
      'Five courses: two parabolas, two sine curves and an A-Level curve. Angles are in radians, so π is 3.14 on the x-axis.',
    ],
    requires: 'sky-curves',
    open: true,
    seconds: null,
    rounds: 5,
    round: 'Course',
    length: 'Five courses',
    ending: 'the fifth course is flown',
    how: { touch: 'Tap a number to choose it, and change it with the buttons beside Fly.', keys: 'Keys 1 to 4 choose a number, the arrow keys change it, Space flies.' },
    noScore: 'In y = a(x − h)² + k the turning point is at (h, k). Start with that ring.',
    medals: { bronze: 400, silver: 650, gold: 840 },
    maxScore: 1000,
  },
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
