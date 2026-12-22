// The Deep sea dock's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'ocean-scientist',
    name: 'Dr Kavitha',
    role: 'Marine scientist',
    idle: [
      'The submarine is at the far end of the pier. Cross the dive platform and step in through the hatch in its side.',
      'The dive levers are on the console near the bow window. Bring the submarine back to the surface before you leave: the hatch stays shut until then.',
      'The ride down is speeded up. A real dive to the vent field takes about an hour.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'ocean-probe',
    giver: 'ocean-scientist',
    title: 'A reading before the dive',
    summary: 'Dr Kavitha lowers a pressure probe into the sea before every dive. Today the winch is yours.',
    steps: [
      { text: 'Work the winch on the pier and find the depth it asks for', kind: 'station', targets: ['ocean-depth-gauge'] },
      { text: 'Go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'Hello! I am Dr Kavitha, a marine scientist. The yellow submarine at the end of the pier is how I get to work.',
      'Before every dive I lower a pressure probe into the sea on a cable. Could you do it for me today?',
      'The winch is a short way along the pier, on your right as you walk out. Wind the probe down, log what it reads, then come and tell me what you found.',
    ],
    reminder: ['The winch is on the pier, on your right as you walk out towards the submarine. Step into the glowing ring in front of it and turn the yellow handle.'],
    thanks: ['You found the depth from the pressure alone. That is exactly how I use the probe.', 'Now I know what the sea has in store for the submarine today. Thank you!'],
  },
  {
    id: 'ocean-dive',
    giver: 'ocean-scientist',
    title: 'Down into the dark',
    summary: 'The submarine is ready. Learn to sink, hover and rise, then dive and log where the sunlight runs out.',
    requires: 'ocean-probe',
    steps: [
      { text: 'Board the submarine and practise on the ballast trainer, on the far wall to the left of the hatch', kind: 'station', targets: ['ocean-ballast'] },
      { text: 'At the bow window, dive and log the two depths the Fading light bench asks for', kind: 'station', targets: ['ocean-fading-light'] },
      { text: 'Surface, leave by the hatch and go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'Would you like to take the submarine down yourself?',
      'First get the feel of it. There is a ballast trainer on the far wall of the cabin, to your left as you come in: make its model sink, hover and rise.',
      'Then go to the bench at the bow window and dive. Watch the colour tiles outside as you go down, and log the two depths the bench asks for.',
    ],
    reminder: [
      'Walk to the end of the pier, cross the dive platform and step through the hatch. The ballast trainer is on the far wall, to your left.',
      'The Fading light bench is at the bow window, on the right-hand side. Its yellow lever takes the submarine down.',
    ],
    thanks: ['Welcome back to the surface!', 'You took her down, held her steady and brought her home, and you logged where the light runs out. I could not have done it better.'],
  },
];

export const badges: Badge[] = [];
