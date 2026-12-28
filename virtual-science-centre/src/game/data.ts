// Quest, XP and badge values. The owner can tune every number and line here without touching the code.
// Characters' lines carry no science beyond what the stations say (section 18 of the brief).
import * as aqua from './halls/aqua';
import * as beach from './halls/beach';
import * as body from './halls/body';
import * as camp from './halls/camp';
import * as chem from './halls/chem';
import * as dome from './halls/dome';
import * as fair from './halls/fair';
import * as gate from './halls/gate';
import * as hotel from './halls/hotel';
import * as light from './halls/light';
import * as main from './halls/main';
import * as mangrove from './halls/mangrove';
import * as ocean from './halls/ocean';
import * as plane from './halls/plane';
import * as power from './halls/power';
import * as rocket from './halls/rocket';
import * as sky from './halls/sky';
import * as tcm from './halls/tcm';

export const XP = {
  /** for a station's first stamp */
  stamp: 10,
  /** bonus for each check answered correctly at the first attempt */
  firstTryCheck: 5,
  /** for finishing a quest, unless the quest sets its own value */
  quest: 30,
} as const;

/** Levels are titles only: they unlock nothing. */
export const LEVELS: { xp: number; title: string }[] = [
  { xp: 0, title: 'Visitor' },
  { xp: 40, title: 'Explorer' },
  { xp: 100, title: 'Investigator' },
  { xp: 200, title: 'Junior scientist' },
  { xp: 350, title: 'Senior scientist' },
  { xp: 600, title: 'Lead scientist' },
  { xp: 1000, title: 'Principal scientist' },
  { xp: 1600, title: 'Professor' },
  { xp: 2400, title: 'Chief scientist' },
];

export interface Character {
  id: string;
  name: string;
  role: string;
  /** said when the character has no quest to give or collect */
  idle: string[];
}

/**
 * Each hall adds its own character, quests and badges in `src/game/halls/<hall>.ts`. Those files, like this
 * one, are also loaded by the sign-in service, so they import nothing but types.
 */
/** what each hall and outdoor part adds, in the order of the layout's halls */
export const HALL_DATA: { characters: Character[]; quests: Quest[]; badges: Badge[]; visits?: string[]; minigames?: MiniGame[] }[] = [plane, rocket, ocean, body, chem, light, power, fair, mangrove, tcm, main, gate, aqua, hotel, camp, dome, sky, beach];

/**
 * Things other than halls that a 'visit' step may name: a ride finished, a dive made, something found on the
 * reef. A hall reports each with `host.did(id)` and lists the ids as `visits` in its file here. A night in the
 * hotel is reported as 'slept', and a game of `minigames` as `mini-` and its id.
 */
export const VISITS: string[] = ['slept', ...HALL_DATA.flatMap((h) => h.visits ?? [])];

export const CHARACTERS: Character[] = [
  { id: 'guide', name: 'Kai', role: 'Centre guide', idle: ['Every hall has experiments to try. Step into a glowing ring to start one.', 'Your passport shows what you have found.'] },
  { id: 'gardener', name: 'Mr Rahim', role: 'Gardener', idle: ['The herb garden is at its best after the morning rain.', 'The garden has three experiments now: the indicator bench, the scent tubes and the food chain board at the pond.'] },
  ...HALL_DATA.flatMap((h) => h.characters),
];

export type StepKind = 'talk' | 'station' | 'find' | 'visit';

export interface QuestStep {
  /** shown in the quest tracker */
  text: string;
  kind: StepKind;
  /** every target must be reached, in any order: character ids, station ids, things to find or hall ids */
  targets: string[];
}

export interface Quest {
  id: string;
  /** character id */
  giver: string;
  title: string;
  summary: string;
  /** quest id that must be finished first */
  requires?: string;
  steps: QuestStep[];
  xp?: number;
  /** badge id awarded with the quest */
  badge?: string;
  offer: string[];
  reminder: string[];
  thanks: string[];
}

