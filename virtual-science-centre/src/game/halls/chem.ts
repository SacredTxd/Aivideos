// The Chemistry works' character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'chem-chemist',
    name: 'Mdm Siti',
    role: 'Works chemist',
    idle: [
      'The floor in front of you is the Periodic Table. Every tile is an element, and every column of tiles is a group.',
      'The laboratory is through the glass doors, across the floor. The yard, with the tall column, is out of the big doors at its back.',
      'You can see our column from the avenue to the fun fair. Come round and see what comes out of it.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'chem-acid',
    giver: 'chem-chemist',
    title: 'The bottle with no label',
    summary: 'A bottle of hydrochloric acid has lost its label, and Mdm Siti needs to know how concentrated it is.',
    steps: [
      { text: 'Find the concentration of the acid at the titration bench in the laboratory', kind: 'station', targets: ['chem-titration'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'Welcome to the Chemistry works! I am Mdm Siti, the works chemist.',
      'A bottle of hydrochloric acid has come back from the stores with half its label rubbed off. Nobody can read how concentrated it is.',
      'The titration bench is in the laboratory, on your left as you go in. Find out how much acid is in the bottle, then come and tell me.',
    ],
    reminder: ['The laboratory is across the Periodic Table floor, through the glass doors. The titration bench is the first one along the left wall: step into the glowing ring in front of it.'],
    thanks: ['So that is what the bottle holds. I shall write it a new label.', 'Two titres that agree, and the working shown step by step: that is a result I can trust. Thank you!'],
  },
  {
    id: 'chem-works',
    giver: 'chem-chemist',
    title: 'From the floor to the tower',
    summary: 'Mdm Siti has two more things to show: three metals beside the floor table, and the column in the yard.',
    requires: 'chem-acid',
    steps: [
      { text: 'Test the three metals at the bench beside Group 1 of the Periodic Table floor', kind: 'station', targets: ['chem-periodic-floor'] },
      { text: 'Run the column in the yard behind the laboratory', kind: 'station', targets: ['chem-fractions'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'Two more things to see, one at each end of the works.',
      'Out here, beside the first column of the floor, three metals are waiting in jars of oil. Drop a piece of each into water and find out what they have in common.',
      'Then walk through the laboratory to the yard behind it. Light the furnace of the tall column, fill some sample flasks and find a use for each.',
    ],
    reminder: [
      'The metals bench is on the west side of the Periodic Table floor, beside the first column of tiles. The column is in the yard: walk through the laboratory and out of the big doors at the back.',
    ],
    thanks: [
      'Lithium, sodium and potassium: one group, one valence electron each, and the same kind of reaction.',
      'And you ran the column: the fractions with the lower boiling points came off higher up, each with its own use. Thank you!',
    ],
  },
];

export const badges: Badge[] = [
  {
    id: 'works-chemist',
    title: 'Works chemist',
    text: 'Complete the titration, the alkali metals and the crude oil column in the Chemistry works.',
    stations: ['chem-titration', 'chem-periodic-floor', 'chem-fractions'],
  },
];
