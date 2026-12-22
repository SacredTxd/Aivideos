// Quest, XP and badge values. The owner can tune every number and line here without touching the code.
// Characters' lines carry no science beyond what the stations say (section 18 of the brief).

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
];

export interface Character {
  id: string;
  name: string;
  role: string;
  /** said when the character has no quest to give or collect */
  idle: string[];
}

/**
 * Each hall adds its own character, quests and badges in `src/game/halls/<hall>.ts`, which may export
 * `characters`, `quests` and `badges`. They are joined to the campus lists below, in the order of the halls.
 */
interface HallData {
  characters?: Character[];
  quests?: Quest[];
  badges?: Badge[];
}
const HALL_FILES = import.meta.glob('./halls/*.ts', { eager: true }) as Record<string, HallData>;
const hallData = <K extends keyof HallData>(key: K): NonNullable<HallData[K]>[number][] =>
  ['plane', 'rocket', 'ocean'].flatMap((hall) => (HALL_FILES[`./halls/${hall}.ts`]?.[key] ?? []) as NonNullable<HallData[K]>[number][]);

export const CHARACTERS: Character[] = [
  { id: 'guide', name: 'Kai', role: 'Centre guide', idle: ['Every hall has experiments to try. Step into a glowing ring to start one.', 'Your passport shows what you have found.'] },
  { id: 'gardener', name: 'Mr Rahim', role: 'Gardener', idle: ['The herb garden is at its best after the morning rain.', 'Come back soon. I am setting up an experiment bench here.'] },
  ...(hallData('characters') as Character[]),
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
      { text: 'Go back to Kai at the forecourt', kind: 'talk', targets: ['guide'] },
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
    summary: 'The centre has three halls. Walk to each one.',
    requires: 'balance',
    badge: 'pathfinder',
    steps: [
      { text: 'Walk to the three halls', kind: 'visit', targets: ['plane', 'rocket', 'ocean'] },
      { text: 'Go back to Kai at the forecourt', kind: 'talk', targets: ['guide'] },
    ],
    offer: ['The centre has three halls: the Aviation hangar, the Launch pad and the Deep sea dock.', 'Follow the signposts and walk to each one, then come and tell me.'],
    reminder: ['Each hall is at the end of a path. The signposts at the junctions point the way.'],
    thanks: ['Now you know your way around. Every hall has experiments to try.'],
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
    thanks: ['All five! You have sharp eyes.', 'Some of these plants will be part of an experiment here soon. Come back and try it.'],
  },
  ...(hallData('quests') as Quest[]),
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
  { id: 'pathfinder', title: 'Pathfinder', text: 'Walk to every hall.' },
  { id: 'green-fingers', title: 'Green fingers', text: 'Find every herb in the garden.' },
  ...(hallData('badges') as Badge[]),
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
  /** length of a game in seconds */
  seconds: number;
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
      'Work out where it must go so the moments are equal, then let the beam go.',
      '10 points for each beam that balances, and 5 more if it balances the first time you let go.',
    ],
    requires: 'campus-seesaw',
    seconds: 90,
    medals: { bronze: 30, silver: 75, gold: 120 },
    maxScore: 900,
  },
];

