// The Chemistry works' character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'chem-chemist',
    name: 'Mdm Siti',
    role: 'Works chemist',
    idle: [
      'The floor in front of you is the Periodic Table. Every tile is an element, and every column of tiles is a group.',
      'The laboratory is through the glass doors, across the floor. The yard, with the tall column, is out of the big doors at its back.',
      'You can see our column from the avenue to the fun fair. Come round and see what comes out of it.',
      'Past the column stands the ammonia plant. About half of the world\'s food is grown with fertiliser that starts in plants like it.',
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
      'The next two benches are both on the right-hand wall of the laboratory.',
      'At the first, marble reacts with acid and a gas syringe collects the carbon dioxide. Find out what makes the reaction go faster.',
      'At the second, a steel key is waiting for a coat of copper. Find out which way round it has to be connected.',
    ],
    reminder: ['Both benches are along the right-hand wall of the laboratory as you go in: the marble and acid first, then the key and the copper strip.'],
    thanks: [
      'Powder, more concentrated acid, a warmer flask: each one made the reaction faster. Yet the same mass of marble gave the same volume of gas every time.',
      'And the key was plated only when it was the cathode, joined to the negative terminal. Both benches are done. Thank you!',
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
  {
    id: 'chem-apart-2',
    giver: 'chem-chemist',
    title: 'Spots and vapours',
    summary: 'Three more mixtures to separate: two on paper and plates, and one with gentle heat.',
    requires: 'chem-apart',
    steps: [
      { text: 'Separate the dyes at the first island bench on the right of the laboratory', kind: 'station', targets: ['chem-paper-chromatography'] },
      { text: 'Run the thin plate at the other end of the same bench', kind: 'station', targets: ['chem-tlc'] },
      { text: 'Separate the two solids at the far end of the second island bench on the left', kind: 'station', targets: ['chem-sublimation'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'Three mixtures are left, and each needs a method you have not used yet.',
      'Two are on the first island bench on the right. The third is a mixture of two solids, at the far end of the second bench on the left.',
    ],
    reminder: ['The island benches are in the middle of the laboratory. Two of the stations share the first bench on the right, and the last is at the far end of the second bench on the left.'],
    thanks: ['Every mixture in the stores has been separated, each by the method that suits it. Thank you!'],
  },
  {
    id: 'chem-metals-by-hand',
    giver: 'chem-chemist',
    title: 'Which metal is it?',
    summary: 'Four metals to put in order, and two jars of powder that have to be named.',
    requires: 'chem-apart',
    steps: [
      { text: 'Put four metals in order of reactivity at the far end of the second island bench on the right', kind: 'station', targets: ['chem-metals'] },
      { text: 'Name the metals in powders X and Y at the flame bench in the far right corner of the laboratory', kind: 'station', targets: ['chem-flame-tests'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'I have two jobs about metals for you, both in the laboratory.',
      'On the second island bench on the right, at its far end, four metals are waiting beside a bottle of dilute acid. Find out which of them reacts fastest, and put all four in order.',
      'Then go on to the far right corner. Two jars of powder there have no labels, only the letters X and Y. A burner and a clean wire will tell you which metal is in each.',
    ],
    reminder: ['The four metals are at the far end of the second island bench on the right. The flame bench is in the far right corner of the laboratory, after the key and the copper strip.'],
    thanks: ['Four metals in order, and each one put to the test by your own hand. I can hang that list on the wall.', 'And both powders have their names back. A clean wire every time: that is the way to do it. Thank you!'],
  },
  {
    id: 'chem-current',
    giver: 'chem-chemist',
    title: 'The cell house',
    summary: 'A cell in the yard is waiting for a current, and there is a clock to beat at the titration bench.',
    requires: 'chem-metals-by-hand',
    steps: [
      { text: 'Pass a current through salt water in the cell house, on the left of the yard behind the laboratory', kind: 'station', targets: ['chem-electrolysis'] },
      { text: 'Play “End point” at the stopwatch beside the titration bench', kind: 'visit', targets: ['mini-end-point'] },
      { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
    ],
    offer: [
      'There is a small shelter in the yard that we call the cell house. Inside it stands a cell with two electrodes, and two bottles of salt water to try in it.',
      'Pass a current through each, collect the gases and find out what they are. Only one thing is different about the two bottles.',
      'And on your way back, stop at the titration bench. Three flasks and a stopwatch: let us see how steady your hand has become.',
    ],
    reminder: ['The cell house is in the yard: go through the laboratory, out of the big doors at the back, and turn left. The stopwatch for “End point” is beside the titration bench, on the left wall of the laboratory.'],
    thanks: ['You named the gas at each electrode by its test, for both bottles of salt water. That is careful work.', 'And three flasks against the clock! Come back and beat your own score whenever you like. Thank you!'],
  },
];

quests.push({
  id: 'chem-ammonia-plant',
  giver: 'chem-chemist',
  title: 'Three shifts at the plant',
  summary: 'The ammonia plant in the yard needs somebody at its control desk. Find out what each lever does, then run the plant at a profit.',
  badge: 'chem-ammonia-plant',
  steps: [
    { text: 'Find out what iron, pressure and temperature do, at the control desk in the east of the yard', kind: 'station', targets: ['chem-ammonia'] },
    { text: 'Play Run the ammonia plant at the post beside the plant, and make a profit', kind: 'visit', targets: ['mini-ammonia-plant'] },
    { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
  ],
  offer: [
    'Do you have three minutes? The ammonia plant in the yard needs an operator.',
    'It stands past the tall column, on the other side of the pipe rack. Go to the control desk first and change one thing at a time. The plant has thick walls, but I would rather you knew what you are doing.',
    'Then run it for three shifts. Mind the electricity bill.',
  ],
  reminder: ['Walk through the laboratory to the yard and turn right, past the pipe rack. The control desk is on the right, and the plant is at the far end.'],
  thanks: [
    'A profit! So you found the middle way: hot enough to be fast, cool enough for a fair yield, and no more pressure than the ammonia pays for.',
    'And when the iron was old you made it hotter. That is just what the operators do.',
  ],
});

quests.push({
  id: 'chem-safe',
  giver: 'chem-chemist',
  title: 'The safe with four bolts',
  summary: 'Mdm Siti has locked her cup in a safe that opens for the right voltages. Open it, and build six molecules while you are in the yard.',
  badge: 'chem-safe',
  steps: [
    { text: 'Open the four bolts of the voltage lock, in the west of the yard', kind: 'station', targets: ['chem-voltage'] },
    { text: 'Build six balloon molecules against the clock, at the next bench', kind: 'station', targets: ['chem-balloons'] },
    { text: 'Go back to Mdm Siti at the way in', kind: 'talk', targets: ['chem-chemist'] },
  ],
  offer: [
    'I have a small problem. My cup is in a safe in the yard, and the safe has no key. Its bolts open for a voltage.',
    'There are six metals on the bench, each in a solution of its own ions. Any two of them make a cell. Work the voltage out first, and then close the switch.',
    'And beside it somebody has left two baskets of balloons. See whether you can build molecules with them.',
  ],
  reminder: ['Walk through the laboratory to the yard and turn left, past the electrolysis shelter. Both benches stand along the west side.'],
  thanks: ['My cup! It is gold, the metal that holds on to its electrons better than any of your six.', 'So water is bent because of two pairs of electrons that nobody sees. I still like that one best.'],
});

export const badges: Badge[] = [
  { id: 'chem-safe', title: 'Safe cracker', text: 'Open the four bolts of the voltage lock and build six balloon molecules for Mdm Siti.' },
  { id: 'chem-ammonia-plant', title: 'Plant operator', text: 'Learn what each lever of the ammonia plant does, and run the plant at a profit for Mdm Siti.' },
  {
    id: 'works-chemist',
    title: 'Works chemist',
    text: 'Complete the titration, the metal ions, the gases, the marble and the copper key in the laboratory, the floor table in the court and the column in the yard.',
    stations: ['chem-titration', 'chem-periodic-floor', 'chem-ion-tests', 'chem-gas-tests', 'chem-rates', 'chem-electroplating', 'chem-fractions'],
  },
  {
    id: 'separator',
    title: 'Separation expert',
    text: 'Complete all seven separation stations in the laboratory.',
    stations: ['chem-filtration', 'chem-simple-distillation', 'chem-fractional-distillation', 'chem-separating-funnel', 'chem-paper-chromatography', 'chem-tlc', 'chem-sublimation'],
  },
  {
    id: 'metals-and-ions',
    title: 'Metals and ions',
    text: 'Complete the metals and the flame tests in the laboratory, and the cell house in the yard.',
    stations: ['chem-metals', 'chem-flame-tests', 'chem-electrolysis'],
  },
];

/** what a step of a quest above may ask for besides stations: a game played to its end */
export const visits: string[] = ['mini-end-point', 'mini-ammonia-plant'];

export const minigames: MiniGame[] = [
  {
    id: 'ammonia-plant',
    title: 'Run the ammonia plant',
    blurb: 'Set the pressure and the temperature, and make the most profit in three minutes.',
    rules: [
      'Ammonia brings money. Pressure costs it, because the compressor needs electricity and the steel wears.',
      'The blue line on the graph is the ammonia at equilibrium. The red dot is what the converter gives, because the gas stays in it for only 20 seconds.',
      'Too cool, and the reaction is slow. Too hot, and there is little ammonia to be had. Every place you try leaves a dot.',
      'There are three shifts of one minute. In each of them something changes, and the best setting moves.',
      'Your score is the profit in dollars.',
    ],
    requires: 'chem-ammonia',
    open: true,
    seconds: 180,
    rounds: 3,
    round: 'Shift',
    length: 'Three shifts of one minute',
    ending: 'the third shift ends',
    how: { touch: 'Hold a button to go on changing. The plant follows after a moment.', keys: 'Left and right arrow keys change the pressure, up and down the temperature. Hold a key to go on changing.' },
    noScore: 'The plant made a loss. Try about 450 °C and 250 atm to begin with.',
    medals: { bronze: 500, silver: 750, gold: 930 },
    maxScore: 1062,
  },
  {
    id: 'end-point',
    title: 'End point',
    blurb: 'Stop three titrations at just the right moment, against the clock.',
    rules: [
      'Each flask holds hydrochloric acid and phenolphthalein, and each needs a different volume of sodium hydroxide.',
      'Turn the tap of the burette to run it in: the further you open it, the faster it flows. Swirl the flask as you go.',
      'Shut the tap at the first pale pink that stays, then press End point. The closer you stop, the more points: up to 250 for each flask.',
      'If all three flasks score, every second left on the clock adds 3 points, up to 250.',
    ],
    requires: 'chem-titration',
    seconds: 120,
    round: 'Flask',
    length: 'Three flasks in 120 seconds',
    ending: 'the game is over',
    how: { touch: 'Drag the blue handle of the tap round, and drag the flask to swirl it, or use the buttons.', keys: 'Drag the tap and the flask, or use the arrow keys: up and down for the tap, left and right to swirl, E for one drop. Space is End point.' },
    noScore: 'Stop a flask at its end-point to score.',
    medals: { bronze: 400, silver: 650, gold: 850 },
    maxScore: 1000,
  },
];
