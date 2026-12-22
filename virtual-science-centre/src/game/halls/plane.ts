// The Aviation hangar's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'plane-engineer',
    name: 'Ms Priya',
    role: 'Aircraft engineer',
    idle: [
      'This jet stays in the hangar so that you can walk round it, under it and through it.',
      'The airstairs are on this side of the jet. Climb up and walk down the aisle: the exhibits are along it.',
      'Have a look at the engine under the wing on your way round.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'plane-window',
    giver: 'plane-engineer',
    title: 'The hole in the window',
    summary: 'Visitors keep asking Ms Priya about the tiny hole in each cabin window.',
    steps: [
      { text: 'Climb the airstairs and try the two window exhibits in the cabin', kind: 'station', targets: ['plane-window-hole', 'plane-foggy-windows'] },
      { text: 'Go back to Ms Priya inside the hangar door', kind: 'talk', targets: ['plane-engineer'] },
    ],
    offer: [
      'Hello! I am Priya, one of the engineers who look after this jet.',
      'Visitors keep asking me about the tiny hole near the bottom of each cabin window. It is there on purpose.',
      'Climb the airstairs just past me and walk down the aisle. Try the two window exhibits, then come and tell me what the hole is for.',
    ],
    reminder: ['The two window exhibits are in the first two bays of the cabin, one on each side of the aisle. Step into the glowing ring in front of each.'],
    thanks: ['So the hole is no mistake.', 'You have seen which pane takes the push of the air, and how the window stays clear. Thank you!'],
  },
  {
    id: 'plane-cruise',
    giver: 'plane-engineer',
    title: 'Steady cruise',
    summary: 'The thrust stand on the hangar floor needs someone to fly its model jet.',
    requires: 'plane-window',
    steps: [
      { text: 'Find the steady cruise on the thrust stand, beside the engine on the airstairs’ side of the jet', kind: 'station', targets: ['plane-jet-engine'] },
      { text: 'Go back to Ms Priya inside the hangar door', kind: 'talk', targets: ['plane-engineer'] },
    ],
    offer: [
      'One more job, if you have a minute.',
      'The thrust stand is on the hangar floor, beside the engine on this side of the jet. Its model jet should hold a steady 250 m/s.',
      'Work the throttle lever and find the thrust that keeps it there.',
    ],
    reminder: ['The thrust stand is on the hangar floor between the two airstairs, in front of the engine. Work its throttle lever.'],
    thanks: ['A steady cruise. Well flown!', 'Thrust forwards, drag backwards, and a steady speed once the two were balanced.'],
  },
];

export const badges: Badge[] = [];
