// The Light and sound hall's character, quests and badges. This file is also loaded by the sign-in service, so
// it imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'light-keeper',
    name: 'Mr Daniel',
    role: 'Laser technician',
    idle: [
      'The gallery of light is this room. The laser room is through the dark doorway at the far end, on the left.',
      'Walk round the screen wall inside the dark doorway. It keeps the daylight out of the laser room.',
      'The sound gallery is through the wide arch at the far end, on the right. The long spring is along its left wall.',
    ],
  },
];

export const quests: Quest[] = [];

export const badges: Badge[] = [];
