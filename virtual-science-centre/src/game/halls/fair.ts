// The Fun fair's character, quests and badges. This file is also loaded by the sign-in service, so it
// imports nothing but types: write station ids out as plain strings.
//
// The first quest is for the two rides. A ride is not a station: the fair reports each finished ride to the
// game as a visit, to 'fair-coaster' or 'fair-drop-tower', and the quest's step waits for both.
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'fair-keeper',
    name: 'Uncle Lim',
    role: 'Ride operator',
    idle: [
      'The roller coaster is up the ramp behind the fence, and the drop tower is at the end of the path to the east. Both are free today.',
      'You do nothing on the rides but hold on. A chip on your screen shows your height and your speed all the way.',
      'If a ride is too much, there is a way to get off at any time. Nobody minds.',
      'Through the arch in the west is the carnival: food, prize stalls and the big wheel.',
    ],
  },
  {
    id: 'fair-cook',
    name: 'Uncle Osman',
    role: 'Food stand',
    idle: [
      'Burgers and cola, and a question with every order.',
      'Ice first, then pour slowly. Otherwise half of the cola ends up on the counter.',
      'A good recipe is an equation. You only have to balance it once.',
      'See the three prize stalls over there? They all promise the same. I have sold lunch to their customers for years, and I have my doubts about one of them.',
    ],
  },
];

export const quests: Quest[] = [
  {
    id: 'fair-rides',
    giver: 'fair-keeper',
    title: 'Hold on tight',
    summary: 'Uncle Lim wants both big rides tried out before the crowds come.',
    steps: [
      { text: 'Ride the roller coaster and the drop tower, each to the end', kind: 'visit', targets: ['fair-coaster', 'fair-drop-tower'] },
      { text: 'Go back to Uncle Lim at the ticket kiosk', kind: 'talk', targets: ['fair-keeper'] },
    ],
    offer: [
      'Welcome to the fair! Everyone calls me Uncle Lim. I run the two big rides.',
      'Would you try them both for me before the crowds come? The roller coaster is up the ramp behind the fence. The drop tower is at the end of the path to the east.',
      'You only have to sit tight. Watch the chip on your screen for your height and your speed, and read the board beside each ride when you are back on the ground.',
    ],
    reminder: ['Ride both to the end: the roller coaster from the platform at the top of the ramp, and the drop tower through the gate at the end of the east path. The board beside each ride fills in when you get off.'],
    thanks: [
      'Both rides, and still on your feet!',
      'The boards tell the story. On the roller coaster you were fastest at the bottom of the first drop, and no hill after the lift hill was as high. On the drop tower you fell 20 m in 2.0 s.',
    ],
  },
  {
    id: 'fair-stalls',
    giver: 'fair-keeper',
    title: 'Three stalls to test',
    summary: 'The three hands-on stalls on the lawn need a tester: the drop timer, the stopping track and the high striker.',
    requires: 'fair-rides',
    steps: [
      { text: 'Try the drop timer, the stopping track and the high striker on the lawn', kind: 'station', targets: ['fair-drop-timer', 'fair-stopping-track', 'fair-high-striker'] },
      { text: 'Go back to Uncle Lim at the ticket kiosk', kind: 'talk', targets: ['fair-keeper'] },
    ],
    offer: [
      'On the rides you only sit. The three stalls on the lawn are for your hands.',
      'The drop timer stands near the drop tower. The stopping track is on the west lawn, in front of the roller coaster\'s platform. The high striker is between them, beside the path to the ramp.',
      'Drop the balls, stop the kart and ring the bell. Then come and tell me what you found.',
    ],
    reminder: ['Three stalls: the drop timer near the drop tower, the stopping track on the west lawn, and the high striker beside the path to the ramp. Step into the glowing ring at each.'],
    thanks: [
      'So the heavy ball and the light ball landed together, and with the air pumped out the feather kept up with the coin.',
      'Twice the speed took four times the distance to stop. And for the same hit, the heavier the puck, the lower it stops. You know this fair as well as I do now!',
    ],
  },
  {
    id: 'fair-scream',
    giver: 'fair-keeper',
    title: 'Loud on the way down',
    summary: 'Uncle Lim has fitted a scream meter to the roller coaster and wants to see its needle move.',
    requires: 'fair-stalls',
    steps: [
      { text: 'Play Scream meter at the challenge post beside the way to the roller coaster, and score', kind: 'visit', targets: ['mini-scream-meter'] },
      { text: 'Go back to Uncle Lim at the ticket kiosk', kind: 'talk', targets: ['fair-keeper'] },
    ],
    offer: [
      'One more thing for you. I have fitted a scream meter to the roller coaster.',
      'It counts only what it hears on the way down. Wait for the countdown, then let go. The post stands beside the way to the ramp.',
      'If you have no microphone, or people near you are working, you can play it with one button.',
    ],
    reminder: ['The post of the Scream meter stands before the fence, just east of the way to the roller coaster\'s ramp. Three drops, and it counts you down to each.'],
    thanks: [
      'I heard you from here!',
      'You know what the meter measures? A louder sound is a vibration with a larger amplitude: it pushes the thin disc in the microphone further to and fro. How high or low your scream is makes no difference to it.',
    ],
  },
];

