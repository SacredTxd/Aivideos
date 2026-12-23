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
  {
    id: 'chem-analysis',
    giver: 'chem-chemist',
    title: 'More bottles with no labels',
    summary: 'Three bottles of solution and two jars of gas have lost their labels. Mdm Siti wants each one named.',
    requires: 'chem-works',
    steps: [
      { text: 'Name the metal ions in bottles X, Y and Z at the second bench on the left of the laboratory', kind: 'station', targets: ['chem-ion-tests'] },
      { text: 'Name the gases in jars P and Q at the bench on the back wall of the laboratory', kind: 'station', targets: ['chem-gas-tests'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'The stores have done it again: three more bottles with no labels. Each holds a solution of one metal ion.',
      'They are on the second bench along the left wall of the laboratory, after the titration bench. Two reagents there will tell you which ion is in each bottle.',
      'Then go on to the bench on the back wall, beside the fume cupboard. Two jars of gas have lost their labels as well.',
    ],
    reminder: ['Both benches are in the laboratory: the bottles are on the second bench along the left wall, and the jars of gas are on the back wall, beside the fume cupboard.'],
    thanks: [
      'The colour of the precipitate, and whether it dissolves when the reagent is in excess: two clues for each ion.',
      'And each gas was identified by its own test. Nobody had to smell anything. Thank you!',
    ],
  },
  {
    id: 'chem-faster-and-shinier',
    giver: 'chem-chemist',
    title: 'Faster, and shinier',
    summary: 'Two benches on the right of the laboratory: one to speed up a reaction, one to coat a steel key with copper.',
    requires: 'chem-analysis',
    steps: [
      { text: 'Make the marble react faster at the first bench on the right of the laboratory', kind: 'station', targets: ['chem-rates'] },
      { text: 'Coat the key with copper at the second bench on the right of the laboratory', kind: 'station', targets: ['chem-electroplating'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'Two benches are left, both on the right-hand wall of the laboratory.',
      'At the first, marble reacts with acid and a gas syringe collects the carbon dioxide. Find out what makes the reaction go faster.',
      'At the second, a steel key is waiting for a coat of copper. Find out which way round it has to be connected.',
    ],
    reminder: ['Both benches are along the right-hand wall of the laboratory as you go in: the marble and acid first, then the key and the copper strip.'],
    thanks: [
      'Powder, more concentrated acid, a warmer flask: each one made the reaction faster. Yet the same mass of marble gave the same volume of gas every time.',
      'And the key was plated only when it was the cathode, joined to the negative terminal. You have worked every bench in the works. Thank you!',
    ],
  },
  {
    id: 'chem-apart',
    giver: 'chem-chemist',
    title: 'Mixed up in the stores',
    summary: 'Four mixtures stand on the island benches in the middle of the laboratory. Mdm Siti wants each one separated.',
    requires: 'chem-faster-and-shinier',
    steps: [
      { text: 'Get the sand out of the salt water at the first island bench on the left', kind: 'station', targets: ['chem-filtration'] },
      { text: 'Get pure water from salt water at the other end of the same bench', kind: 'station', targets: ['chem-simple-distillation'] },
      { text: 'Separate ethanol from water at the second island bench on the left', kind: 'station', targets: ['chem-fractional-distillation'] },
      { text: 'Separate oil from water at the second island bench on the right', kind: 'station', targets: ['chem-separating-funnel'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'I have set out four mixtures on the island benches, in the middle of the laboratory. Every one of them has to be separated.',
      'There is sand in salt water, salt in water, ethanol in water, and oil with water. No single method works for all four.',
      'The glassware is waiting beside each stand. Put it together yourself, and work down the middle of the room.',
    ],
    reminder: [
      'The island benches are in the middle of the laboratory. Walk in between them: sand and salt water are first on the left, then the two distillations, and the separating funnel is on the right.',
    ],
    thanks: [
      'The filter paper kept the sand back and let the salt solution through. The condenser gave you pure water from salt water.',
      'The fractionating column told ethanol from water by their boiling points, and the funnel let the denser layer out first. The right method for each mixture. Thank you!',
    ],
  },
];

export const badges: Badge[] = [
  {
    id: 'works-chemist',
    title: 'Works chemist',
    text: 'Complete all seven stations in the Chemistry works.',
    stations: ['chem-titration', 'chem-periodic-floor', 'chem-ion-tests', 'chem-gas-tests', 'chem-rates', 'chem-electroplating', 'chem-fractions'],
  },
];
