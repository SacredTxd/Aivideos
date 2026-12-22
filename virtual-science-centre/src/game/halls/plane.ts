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
  {
    id: 'plane-cabin',
    giver: 'plane-engineer',
    title: 'Fit to fly',
    summary: 'Three exhibits in the cabin show what a flight does to its passengers.',
    requires: 'plane-cruise',
    steps: [
      { text: 'In the cabin, try the seatbelt rig, the oxygen masks and the popping ears exhibit', kind: 'station', targets: ['plane-seatbelt', 'plane-oxygen-masks', 'plane-popping-ears'] },
      { text: 'Go back to Ms Priya inside the hangar door', kind: 'talk', targets: ['plane-engineer'] },
    ],
    offer: [
      'New cabin crew learn three things on their first day, and the cabin has an exhibit for each.',
      'Walk on down the aisle past the windows. Send the crash dummy down the seatbelt rig, drop the oxygen masks, and work the pump at the model ear.',
      'Come and tell me what you find.',
    ],
    reminder: ['The seatbelt rig, the oxygen masks and the model ear are in the middle bays of the cabin, on both sides of the aisle. Step into the glowing ring in front of each.'],
    thanks: [
      'With the belt undone the dummy kept moving when the seat slowed down. The belt provides the force that slows you with the plane.',
      'And you saw what a fall in cabin pressure does: to the eardrum, and to the oxygen in every breath. You would pass your first day.',
    ],
  },
  {
    id: 'plane-built',
    giver: 'plane-engineer',
    title: 'Built to fly',
    summary: 'Ms Priya has three last questions about the jet: where its fuel is carried, what it is made of, and what happens when the fuel burns.',
    requires: 'plane-cabin',
    steps: [
      { text: 'In the cabin, try the wing fuel pump at the wing window and the alloy bench in the galley', kind: 'station', targets: ['plane-wing-fuel', 'plane-alloy'] },
      { text: 'On the hangar floor, try the jet fuel burner on the far side of the jet from the airstairs', kind: 'station', targets: ['plane-jet-fuel'] },
      { text: 'Go back to Ms Priya inside the hangar door', kind: 'talk', targets: ['plane-engineer'] },
    ],
    offer: [
      'Three last questions, and then you know this jet as well as I do.',
      'Why is the fuel carried in the wings? The pump wheel at the wing window will show you. Why is the body made of an alloy? Push the ball models in the galley, at the far end of the aisle.',
      'And what happens when the fuel burns? The burner bench is on the hangar floor, on the far side of the jet from the airstairs.',
    ],
    reminder: ['The wing fuel pump is at the wing window in the cabin and the alloy bench is in the galley at the far end of the aisle. The jet fuel burner is on the hangar floor, on the far side of the jet from the airstairs.'],
    thanks: [
      'Fuel in the wings, and the moment at the wing root came down. Layers of atoms that cannot slide so easily, and a strip that sprang back.',
      'And a blue flame once the burner had enough air. That is every exhibit in the hangar. Thank you for your help!',
    ],
  },
];

export const badges: Badge[] = [
  {
    id: 'hangar-engineer',
    title: 'Hangar engineer',
    text: 'Complete all nine experiments in the Aviation hangar.',
    stations: ['plane-window-hole', 'plane-foggy-windows', 'plane-popping-ears', 'plane-oxygen-masks', 'plane-jet-engine', 'plane-seatbelt', 'plane-wing-fuel', 'plane-alloy', 'plane-jet-fuel'],
  },
];