quests.push(
  {
    id: 'fair-science-lunch',
    giver: 'fair-cook',
    title: 'Science on the side',
    summary: 'Uncle Osman sells burgers and cola at the carnival and wants to know what is going on in them. Five benches stand beside the food stand.',
    badge: 'fair-science-lunch',
    steps: [
      { text: 'Find out why ice floats on cola', kind: 'station', targets: ['fair-ice'] },
      { text: 'Find out why cola fizzes over, and what presses in a sealed bottle', kind: 'station', targets: ['fair-fizz', 'fair-bottle'] },
      { text: 'Build burgers until something runs out', kind: 'station', targets: ['fair-burger'] },
      { text: 'Measure how much energy is in a burger', kind: 'station', targets: ['fair-bomb'] },
      { text: 'Go back to Uncle Osman at the food stand', kind: 'talk', targets: ['fair-cook'] },
    ],
    offer: [
      'Welcome! Before you order, help me with something. Every day I drop ice into cola and it foams over. Every day I run out of cheese before I run out of buns. There must be a reason.',
      'The five benches beside my stand are for finding out. Start with the ice and work your way down to the burger. Then come and explain it to me.',
    ],
    reminder: ['The five benches stand in a row beside my stand, along the edge of the square. Come back when you have tried all five.'],
    thanks: ['So the ice only gives the bubbles a place to start, and the cheese is my limiting ingredient. I will buy more cheese. Thank you!'],
  },
  {
    id: 'fair-rigged',
    giver: 'fair-cook',
    title: 'One stall cheats',
    summary: 'Uncle Osman thinks that one of the three prize stalls is not honest. Learn how a fair wheel behaves, then find the one that is not.',
    badge: 'fair-rigged',
    steps: [
      { text: 'Find out what a fair prize wheel does in many spins', kind: 'station', targets: ['fair-wheel'] },
      { text: 'Play Which stall is rigged? at the post beside the prize stalls, and score', kind: 'visit', targets: ['mini-rigged-stall'] },
      { text: 'Go back to Uncle Osman at the food stand', kind: 'talk', targets: ['fair-cook'] },
    ],
    offer: [
      'My customers tell me things. Some come back from the prize stalls with a bear under each arm. Others never win, and they always say the same: just bad luck.',
      'Is it? Try the big prize wheel west of the stalls first, so that you know what an honest wheel does. Then test the three stalls and tell me which one cheats.',
    ],
    reminder: ['The prize wheel stands at the north side of the square, and the three stalls are to the right of it. The game starts at the post beside them.'],
    thanks: ['So you counted instead of guessing! A few losses prove nothing, but one win in fifteen when half should win is no accident. I will have a word with them.'],
  },
);

/** what the rides report with `host.did`, and the Scream meter once it has a score: a quest's 'visit' step may name these */
export const visits: string[] = ['fair-coaster', 'fair-drop-tower', 'fair-big-wheel', 'mini-scream-meter', 'mini-rigged-stall'];

export const badges: Badge[] = [
  {
    id: 'fairground-tester',
    title: 'Fairground tester',
    text: 'Complete the three experiments on the lawn of the Fun fair.',
    stations: ['fair-drop-timer', 'fair-stopping-track', 'fair-high-striker'],
  },
  { id: 'fair-science-lunch', title: 'Science on the side', text: 'Find out for Uncle Osman what goes on in cola and burgers, at the five benches by the food stand.' },
  { id: 'fair-rigged', title: 'Not just bad luck', text: 'Test the three prize stalls for Uncle Osman and find the ones that cheat.' },
];

export const minigames: MiniGame[] = [
  {
    id: 'scream-meter',
    title: 'Scream meter',
    blurb: 'Ride the roller coaster and scream on the way down. The louder the scream, the higher the score.',
    rules: [
      'The car goes down three times. A countdown tells you when the next drop begins.',
      'Scream while the car goes down. The loudest half second of each drop counts, so a short scream is enough.',
      'The first drop is worth up to 400 points and the other two up to 300 each.',
      'A scream at the wrong time does not count, and takes 10 points away.',
      'Tell the people near you first, and stop if your throat hurts.',
    ],
    requires: 'fair-high-striker',
    open: true,
    mic: {
      promise: 'Your microphone is used only on this device, to measure how loud it is. Nothing is recorded, kept or sent.',
      byHand: 'No microphone? Press a button as the car tips over the edge, for up to half the points. The closer to the edge, the louder the scream.',
    },
    seconds: null,
    rounds: 3,
    round: 'Drop',
    length: 'one ride',
    ending: 'the ride is over',
    how: { touch: 'Wait for the countdown, and scream on the way down.', keys: 'Wait for the countdown, and scream on the way down. Without a microphone, press Space.' },
    noScore: 'Scream on a drop to score.',
    medals: { bronze: 250, silver: 500, gold: 750 },
    maxScore: 1000,
  },
  {
    id: 'rigged-stall',
    title: 'Which stall is rigged?',
    blurb: 'Three prize stalls promise the same chance, and one of them cheats. Find out which.',
    rules: [
      'All three wheels look the same and all three stalls say the same chance. One of them wins far less often.',
      'You have 30 tokens in each round. A spin costs one. Try every stall at least once.',
      'Name the rigged stall when you are sure enough. That is worth 200 points, and 4 more for every token you have left. A wrong name is worth nothing.',
      'Three rounds. The chance goes from 1 in 2 to 1 in 3 and 1 in 4, and in every round another stall may be the one that cheats.',
    ],
    requires: 'fair-wheel',
    open: true,
    seconds: null,
    rounds: 3,
    round: 'Round',
    length: 'Three rounds of 30 tokens',
    ending: 'the third stall is named',
    how: { touch: 'Tap a wheel to spin it, or use the buttons. Hold a button to spin again and again.', keys: 'Click a wheel, or press A, B or C to spin. Space names the cheat.' },
    noScore: 'Spin each wheel several times and compare how many of the spins won.',
    medals: { bronze: 400, silver: 600, gold: 740 },
    maxScore: 924,
  },
];
