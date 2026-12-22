// The Fun fair's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'fair-keeper',
    name: 'Uncle Lim',
    role: 'Ride operator',
    idle: [
      'The roller coaster is up the ramp behind the fence, and the drop tower is at the end of the path to the east. Both are free today.',
      'You do nothing on the rides but hold on. A chip on your screen shows your height and your speed all the way.',
      'If a ride is too much, there is a way to get off at any time. Nobody minds.',
    ],
  },
];

export const quests: Quest[] = [];

export const badges: Badge[] = [];
