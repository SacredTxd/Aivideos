// The hotel's characters, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'hotel-manager',
    name: 'Mr Raj',
    role: 'Night manager',
    idle: [
      'Your room is through the door on the north side of the lobby. The beds are ready from 8 pm.',
      'Please be in bed before midnight. Otherwise somebody from the hotel has to come and look for you, and you will sleep late.',
      'The lounge is on the south side. The pantry and the laundry are at the back, past the staircase.',
    ],
  },
];

/** things other than stations and halls that a quest's 'visit' step may name; report each with `host.did(id)` ('slept' is the game's own) */
export const visits: string[] = [];

export const quests: Quest[] = [
  {
    id: 'hotel-full-house',
    giver: 'hotel-manager',
    title: 'The full hotel',
    summary: 'Every room in the long corridor is taken, and guests keep arriving. Mr Raj needs help to find them rooms.',
    steps: [
      { text: 'Find rooms for the new guests at the console in front of the long corridor', kind: 'station', targets: ['hotel-hilbert'] },
      { text: 'Go back to Mr Raj at the reception desk', kind: 'talk', targets: ['hotel-manager'] },
    ],
    offer: [
      'Good day, and welcome to the Infinity Hotel. I am Mr Raj, the night manager.',
      'Your own room is ready, do not worry. My trouble is the long corridor at the back of the lobby. Every room in it is taken, and more guests are on their way.',
      'Can you find them rooms without sending anybody away? Step into the ring in front of the corridor.',
    ],
    reminder: ['The long corridor is straight ahead as you come in. The bell and the lever are on the console beside it.'],
    thanks: ['A room for everybody, and nobody was sent away. I have never seen the lobby so quiet.', 'That was good work. Thank you!'],
  },
  {
    id: 'hotel-ribbon',
    giver: 'hotel-manager',
    title: 'The gold ribbon',
    summary: 'Mr Raj has three new beds and one gold ribbon. Try the beds with the wooden sleeper and choose the best one for them.',
    steps: [
      { text: 'Try the three beds in the mattress room, to the right of the long corridor', kind: 'station', targets: ['hotel-bed'] },
      { text: 'Tell Mr Raj which bed you chose', kind: 'talk', targets: ['hotel-manager'] },
    ],
    offer: ['We have three new beds in the mattress room, and I cannot choose between them.', 'There is a wooden sleeper to try them with, so nobody has to lie down in the daytime. Please hang the gold ribbon on the best bed for that sleeper.'],
    reminder: ['The mattress room is through the arch to the right of the long corridor.'],
    thanks: ['The medium one, then. I will remember that other guests may choose differently, and keep all three.', 'Thank you! I hope you sleep well tonight.'],
  },
  {
    id: 'hotel-room-service',
    giver: 'hotel-manager',
    title: 'Room service',
    summary: 'Guests ask about the television, the warm pantry and the damp towels. Try all three machines for Mr Raj.',
    steps: [
      { text: 'Try the television in the lounge, the fridge in the pantry and the washing machine in the laundry', kind: 'station', targets: ['hotel-tv', 'hotel-fridge', 'hotel-washing-machine'] },
      { text: 'Tell Mr Raj what you found out', kind: 'talk', targets: ['hotel-manager'] },
    ],
    offer: [
      'Three guests rang before breakfast. One wants to know how the television makes yellow. One left the fridge open to cool the pantry, and now it feels warmer. One says that the towels are damp.',
      'I have no answers for them. The television is in the lounge on the south side. The pantry and the laundry are at the back, past the staircase.',
      'Could you try all three and tell me what to say?',
    ],
    reminder: ['The television is in the lounge on the south side. The fridge is in the pantry and the washing machine is in the laundry, both past the staircase.'],
    thanks: ['Red and green for yellow, keep the fridge shut, and 1200 for the towels. I will write that on a card for the desk.', 'Thank you. The guests will be pleased.'],
  },
  {
    id: 'hotel-first-night',
    giver: 'hotel-manager',
    title: 'The first night',
    summary: 'Go to bed in your own room before midnight, and say good morning to Mr Raj when you wake up.',
    steps: [
      { text: 'Go to bed in your room at the hotel, between 8 pm and midnight', kind: 'visit', targets: ['slept'] },
      { text: 'Say good morning to Mr Raj at the reception desk', kind: 'talk', targets: ['hotel-manager'] },
    ],
    offer: ['Will you stay with us tonight? Your room is through the door on the north side of the lobby.', 'The beds are ready from 8 pm. Please be in yours before midnight.', 'Come and say good morning when you are up.'],
    reminder: ['Your room is through the door on the north side of the lobby. The beds are ready from 8 pm.'],
    thanks: ['Good morning! Did you sleep well?', 'Your room is yours for as long as you stay. Come back any evening from 8 pm.'],
    badge: 'hotel-sound-sleeper',
  },
];

export const badges: Badge[] = [
  { id: 'hotel-sound-sleeper', title: 'Sound sleeper', text: 'Sleep in your own room at the hotel, and say good morning to Mr Raj.' },
  { id: 'hotel-five-stars', title: 'Five stars', text: 'Stamp all five stations of the Infinity Hotel.', stations: ['hotel-hilbert', 'hotel-bed', 'hotel-tv', 'hotel-fridge', 'hotel-washing-machine'] },
];
export const minigames: MiniGame[] = [];