export const QUESTS: Quest[] = [
  {
    id: 'balance',
    giver: 'guide',
    title: 'Find your balance',
    summary: 'Two crates sit on the playground seesaw and it will not balance.',
    steps: [
      { text: 'Balance the seesaw in the playground', kind: 'station', targets: ['campus-seesaw'] },
      { text: 'Go back to Kai at the centre square', kind: 'talk', targets: ['guide'] },
    ],
    offer: [
      'Welcome to the science centre! I am Kai, one of the guides.',
      'Could you help me with something? Two crates are sitting on the playground seesaw and it will not balance.',
      'Follow the path east to the playground and step into the glowing ring.',
    ],
    reminder: ['The seesaw is in the playground, east of the main path. Step into the glowing ring beside it.'],
    thanks: ['You balanced it, and the two crates do not even weigh the same. Well done!', 'Your passport has its first stamp. Press Tab or the passport button to see it.'],
  },
  {
    id: 'tour',
    giver: 'guide',
    title: 'Grand tour',
    summary: 'Three halls stand closest to the centre square. Walk to each one.',
    requires: 'balance',
    badge: 'pathfinder',
    steps: [
      { text: 'Walk to the three halls', kind: 'visit', targets: ['plane', 'rocket', 'ocean'] },
      { text: 'Go back to Kai at the centre square', kind: 'talk', targets: ['guide'] },
    ],
    offer: ['Three halls stand closest to the centre square: the Aviation hangar, the Launch pad and the Deep sea dock.', 'Follow the signposts and walk to each one, then come and tell me.'],
    reminder: ['Each hall is at the end of a path. The signposts at the junctions point the way.'],
    thanks: ['Now you know your way around. Every hall has experiments to try.', 'The playground has two more puzzles. Talk to me again when you would like to try them.'],
  },
  {
    id: 'playground',
    giver: 'guide',
    title: 'Swing and sun',
    summary: 'Kai has two more puzzles in the playground: the swing and the two benches.',
    requires: 'tour',
    steps: [
      { text: 'Try the swing and the hot bench in the playground', kind: 'station', targets: ['campus-swing', 'campus-hot-bench'] },
      { text: 'Go back to Kai at the centre square', kind: 'talk', targets: ['guide'] },
    ],
    offer: [
      'Here are two puzzles from the playground.',
      'Where is the swing moving fastest? Pull the rider back, let go and find out with the speed gate.',
      'And one of the two benches in the corner gets much hotter in the sun than the other. Stand a thermometer on each and see which.',
    ],
    reminder: ['The swing is in the playground, and the two benches are in its north-west corner by the hedge. Step into the glowing ring at each.'],
    thanks: ['Fastest at the lowest point, and the bench under the black cover was the hotter one. Good work!', 'One more thing: there is a machine on the centre square that needs a strong arm.'],
  },
  {
    id: 'hand-power',
    giver: 'guide',
    title: 'Hand power',
    summary: 'The generator on the centre square needs someone to turn its handle.',
    requires: 'playground',
    steps: [
      { text: 'Light the lamp at the hand generator on the centre square', kind: 'station', targets: ['campus-generator'] },
      { text: 'Go back to Kai', kind: 'talk', targets: ['guide'] },
    ],
    offer: ['See the machine with the crank handle on the east side of the centre square? It is a generator.', 'Turn the handle and see if you can light its lamp.'],
    reminder: ['The hand generator is on the east side of the centre square. Step into the glowing ring and turn the handle.'],
    thanks: ['You lit the lamp with your own hands, and the faster you turned, the brighter it shone.', 'There is more of the museum north of the centre square. Talk to me again when you are ready for a longer walk.'],
  },
  {
    id: 'north',
    giver: 'guide',
    title: 'North of the square',
    summary: 'Six more parts of the museum lie north of the centre square. Walk to each one.',
    requires: 'hand-power',
    steps: [
      { text: 'Walk to the six parts of the museum north of the centre square', kind: 'visit', targets: ['body', 'chem', 'light', 'power', 'fair', 'mangrove'] },
      { text: 'Go back to Kai at the centre square', kind: 'talk', targets: ['guide'] },
    ],
    offer: [
      'Have you walked up under the big arch, at the north end of this square, yet?',
      'A long concourse runs along the north side. The Body hall, the Chemistry works, the Light and sound hall and the Power station open onto it, and the Mangrove boardwalk is at its west end.',
      'The avenue beside the Light and sound hall leads on to the Fun fair. Walk to all six, then come and tell me.',
    ],
    reminder: ['Walk under the arch at the north end of the square and you are on the concourse. The Fun fair is at the far end of the avenue, and the Mangrove boardwalk is at the west end of the concourse.'],
    thanks: ['That is everything north of the square walked. One part is much nearer home: the Chinese medicine hall, on the lawn beside the herb garden. When you have had a look at it, ask me about the south and the east.'],
  },
  {
    id: 'south',
    giver: 'guide',
    title: 'South and east',
    summary: 'Four parts of the museum lie south of the promenade, and two more east of the Aviation hangar.',
    requires: 'north',
    badge: 'explorer',
    steps: [
      { text: 'Walk to the Oceanarium, the beach, the hotel, the camp, the Dome theatre and the Flying field', kind: 'visit', targets: ['aqua', 'beach', 'hotel', 'camp', 'dome', 'sky'] },
      { text: 'Go back to Kai at the centre square', kind: 'talk', targets: ['guide'] },
    ],
    offer: [
      'There are six more parts to walk to, and some of them are at their best after dark.',
      'The Oceanarium is along the quay, south of the Deep sea dock, and the boardwalk beside it leads down to the beach. The hotel and the camp are both next to the Arrival plaza, where you came in.',
      'Then turn east. Past the Aviation hangar the Dome theatre shows its films, and north of it, at the end of the concourse, is the Flying field.',
    ],
    reminder: ['Follow the quay south from the Deep sea dock for the Oceanarium, and take the boardwalk beside it for the beach. The hotel is on the east side of the Arrival plaza and the camp is south of it. The Dome theatre and the Flying field are in the east, past the Aviation hangar.'],
    thanks: ['Now you really have walked the whole museum. Your map shows every part of it, and your passport keeps count of the experiments you have done.'],
  },
  {
    id: 'herbs',
    giver: 'gardener',
    title: 'Herb hunt',
    summary: 'Mr Rahim has lost track of what is growing where.',
    badge: 'green-fingers',
    steps: [
      { text: 'Find five herbs in the garden', kind: 'find', targets: ['pandan', 'butterfly-pea', 'lemongrass', 'mint', 'laksa-leaf'] },
      { text: 'Go back to Mr Rahim', kind: 'talk', targets: ['gardener'] },
    ],
    offer: ['Hello there! I am Mr Rahim. I look after this garden.', 'I have five herbs growing here, and the labels have gone walkabout. Could you find each one for me?', 'Walk up to a bed and have a close look.'],
    reminder: ['Pandan, butterfly pea, lemongrass, mint and laksa leaf. Have a close look at each bed.'],
    thanks: ['All five! You have sharp eyes.', 'Two of these plants have an experiment bench of their own. Talk to me again when you would like to try them.'],
  },
  {
    id: 'garden-benches',
    giver: 'gardener',
    title: 'Colour and scent',
    summary: 'The butterfly pea and the pandan each have an experiment bench in the herb garden.',
    requires: 'herbs',
    steps: [
      { text: 'Try the indicator bench and the scent tubes in the herb garden', kind: 'station', targets: ['campus-butterfly-pea', 'campus-pandan'] },
      { text: 'Go back to Mr Rahim', kind: 'talk', targets: ['gardener'] },
    ],
    offer: [
      'You found the butterfly pea and the pandan. Each has an experiment bench of its own now.',
      'The indicator bench is just east of me. Brew some butterfly pea tea there and see how many colours you can make.',
      'The scent tubes are by the north fence, near the pandan bed. Crush a leaf there and watch how its scent spreads.',
    ],
    reminder: ['The indicator bench is just east of me, and the scent tubes are by the north fence near the pandan bed. Step into the glowing ring in front of each.'],
    thanks: ['Four colours from one flower, and a scent that spread along a tube of still air. Well done!', 'There is one more thing I would like you to see: the pond.'],
  },
  {
    id: 'garden-pond',
    giver: 'gardener',
    title: 'Pond watch',
    summary: 'Mr Rahim wonders what would happen to his pond if the tadpoles disappeared.',
    requires: 'garden-benches',
    steps: [
      { text: 'Try the food chain board at the pond', kind: 'station', targets: ['campus-pond'] },
      { text: 'Go back to Mr Rahim', kind: 'talk', targets: ['gardener'] },
    ],
    offer: [
      'My pond is at the west end of the garden. Algae, tadpoles and small fish live in it, and two kingfishers watch it from the branch.',
      'I have often wondered what would happen to the others if the tadpoles disappeared.',
      'Set out the food chain on the board beside the pond, then take the net and find out.',
    ],
    reminder: ['The pond is at the west end of the garden. Step into the glowing ring in front of the food chain board.'],
    thanks: ['So taking one organism out changes the numbers of the others. I shall leave my tadpoles where they are.', 'Thank you for all your help in the garden!'],
  },
  {
    id: 'herbs-kitchen',
    giver: 'gardener',
    title: 'Herb hunt: the kitchen pots',
    summary: 'Mr Rahim has potted up nine more herbs, the kind that end up in dinner.',
    requires: 'herbs',
    badge: 'kitchen-gardener',
    steps: [
      { text: 'Look closely at the nine kitchen herbs on the long bench', kind: 'find', targets: ['chilli', 'basil', 'curry-leaf', 'coriander', 'thai-basil', 'ginger', 'spring-onion', 'turmeric', 'rosemary'] },
      { text: 'Go back to Mr Rahim', kind: 'talk', targets: ['gardener'] },
    ],
    offer: [
      'I have been busy with my flowerpots. There are nine kitchen herbs on the long bench now, along the south fence.',
      'This time the labels are where they should be! Have a close look at every pot.',
      'The herb book on the stand beside the bench tells you which part of each plant ends up in the kitchen.',
    ],
    reminder: ['The long bench is along the south fence, east of the lemongrass bed. There are nine pots, so do not miss one at the ends.'],
    thanks: ['All nine! Leaves, stems, fruit and rhizomes: a whole kitchen in one row.', 'If you would like to see herbs of another kind, ask at the wall of drawers in the Chinese medicine hall.'],
  },
  ...HALL_DATA.flatMap((h) => h.quests),
];

