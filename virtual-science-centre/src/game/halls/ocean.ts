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

/** what the diver's swim reports with `host.did`: the foot of the reef reached, and five things found on the reef */
export const visits: string[] = ['ocean-swim', 'reef-clam', 'reef-sea-fan', 'reef-brain-coral', 'reef-ray', 'reef-turtle'];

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
  {
    id: 'ocean-survey',
    giver: 'ocean-scientist',
    title: 'Survey the deep',
    summary: 'Four more exhibits in the submarine show how it survives the deep, finds the seabed and what lives down there.',
    requires: 'ocean-dive',
    steps: [
      { text: 'In the submarine, try the hull press and the sonar', kind: 'station', targets: ['ocean-hull', 'ocean-sonar'] },
      { text: 'Still in the submarine, build the deep sea food chains and dive to the vent', kind: 'station', targets: ['ocean-food-chain', 'ocean-vent'] },
      { text: 'Surface, leave by the hatch and go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'You handle the submarine well. I have a survey to finish, and the instruments are all in her cabin.',
      'Try the hull press and the sonar first. Then build the food chains on the board by the hatch, and take her all the way down to the vent field.',
      'Come and tell me what you find down there.',
    ],
    reminder: ['The hull press, the sonar and the food chain board are in the cabin of the submarine, and the vent bench is at the bow window. Step into the glowing ring at each.'],
    thanks: [
      'The round hull stood the pressure, and the echo gave you the depth of the seabed.',
      'And you found what the animals of the deep live on: dead material sinking from above, and at the vent, food made by bacteria. My survey is done. Thank you!',
    ],
  },
  {
    id: 'ocean-sunlit',
    giver: 'ocean-scientist',
    title: 'The sunlit layer',
    summary: 'Two winches in the bays of the pier lower a model diver and a cage of seagrass into the sunlit water.',
    requires: 'ocean-survey',
    steps: [
      { text: 'In the bays of the pier, bring the model diver up safely and count the seagrass bubbles', kind: 'station', targets: ['ocean-divers-air', 'ocean-seagrass'] },
      { text: 'Go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'Not all my work is in the deep. Most of the sea’s life is in the top layer, where the sunlight reaches.',
      'There are two winches in the bays of the pier, one on each side. One brings a model diver up from 30 m. The other lowers a cage of seagrass with a camera on it.',
      'Work them both, then come and tell me what you find.',
    ],
    reminder: ['The diver’s winch and the seagrass winch are in the two bays of the pier, one on each side, about half way out. Step into the glowing ring at each and turn the yellow handle.'],
    thanks: [
      'The air in the lungs expanded as the diver rose, so the diver had to keep breathing out.',
      'And the seagrass made fewer bubbles where the light was dim. That is why the sea’s plants and algae grow near the surface.',
    ],
  },
  {
    id: 'ocean-changing',
    giver: 'ocean-scientist',
    title: 'A changing sea',
    summary: 'Three benches under the wet lab’s veranda show what warming and carbon dioxide do to the sea.',
    requires: 'ocean-sunlit',
    steps: [
      { text: 'Under the veranda of the wet lab, try the warming, coral and shells benches', kind: 'station', targets: ['ocean-warming', 'ocean-coral', 'ocean-shells'] },
      { text: 'Go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'One last thing, and it is the part of my work that worries me most.',
      'Under the veranda of the wet lab, the shed just north of here, there are three benches. They show what a warming sea and more carbon dioxide do to the water, the corals and the animals with shells.',
      'Try all three, then come and tell me what you find.',
    ],
    reminder: ['The three benches are under the veranda of the wet lab, the shed on the north side of the path from the campus. Step into the glowing ring at each.'],
    thanks: [
      'So the sea takes in a great deal of heat for a small rise in temperature, and still the corals turn white when the water stays too warm.',
      'And more carbon dioxide in the water makes shells harder to build. You have done every experiment on the dock. Talk to me once more: I have a treat for you.',
    ],
  },
  {
    id: 'ocean-reef',
    giver: 'ocean-scientist',
    title: 'A dive on the reef',
    summary: 'Put on a mask and an air cylinder, climb down the ladder and swim over the reef under the dock.',
    requires: 'ocean-changing',
    badge: 'reef-diver',
    steps: [
      {
        text: 'Dive from the ladder on the north arm of the dive platform: swim down to the sand at the foot of the reef, and find the giant clam, the sea fan, the brain coral, the ray and the turtle',
        kind: 'visit',
        targets: ['ocean-swim', 'reef-clam', 'reef-sea-fan', 'reef-brain-coral', 'reef-ray', 'reef-turtle'],
      },
      { text: 'Climb out by the ladder and go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'You have done every job on the dock. Would you like to see the reef for yourself?',
      'There is a ladder on the north arm of the dive platform, by the yellow mat. Dive in there and swim down to the sand at the foot of the reef. The depth and the pressure of the water are on your screen all the way.',
      'Look for five things while you are down there: the giant clam, the big sea fan, the brain coral, the ray and the turtle. Keep to the reef: the deep water beyond the buoy line is for the submarine.',
    ],
    reminder: [
      'The ladder is on the north arm of the dive platform, at the end of the pier, by the yellow mat. Swim with the same keys you walk with: Space rises and C sinks.',
      'Find the giant clam, the big sea fan, the brain coral, the ray and the turtle, and swim down to the sand at the foot of the reef. You can climb out and dive again as often as you like.',
    ],
    thanks: ['Welcome back! You swam down to the foot of the reef, where the sand is about 18 m below the surface, and the pressure of the water grew all the way.', 'And you saw how the colours fade with depth, just as they did from the submarine’s window. Thank you for all your help!'],
  },
];

export const badges: Badge[] = [
  { id: 'reef-diver', title: 'Reef diver', text: 'Dive from the dock, reach the sand at the foot of the reef and find five things that live there.' },
  {
    id: 'deep-sea-scientist',
    title: 'Deep sea scientist',
    text: 'Complete all twelve experiments at the Deep sea dock.',
    stations: [
      'ocean-depth-gauge', 'ocean-ballast', 'ocean-fading-light', 'ocean-divers-air', 'ocean-hull', 'ocean-seagrass',
      'ocean-food-chain', 'ocean-sonar', 'ocean-coral', 'ocean-warming', 'ocean-shells', 'ocean-vent',
    ],
  },
];
