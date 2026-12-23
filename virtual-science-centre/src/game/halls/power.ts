// The Power station's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'power-engineer',
    name: 'Mr Arjun',
    role: 'Station engineer',
    idle: [
      'That is the steam turbine and its generator in the middle of the hall. The casing is cut away so that you can see inside.',
      'The dome generator and the open motor are just inside the big door, one on each side.',
      'The long table out in the switchyard has a model power line and a model town on it.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'power-spin',
    giver: 'power-engineer',
    title: 'Charge it and spin it',
    summary: 'Two machines on the turbine hall floor need a pair of hands.',
    steps: [
      { text: 'Try the dome generator and the open motor, on either side of the turbine hall’s big door', kind: 'station', targets: ['power-static-dome', 'power-motor'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'Good to see you! I am Arjun, the engineer on shift here.',
      'Two machines on this floor need a pair of hands. The dome generator is across the hall on the west side, and the open motor is just here on the east side.',
      'Charge the dome until the hair on its model head stands on end, and get the motor spinning both ways. Then come and tell me how it went.',
    ],
    reminder: ['The dome generator and the open motor stand just inside the big door, one on each side of the hall. Step into the glowing ring in front of each.'],
    thanks: ['Hair on end, and a motor that spins either way. Good work!', 'You charged the dome, and you found two ways to reverse the motor.'],
  },
  {
    id: 'power-town',
    giver: 'power-engineer',
    title: 'Light the model town',
    summary: 'The model town in the switchyard is dim, and Mr Arjun wants its lamps bright.',
    requires: 'power-spin',
    steps: [
      { text: 'Work the transformer bench and the model power line on the long table in the switchyard', kind: 'station', targets: ['power-transformer'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'One more job, if you have a minute.',
      'Out in the switchyard there is a long table with a model power line and a model town. The town’s lamps are dim when the power goes straight down the line.',
      'Try the loose coils on the bench first. Then throw the two big knife switches and see what you can do for the town.',
    ],
    reminder: ['The long table is out in the switchyard, on the east side of the path between the way in and the turbine hall’s big door.'],
    thanks: ['The town is bright again. Thank you!', 'A high voltage on the line, and far less power wasted in heating the cables on the way.'],
  },
  {
    id: 'power-circuits',
    giver: 'power-engineer',
    title: 'Lamps, a plug and a fuse',
    summary: 'Before anything is plugged in here, Mr Arjun wants the lamps and the kettle’s plug wired properly.',
    requires: 'power-town',
    steps: [
      { text: 'Hang the lamps in series and in parallel at the circuit wall, along the left-hand wall of the turbine hall', kind: 'station', targets: ['power-circuit-wall'] },
      { text: 'Wire the plug and choose its fuse at the bench on the left of the back wall', kind: 'station', targets: ['power-plug-and-fuse'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'You have seen the big machines. Now for the small ones that you meet every day.',
      'Along the left-hand wall, past the dome generator, there is a big circuit with hooks for lamps. Try the lamps in series and in parallel, and read the meters each time.',
      'Then go to the left end of the back wall. The kettle there needs its plug wired and the right fuse put in. Find out what the earth wire is for.',
    ],
    reminder: ['The circuit wall is on the left-hand wall of the turbine hall, past the dome generator. The plug is on the bench at the left end of the back wall.'],
    thanks: ['A plug wired like that is safe to use. Well done.', 'With the earth wire connected, the fault melted the fuse at once. Without it, the metal case stayed live.'],
  },
  {
    id: 'power-lift-and-count',
    giver: 'power-engineer',
    title: 'Lift it, and count it',
    summary: 'Two more benches: a magnet that can be switched off, and a counter for radiation.',
    requires: 'power-circuits',
    steps: [
      { text: 'Build an electromagnet that lifts the load and lets it go, on the right-hand wall of the turbine hall', kind: 'station', targets: ['power-electromagnet'] },
      { text: 'Find what stops each kind of radiation at the bench on the right of the back wall', kind: 'station', targets: ['power-radiation'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'There are two more benches in the turbine hall for you.',
      'On the right-hand wall, past the open motor, there is a small crane with a coil in place of a hook. Make it strong enough to lift its load, and make sure that it can let go again.',
      'Then try the radiation bench, at the right end of the back wall. Always count the background first.',
    ],
    reminder: ['The electromagnet is on the right-hand wall of the turbine hall, past the open motor. The radiation bench is at the right end of the back wall.'],
    thanks: ['A magnet that lets go when it is switched off: that is what the crane needs.', 'And you counted the background before anything else. Thank you!'],
  },
  {
    id: 'power-wind',
    giver: 'power-engineer',
    title: 'Catch the wind',
    summary: 'The small wind turbine in the switchyard is facing the wrong way.',
    requires: 'power-lift-and-count',
    steps: [
      { text: 'Bring the wind turbine in the corner of the switchyard into the wind, and find the best angle for its blades', kind: 'station', targets: ['power-wind-turbine'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'We have a small wind turbine out in the switchyard, and somebody has left it facing the wrong way.',
      'It is in the corner behind the long table. Take the end of its tail pole and walk it round until it faces the wind.',
      'There are three sets of blades on the rack beside it. Find out which set catches the most.',
    ],
    reminder: ['The wind turbine is in the far corner of the switchyard, behind the long table with the model power line. Step into the glowing ring in front of it.'],
    thanks: ['Facing the wind, with the blades at the right angle. It runs beautifully now.', 'And you have seen why we look at the wind speed before anything else. Thank you!'],
  },
  {
    id: 'power-long-view',
    giver: 'power-engineer',
    title: 'Half and half again',
    summary: 'Two new benches: trays of coins that decay, and a model of the air that keeps the ground warm.',
    requires: 'power-wind',
    steps: [
      { text: 'Shake the coins and the dice and find their half-lives, at the bench in the middle of the back wall', kind: 'station', targets: ['power-half-life'] },
      { text: 'Hang gas molecules over the model ground at the bench on the left-hand wall, past the circuit wall', kind: 'station', targets: ['power-greenhouse'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'Two new benches came in, and I would like you to be the first to try them.',
      'One is in the middle of the back wall. It has a tray of coins and a tray of dice. Shake them, take out the ones that decayed, and watch the curve grow on the board.',
      'The other is on the left-hand wall, past the circuit wall. It shows how gases in the air keep the ground warm. Hang them up one at a time.',
    ],
    reminder: ['The half-life bench is in the middle of the back wall. The greenhouse bench is on the left-hand wall, past the circuit wall.'],
    thanks: ['Half of what is left, every time. That is what a half-life means.', 'And the ground stays warm because the gases in the air absorb the infrared radiation that it emits and send part of it back down. Thank you for testing both.'],
  },
  {
    id: 'power-one-day',
    giver: 'power-engineer',
    title: 'One day on shift',
    summary: 'Mr Arjun needs a break, and the town needs its electricity.',
    requires: 'power-long-view',
    badge: 'power-shift-done',
    steps: [
      { text: 'Play “Keep the lights on” at the control desk in the turbine hall', kind: 'visit', targets: ['mini-lights-on'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: ['I have been on shift since midnight. Would you take the control desk for one day of the town?', 'It is on the right-hand wall, past the crane with the coil. The stopwatch beside it starts the day. Keep the supply equal to the demand.'],
    reminder: ['The control desk is on the right-hand wall of the turbine hall, past the electromagnet. Stand by the stopwatch.'],
    thanks: ['The town had its electricity, and I had my break. Thank you!'],
  },
];

export const badges: Badge[] = [
  {
    id: 'power-engineer-badge',
    title: 'Station engineer',
    text: 'Complete all ten stations in the Power station.',
    stations: ['power-static-dome', 'power-circuit-wall', 'power-plug-and-fuse', 'power-electromagnet', 'power-motor', 'power-transformer', 'power-radiation', 'power-wind-turbine', 'power-half-life', 'power-greenhouse'],
  },
  { id: 'power-shift-done', title: 'Shift done', text: 'Run the power supply of a town for one day, for Mr Arjun.' },
];

/** the game at the control desk reports a finished day as this visit */
export const visits: string[] = ['mini-lights-on'];

export const minigames: MiniGame[] = [
  {
    id: 'lights-on',
    title: 'Keep the lights on',
    blurb: 'Run the power supply of a town in Singapore for one whole day.',
    rules: [
      'Keep the supply equal to the demand from midnight to midnight. If the supply is too small, the generators slow down and the frequency falls below 50 Hz. If it is too large, they speed up.',
      'The gas power station follows its lever slowly. The battery answers at once but can run empty. Solar follows the Sun and the clouds: its lever only sets how many of the panels are in use.',
      'Up to 700 points for keeping the frequency between 49.8 Hz and 50.2 Hz, with half points between 49.5 Hz and 50.5 Hz. Up to 300 more for the gas you save.',
      'The gas power station and the battery must both help at the evening peak, so save some charge.',
    ],
    requires: 'power-transformer',
    seconds: 66,
    round: 'Day',
    length: 'One day in 66 seconds',
    ending: 'the day is over',
    how: { touch: 'Drag the three levers up and down, or use the buttons.', keys: 'Drag the levers, or use the keys: Q and A for gas, W and S for the battery, E and D for solar.' },
    noScore: 'Keep the frequency near 50 Hz to score.',
    medals: { bronze: 450, silver: 650, gold: 800 },
    maxScore: 1000,
  },
];
