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

/** what the rides report with `host.did`, and the Scream meter once it has a score: a quest's 'visit' step may name these */
export const visits: string[] = ['fair-coaster', 'fair-drop-tower', 'mini-scream-meter'];

export const badges: Badge[] = [
  {
    id: 'fairground-tester',
    title: 'Fairground tester',
    text: 'Complete all three experiments at the Fun fair.',
    stations: ['fair-drop-timer', 'fair-stopping-track', 'fair-high-striker'],
  },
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
];
