// The Deep sea dock's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
import type { Badge, Character, MiniGame, Quest } from '../data';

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
export const visits: string[] = [
  'ocean-swim', 'reef-clam', 'reef-sea-fan', 'reef-brain-coral', 'reef-ray', 'reef-turtle',
  // the deep dive (src/pages/deep-dive.ts): back at the surface from below 200 m, the hull crushed, a fish caught in the rail, and every animal in the logbook
  'dive-surfaced', 'dive-imploded', 'dive-trapped-fish', 'dive-logbook',
];

/** the two games played at the dock: their rules in numbers are in src/minigames/games/<id>.model.ts */
export const minigames: MiniGame[] = [
  {
    id: 'find-the-seabed',
    title: 'Find the seabed',
    blurb: 'Time the echo, work out the depth and lower a weight to the seabed.',
    rules: [
      'Press Ping. Sound travels at 1500 m/s in seawater, and the screen shows how long its echo takes.',
      'The sound goes down and back up, so depth = 1500 × echo time ÷ 2. Set that much cable with the winch wheel, then press Drop.',
      'Five places, up to 200 points each: 150 for being close and 50 for being quick. A cable more than 50 m out earns nothing for quickness.',
    ],
    requires: 'ocean-sonar',
    seconds: null,
    rounds: 5,
    round: 'Sounding',
    length: '5 soundings',
    ending: 'all five places are done',
    how: { touch: 'Tap Ping and Drop. Turn the blue wheel, or hold Less or More.', keys: 'Turn the blue wheel by dragging it, or hold the arrow keys. Space works Ping and Drop.' },
    noScore: 'Get a weight within 300 m of the seabed to score.',
    medals: { bronze: 400, silver: 700, gold: 900 },
    maxScore: 1000,
  },
  {
    id: 'hold-the-depth',
    title: 'Hold the depth',
    blurb: 'Keep the model submarine between the green lines for 60 seconds.',
    rules: [
      'Turn the valve to let water into the ballast tanks. The model gets heavier, and it sinks when its weight is more than the upthrust.',
      'Push the pump to blow water out. The model gets lighter and rises. When its weight equals the upthrust, it can hover.',
      'The lines move every 12 seconds. You score for every moment the whole submarine is between them, up to 1000 points.',
    ],
    requires: 'ocean-ballast',
    seconds: 60,
    round: 'Depth',
    length: '60 seconds',
    ending: 'time is up',
    how: { touch: 'Turn the red wheel and push the blue handle down, or hold the buttons.', keys: 'Drag the red wheel round and push the blue handle down, or hold the down and up arrow keys.' },
    noScore: 'Bring the submarine between the green lines to score.',
    medals: { bronze: 300, silver: 450, gold: 600 },
    maxScore: 1000,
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
    id: 'ocean-lookout',
    giver: 'ocean-scientist',
    title: 'What is out there?',
    summary: 'The sonar console on the dive platform looks round instead of down. Find three things with it.',
    requires: 'ocean-survey',
    steps: [
      { text: 'At the end of the dive platform’s north arm, find three things with the sonar console and log them', kind: 'station', targets: ['ocean-detect'] },
      { text: 'Go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'The sonar in the cabin tells you how deep the seabed is. There is another one on the dive platform that looks round, not down.',
      'Before the submarine leaves the dock, I want to know what is out there: which way it is, how far off, and whether it moves. Could you keep a lookout for me?',
      'The console is at the far end of the platform’s north arm, past the divers’ ladder. Find three things and log them.',
    ],
    reminder: ['The sonar console is on the dive platform, at the far end of the north arm, past the yellow mat of the divers’ ladder. Turn the brass wheel, ping, and ping again to see whether it moves.'],
    thanks: ['A wreck, a shoal of fish and a whale, each found by its echo.', 'Now I know what to steer clear of, and whom not to disturb. Thank you!'],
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
  {
    id: 'ocean-deep',
    giver: 'ocean-scientist',
    title: 'Out of the sunlight',
    summary: 'Take the small one-seat submarine down past 200 m, look round with its lamp, and climb out at the pier again.',
    requires: 'ocean-reef',
    steps: [
      { text: 'At the start of the pier, take the small submarine down below 200 m, come back to the surface and climb out', kind: 'visit', targets: ['dive-surfaced'] },
      { text: 'Go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'There is one more submarine you have not tried: the small orange one that hangs at the start of the pier. It has one seat, and today it is yours.',
      'Go down past 200 m, where very little sunlight is left, and sweep the lamp from side to side. It lights only a small part of the water at a time.',
      'The hull is built for 2000 m. If it starts to creak, go up. Then come back to the surface, climb out and tell me about it.',
    ],
    reminder: ['The small orange submarine hangs on the north side of the pier, close to the quay. Climb in at the yellow steps. Go below 200 m, come back to the surface and press Climb out.'],
    thanks: ['Welcome back to the daylight.', 'You took the small submarine below 200 m and brought it home. If you have time, I have a last job for you.'],
  },
  {
    id: 'ocean-logbook',
    giver: 'ocean-scientist',
    title: 'The deep logbook',
    summary: 'Find every animal between the surface and 2000 m with the small submarine’s lamp, and fill the logbook.',
    requires: 'ocean-deep',
    badge: 'full-logbook',
    steps: [
      { text: 'Fill the logbook of the small submarine: hold every animal in the light for a second', kind: 'visit', targets: ['dive-logbook'] },
      { text: 'Go back to Dr Kavitha near the start of the pier', kind: 'talk', targets: ['ocean-scientist'] },
    ],
    offer: [
      'The small submarine has a logbook. Keep an animal in the light for a second and it is written in, with its depth.',
      'Could you fill it for me? The logbook shows how many are still missing, and it keeps its pages from one dive to the next while you are at the centre.',
      'Take your time. Some of them are near the surface, and some only at the bottom.',
    ],
    reminder: ['Press Logbook in the small submarine to see which animals are still missing. Look for points of light in the dark: some animals make their own.'],
    thanks: ['Every page is full. You must have looked into every corner of that dive.', 'Thank you. This logbook goes on my shelf, next to my own.'],
  },
];

export const badges: Badge[] = [
  { id: 'reef-diver', title: 'Reef diver', text: 'Dive from the dock, reach the sand at the foot of the reef and find five things that live there.' },
  { id: 'full-logbook', title: 'Deep logbook', text: 'Find every animal of the deep dive with the lamp of the small submarine.' },
  {
    id: 'deep-sea-scientist',
    title: 'Deep sea scientist',
    text: 'Complete all thirteen experiments at the Deep sea dock.',
    stations: [
      'ocean-depth-gauge', 'ocean-ballast', 'ocean-fading-light', 'ocean-divers-air', 'ocean-hull', 'ocean-seagrass',
      'ocean-food-chain', 'ocean-sonar', 'ocean-coral', 'ocean-warming', 'ocean-shells', 'ocean-vent', 'ocean-detect',
    ],
  },
];