export interface Badge {
  id: string;
  title: string;
  text: string;
  /** earned when the save has at least this many stamps */
  minStamps?: number;
  /** earned when every listed station is stamped */
  stations?: string[];
}

export const BADGES: Badge[] = [
  { id: 'first-stamp', title: 'First stamp', text: 'Complete your first station.', minStamps: 1 },
  { id: 'pathfinder', title: 'Pathfinder', text: 'Walk to the three halls nearest the centre square.' },
  { id: 'explorer', title: 'Explorer', text: 'Walk to every part of the museum.' },
  { id: 'green-fingers', title: 'Green fingers', text: 'Find the five herbs in the garden beds.' },
  { id: 'kitchen-gardener', title: 'Kitchen gardener', text: 'Look closely at all nine kitchen herbs in the garden.' },
  { id: 'playground-physicist', title: 'Playground physicist', text: 'Complete the three experiments in the playground.', stations: ['campus-seesaw', 'campus-swing', 'campus-hot-bench'] },
  { id: 'garden-laboratory', title: 'Garden laboratory', text: 'Complete the three experiments in the herb garden.', stations: ['campus-butterfly-pea', 'campus-pandan', 'campus-pond'] },
  ...HALL_DATA.flatMap((h) => h.badges),
];

export type Medal = 'bronze' | 'silver' | 'gold';

