// The Power station's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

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
    thanks: ['The town is bright again. Thank you!', 'A high voltage on the line, and far less power lost as heat on the way.'],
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
    summary: 'The last two benches: a magnet that can be switched off, and a counter for radiation.',
    requires: 'power-circuits',
    steps: [
      { text: 'Build an electromagnet that lifts the load and lets it go, on the right-hand wall of the turbine hall', kind: 'station', targets: ['power-electromagnet'] },
      { text: 'Find what stops each kind of radiation at the bench on the right of the back wall', kind: 'station', targets: ['power-radiation'] },
      { text: 'Go back to Mr Arjun inside the turbine hall door', kind: 'talk', targets: ['power-engineer'] },
    ],
    offer: [
      'Two benches left, and then you will have worked every one in the station.',
      'On the right-hand wall, past the open motor, there is a small crane with a coil in place of a hook. Make it strong enough to lift its load, and make sure that it can let go again.',
      'Then try the radiation bench, at the right end of the back wall. Always count the background first.',
    ],
    reminder: ['The electromagnet is on the right-hand wall of the turbine hall, past the open motor. The radiation bench is at the right end of the back wall.'],
    thanks: ['A magnet that lets go when it is switched off: that is what the crane needs.', 'And you counted the background before anything else. You have worked every bench in the station. Thank you!'],
  },
];

export const badges: Badge[] = [
  {
    id: 'power-engineer-badge',
    title: 'Station engineer',
    text: 'Complete all seven stations in the Power station.',
    stations: ['power-static-dome', 'power-circuit-wall', 'power-plug-and-fuse', 'power-electromagnet', 'power-motor', 'power-transformer', 'power-radiation'],
  },
];
