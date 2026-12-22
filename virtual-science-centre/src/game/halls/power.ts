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
];

export const badges: Badge[] = [];