/** XP for each medal, earned once per game. Reaching gold in one go gives all three. */
export const MEDAL_XP: Record<Medal, number> = { bronze: 5, silver: 10, gold: 15 };

/** A short scored game built from a station's experiment. Each keeps a personal best and has a class leaderboard. */
export interface MiniGame {
  id: string;
  title: string;
  /** one line for the leaderboard and the start card */
  blurb: string;
  /** how to play, shown before the clock starts */
  rules: string[];
  /** station that must be stamped first, so the science comes before the game */
  requires: string;
  /** open to everyone, stamp or no stamp: `requires` then only names the station it stands beside */
  open?: boolean;
  /** can be played in front of the camera: what the start card promises about it */
  camera?: { promise: string; byHand: string };
  /** the same for a game that can be played with the microphone */
  mic?: { promise: string; byHand: string };
  /** played on a page of its own, a file of `src/pages`: the challenge post opens it, and the page reports the score */
  page?: string;
  /** what the button beside it says; "Play" and the title if left out */
  prompt?: string;
  /** length of a game in seconds, or null for a game with a set number of rounds and no clock */
  seconds: number | null;
  /** the number of rounds, in a game with no clock */
  rounds?: number;
  /** what the game calls a round, on screen */
  round: string;
  /** how long a game is, in words: on the start card */
  length: string;
  /** how the game ends, in words: on the result card */
  ending: string;
  /** how to play, under the controls: with a finger, and with a mouse and keys */
  how: { touch: string; keys: string };
  /** what the result card says to a player who has not scored yet */
  noScore: string;
  /** scores needed for each medal */
  medals: Record<Medal, number>;
  /** no honest game can score more; the sign-in service rejects anything above it */
  maxScore: number;
}

