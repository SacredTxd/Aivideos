// The Light and sound hall's character, quests and badges. This file is also loaded by the sign-in service, so
// it imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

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
      'Two more benches are waiting for you.',
      'The spectrum bench is in this gallery, against the same wall as the door. Carry the thermometer and the card along the colours, and do not stop where the colours stop.',
      'The other one is on the back wall of the sound gallery: a string to pluck and an oscilloscope that draws its note. There is a mystery trace on the screen to match.',
    ],
    reminder: ['The spectrum bench is in the gallery of light, against the wall with the door in it. The oscilloscope is on the back wall of the sound gallery, through the wide arch.'],
    thanks: ['Infrared past the red, ultraviolet past the violet: there is more in the light than we can see.', 'And a higher note has a shorter period on the screen, while a louder one is taller. Thank you! I have three newer benches as well, when you are ready for them.'],
  },
  {
    id: 'light-three-more',
    giver: 'light-keeper',
    title: 'Split it, slow it, tune it',
    summary: 'Three newer benches: a glass prism, a tank of ripples and a string to tune.',
    requires: 'light-seen-and-heard',
    steps: [
      { text: 'Catch the colours at the prism bench beside the door of the gallery of light, and measure the waves in the ripple tank on its far wall', kind: 'station', targets: ['light-prism', 'light-ripple'] },
      { text: 'Tune the string to the fork at the bench against the right-hand wall of the sound gallery', kind: 'station', targets: ['light-string'] },
      { text: 'Go back to Mr Daniel near the door of the gallery of light', kind: 'talk', targets: ['light-keeper'] },
    ],
    offer: [
      'Two of my newer benches are in this room, and one is in the sound gallery.',
      'The prism bench is against the same wall as the door, on the other side of the door from the spectrum bench. Turn the glass and catch what comes out of it.',
      'The ripple tank is on the far wall, between the dark doorway and the wide arch. Turn its crank, lay a glass plate in the water and see what the waves do.',
      'Then go through the arch. Across from the long spring there is a string to tune. Listen carefully while you do it.',
    ],
    reminder: ['The prism bench is beside the door of this gallery. The ripple tank is on the far wall, between the dark doorway and the arch. The string is against the right-hand wall of the sound gallery, across from the long spring.'],
    thanks: ['So all those colours were in the white light from the start.', 'And you have a string in tune with my fork, and waves measured in deep water and in shallow. You have done every bench in the hall. Thank you!'],
  },
  {
    id: 'light-round-the-walls',
    giver: 'light-keeper',
    title: 'Round the walls',
    summary: 'Mr Daniel has built a wall of mirrors in the laser room, with a beam to guide through it.',
    requires: 'light-seen-and-heard',
    badge: 'light-beam-guide',
    steps: [
      { text: 'Solve a room of the beam maze on the back of the screen wall in the laser room', kind: 'visit', targets: ['mini-beam-maze'] },
      { text: 'Go back to Mr Daniel near the door of the gallery of light', kind: 'talk', targets: ['light-keeper'] },
    ],
    offer: ['I have made something new for the laser room: a board of mirrors on the back of the screen wall.', 'Press a mirror and it turns. Guide the beam past the walls to the ring. The stopwatch at the end of the screen wall starts it.'],
    reminder: ['The board hangs on the back of the screen wall. Go into the laser room and turn round. The stopwatch stands beside it.'],
    thanks: ['Every mirror in its place. You have a steady hand and a good eye.'],
  },
];

export const badges: Badge[] = [
  {
    id: 'light-master',
    title: 'Light and sound master',
    text: 'Complete all ten stations in the Light and sound hall.',
    stations: ['light-mirrors', 'light-refraction', 'light-fibre', 'light-lens', 'light-waves', 'light-sound-scope', 'light-spectrum', 'light-prism', 'light-string', 'light-ripple'],
  },
  { id: 'light-beam-guide', title: 'Beam guide', text: 'Guide the beam to the ring in the laser room, for Mr Daniel.' },
];

/** the game on the mirror wall reports a solved room as this visit */
export const visits: string[] = ['mini-beam-maze'];

export const minigames: MiniGame[] = [
  {
    id: 'beam-maze',
    title: 'Beam maze',
    blurb: 'Turn the mirrors and guide the beam past the walls to the ring.',
    rules: [
      'Press a mirror to turn it one step, 22.5° clockwise. The beam moves at once.',
      'At every mirror the angle of reflection equals the angle of incidence. Both are measured from the normal, the dashed line at right angles to the mirror.',
      'Guide the beam to the ring. Each of the five rooms needs all of its mirrors.',
      'A room is worth 200 points, less 3 for every second you take, and never less than 50.',
    ],
    requires: 'light-mirrors',
    seconds: null,
    rounds: 5,
    round: 'Room',
    length: 'Five rooms',
    ending: 'the fifth room is solved',
    how: { touch: 'Tap a mirror on the wall, or its button.', keys: 'Click a mirror, or press its number: 1 to 5.' },
    noScore: 'Solve a room to score.',
    medals: { bronze: 450, silver: 650, gold: 820 },
    maxScore: 1000,
  },
];
