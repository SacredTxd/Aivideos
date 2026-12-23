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
      'The beam on my mirror bench has been knocked out of line. Two mirrors should reflect it round the wall on the bench and onto the target.',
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
  {
    id: 'light-inside-glass',
    giver: 'light-keeper',
    title: 'Into the glass',
    summary: 'Two more benches in the laser room: one to measure how glass bends light, one to keep light inside it.',
    requires: 'light-pictures',
    steps: [
      { text: 'Swing the ray box at the refraction bench on the back wall of the laser room, and name the unknown liquid', kind: 'station', targets: ['light-refraction'] },
      { text: 'Find the critical angle and send light down the fibre at the bench on the right of the laser room', kind: 'station', targets: ['light-fibre'] },
      { text: 'Go back to Mr Daniel near the door of the gallery of light', kind: 'talk', targets: ['light-keeper'] },
    ],
    offer: [
      'Since you are good with a beam: there are two more benches in the laser room.',
      'The one on the back wall measures how much a glass block bends the light. Somebody has also left a tank of liquid there with no name on it.',
      'The one on the right-hand side has a long strip of glass that light goes into at one end and comes out of at the other, bends and all. Find out why it stays inside.',
    ],
    reminder: ['Both benches are in the laser room, behind the screen wall: refraction on the back wall, and the fibre on the right-hand side, across from the mirrors.'],
    thanks: ['Water, was it? The refractive index gave it away.', 'And above the critical angle, all of the light is reflected back inside the glass. Now you know why it stays in the fibre.'],
  },
  {
    id: 'light-seen-and-heard',
    giver: 'light-keeper',
    title: 'Past the ends of the rainbow',
    summary: 'One bench finds what lies past the red and the violet. Another draws a picture of a note.',
    requires: 'light-inside-glass',
    steps: [
      { text: 'Find what lies past the two ends of the band of colours at the spectrum bench, beside the door of the gallery of light', kind: 'station', targets: ['light-spectrum'] },
      { text: 'Pluck the string at the oscilloscope on the back wall of the sound gallery, and match the mystery note', kind: 'station', targets: ['light-sound-scope'] },
      { text: 'Go back to Mr Daniel near the door of the gallery of light', kind: 'talk', targets: ['light-keeper'] },
    ],
    offer: [
      'Two benches are left, and then you will have seen all my hall has to show.',
      'The spectrum bench is in this gallery, against the same wall as the door. Carry the thermometer and the card along the colours, and do not stop where the colours stop.',
      'The other one is on the back wall of the sound gallery: a string to pluck and an oscilloscope that draws its note. There is a mystery trace on the screen to match.',
    ],
    reminder: ['The spectrum bench is in the gallery of light, against the wall with the door in it. The oscilloscope is on the back wall of the sound gallery, through the wide arch.'],
    thanks: ['Infrared past the red, ultraviolet past the violet: there is more in the light than we can see.', 'And a higher note has a shorter period on the screen, while a louder one is taller. You have done every bench in the hall. Thank you!'],
  },
];

export const badges: Badge[] = [
  {
    id: 'light-master',
    title: 'Light and sound master',
    text: 'Complete all seven stations in the Light and sound hall.',
    stations: ['light-mirrors', 'light-refraction', 'light-fibre', 'light-lens', 'light-waves', 'light-sound-scope', 'light-spectrum'],
  },
];