export const MINIGAMES: MiniGame[] = [
  {
    id: 'balance-rush',
    title: 'Balance rush',
    blurb: 'Balance as many beams as you can in 90 seconds.',
    rules: [
      'The beam is held level while you place your crate.',
      'Work out where it must go so the clockwise moment equals the anticlockwise moment, then let the beam go.',
      '10 points for each beam that balances, and 5 more if it balances the first time you let go.',
    ],
    requires: 'campus-seesaw',
    seconds: 90,
    round: 'Round',
    length: '90 seconds',
    ending: 'time is up',
    how: { touch: 'Drag your crate along the beam, or use the buttons.', keys: 'Drag your crate along the beam, or use the arrow keys. Space lets the beam go.' },
    noScore: 'Balance a beam to score.',
    medals: { bronze: 30, silver: 75, gold: 120 },
    maxScore: 900,
  },
  {
    id: 'lamp-striker',
    title: 'Lamp striker',
    blurb: 'Send the puck up to as many lamps as you can in 90 seconds.',
    rules: [
      'A lamp lights beside the rail. Raise the mallet so that the puck will just reach the lamp, then let the mallet fall.',
      'All the energy the falling head transfers goes to the puck, so mgh is the same for both: the head falling and the puck rising.',
      '10 points for each lamp, and 5 more if the puck reaches it the first time you let go.',
    ],
    requires: 'fair-high-striker',
    seconds: 90,
    round: 'Lamp',
    length: '90 seconds',
    ending: 'time is up',
    how: { touch: 'Drag the mallet\'s head up or down, or use the buttons.', keys: 'Drag the mallet\'s head up or down, or use the arrow keys. Space lets it fall.' },
    noScore: 'Send the puck to a lamp to score.',
    medals: { bronze: 30, silver: 75, gold: 120 },
    maxScore: 700,
  },
  {
    id: 'quick-catch',
    title: 'Quick catch',
    blurb: 'Six rulers fall, one at a time. Catch each one as soon as you can.',
    rules: [
      'Each ruler falls after a wait that is different every time. Tap the hand the moment you see it move.',
      'A catch is worth 100 points, less 1 point for every centimetre the ruler has fallen.',
      'Close the hand too soon, or let the ruler go by, and that ruler scores nothing.',
    ],
    requires: 'body-reflex',
    seconds: null,
    rounds: 6,
    round: 'Ruler',
    length: '6 rulers',
    ending: 'that was the last ruler',
    how: { touch: 'Tap the hand to catch the ruler, or use the button.', keys: 'Click the hand to catch the ruler, or press Space.' },
    noScore: 'Catch a ruler to score.',
    medals: { bronze: 200, silver: 300, gold: 370 },
    maxScore: 570,
  },
  {
    id: 'baduanjin',
    title: 'Morning class',
    blurb: 'Join the class on the court and follow the eight movements of the Baduanjin (八段锦).',
    rules: [
      'Stand where the camera can see you, with a clear space around you, and do what Mdm Lau does, as if she were your mirror.',
      'The closer you follow, the more you earn: up to 100 points for each movement. Standing still earns nothing.',
      'Go only as far as is comfortable, and stop if anything hurts.',
    ],
    requires: 'tcm-baduanjin',
    open: true,
    camera: {
      promise: 'Your camera is used only on this device, to find where your arms, head and body are. Nothing is recorded, kept or sent.',
      byHand: 'No camera? Join by hand and lead your character with the pointer or the arrow keys, for up to half the points.',
    },
    seconds: null,
    rounds: 8,
    round: 'Movement',
    length: '8 movements, about 2 minutes',
    ending: 'the class is over',
    how: { touch: 'Drag the blue dot and keep it inside the gold ring.', keys: 'Drag the blue dot, or use the arrow keys, and keep it inside the gold ring.' },
    noScore: 'Follow a movement to score.',
    medals: { bronze: 200, silver: 400, gold: 600 },
    maxScore: 800,
  },
  ...HALL_DATA.flatMap((h) => h.minigames ?? []),
];

