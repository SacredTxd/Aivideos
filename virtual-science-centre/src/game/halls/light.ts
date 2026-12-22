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

export const quests: Quest[] = [
  {
    id: 'light-beam',
    giver: 'light-keeper',
    title: 'Round the corner',
    summary: 'The beam on Mr Daniel’s mirror bench has been knocked out of line.',
    steps: [
      { text: 'Go through the dark doorway into the laser room and hit both targets on the mirror bench', kind: 'station', targets: ['light-mirrors'] },
      { text: 'Go back to Mr Daniel near the door of the gallery of light', kind: 'talk', targets: ['light-keeper'] },
    ],
    offer: [
      'Hello! I am Daniel. I look after the lasers in this hall.',
      'The beam on my mirror bench has been knocked out of line. It should bend round the wall on the bench and land on the target.',
      'The laser room is through the dark doorway at the far end, on the left. Walk round the screen wall, turn the two mirrors on the bench, and hit both targets for me.',
    ],
    reminder: ['The mirror bench is against the left wall of the laser room, through the dark doorway at the far end of this gallery. Step into the glowing ring in front of it.'],
    thanks: ['Both targets lit. Thank you!', 'At each mirror the angle of reflection was equal to the angle of incidence, both measured from the normal.'],
  },
  {
    id: 'light-pictures',
    giver: 'light-keeper',
    title: 'Pictures and waves',
    summary: 'The optical bench and the wave machine both need a careful pair of hands.',
    requires: 'light-beam',
    steps: [
      {
        text: 'Find the three pictures on the optical bench in the gallery of light, and make both kinds of wave on the wave machine in the sound gallery',
        kind: 'station',
        targets: ['light-lens', 'light-waves'],
      },
      { text: 'Go back to Mr Daniel near the door of the gallery of light', kind: 'talk', targets: ['light-keeper'] },
    ],
    offer: [
      'Two more exhibits could do with a careful pair of hands.',
      'The optical bench is against the left-hand wall of this gallery as you come in. Slide the lit arrow and the screen until the picture is sharp.',
      'The wave machine is the long spring in the sound gallery, through the wide arch at the far end. Shake its handle and watch what travels along it.',
      'Come and tell me what you find.',
    ],
    reminder: [
      'The optical bench is against the left-hand wall of this gallery. The wave machine is along the left wall of the sound gallery, through the wide arch at the far end. Step into the glowing ring in front of each.',
    ],
    thanks: [
      'A sharp picture only where the rays meet, and a magnifying glass once the object is closer to the lens than F. Well found!',
      'And the spring: the wave travelled from one end to the other, while each coil only vibrated about its own place.',
    ],
  },
];

// no badge yet: a hall badge waits until all seven of the hall's stations are built
export const badges: Badge[] = [];
