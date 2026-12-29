// The beach's characters, quests and badges. This file is also loaded by the sign-in service, so it imports nothing but
// types: write station ids out as plain strings. (Mr Zain and Aisyah came over from the stargazers' camp with the
// campfire. Their ids and Aisyah's quest keep the names they had there, so that saved progress still fits.)
import type { Badge, Character, MiniGame, Quest } from '../data';

export const characters: Character[] = [
  {
    id: 'camp-leader',
    name: 'Mr Zain',
    role: 'Beach keeper',
    idle: [
      'Look at the flags and the kites. They tell you at once which way the wind blows, and on this beach it does not always blow the same way.',
      'We light the fire at dusk, and its station opens at 7 pm. The best seats for the sunset are on the benches behind it.',
      'You can paddle as far as the orange buoys. There the water is waist deep.',
    ],
  },
  {
    id: 'camp-singer',
    name: 'Aisyah',
    role: 'Choir singer',
    idle: ['We practise on this stage every evening. The eight chime bars go up from low do to high do.', 'Take the challenge at the post beside the stage if you want to sing along. It is best with the sound on.'],
  },
  {
    id: 'beach-teller',
    name: 'Mei Lin',
    role: 'Storyteller',
    idle: [
      'People have told stories round a fire for as long as there have been fires. Sit down at my table if you like.',
      'The wheel by the hut has the twelve animals, the wheel by the woodpile the twelve signs. Turn them to any year and any day.',
      'Do the cards tell the truth? Draw three and see. Then ask the table how the trick works.',
    ],
  },
];

/** being on the beach by day and by night, the storyteller's two wheels and her tarot table (and how its trick works), and the two games: a game is reported as `mini-` and its id */
export const visits: string[] = ['beach-day', 'beach-night', 'beach-animals', 'beach-signs', 'beach-tarot', 'beach-tarot-why', 'mini-campfire-choir', 'mini-shatter-glass'];

export const quests: Quest[] = [
  {
    id: 'beach-wind-turns',
    giver: 'camp-leader',
    title: 'The wind turns round',
    summary: 'Mr Zain says that his flags point one way by day and the other way at night. Find out why, and stay for the fire.',
    steps: [
      { text: 'Be at Sunset beach by day, before 7 pm', kind: 'visit', targets: ['beach-day'] },
      { text: 'Find out at the glass tank which way the wind blows', kind: 'station', targets: ['beach-breeze'] },
      { text: 'Be at the beach after 7 pm, when the fire is lit', kind: 'visit', targets: ['beach-night'] },
      { text: 'Find out at the campfire how its heat reaches you', kind: 'station', targets: ['beach-campfire'] },
      { text: 'Go back to Mr Zain at his hut', kind: 'talk', targets: ['camp-leader'] },
    ],
    offer: [
      'Hello, and welcome to Sunset beach. I am Mr Zain. I look after the sand, the boat and the fire.',
      'Every afternoon my flags point to the land. Late at night they point out to sea. Go to the glass tank by the boardwalk while it is still day, and find out what turns the wind round.',
      'Then come back after 7 pm, when I have lit the fire. You can set the clock at the top of your screen.',
    ],
    reminder: ['The glass tank stands near the end of the boardwalk, and it is open day and night. The fire is lit at dusk, and its station opens at 7 pm.'],
    thanks: ['So one and the same Sun warms the sand and the sea, and still the sand gets hotter by day and cooler at night. That is what turns my flags.', 'And beside the fire it is radiation that keeps us warm, while the hot air goes straight up. Now sit down and enjoy the evening. Thank you!'],
    badge: 'beach-weather-eye',
  },
  {
    id: 'camp-one-more-voice',
    giver: 'camp-singer',
    title: 'One more voice',
    summary: 'The choir is one voice short tonight. Aisyah wants to hear you on the chime bars.',
    requires: 'beach-wind-turns',
    steps: [
      { text: 'Play Campfire choir at the challenge post beside the stage', kind: 'visit', targets: ['mini-campfire-choir'] },
      { text: 'Tell Aisyah on the stage how it went', kind: 'talk', targets: ['camp-singer'] },
    ],
    offer: [
      'Hi, I am Aisyah. One of our singers is away tonight, so we are one voice short.',
      'Can you take their part on the chime bars? I sing, and you play the notes back to me.',
      'Go to the post beside the stage when you are ready. If you cannot hear the notes, watch the bars. They light up and show you every tune.',
    ],
    reminder: ['The challenge post is beside the stage, on the land side.'],
    thanks: ['That was lovely. The longer the bar, the lower the note: after a while your hand knows where to go.', 'You can join us any evening. Thank you!'],
  },
  {
    id: 'camp-glass-note',
    giver: 'camp-singer',
    title: 'The note that breaks a glass',
    summary: 'Aisyah has heard that a voice can break a glass. She wants to know whether it is true, and who can do it.',
    requires: 'camp-one-more-voice',
    steps: [
      { text: 'Find out at the bench beside the stage how a voice can break a glass', kind: 'station', targets: ['beach-glass'] },
      { text: 'Play Shatter the glass at the challenge post beside it', kind: 'visit', targets: ['mini-shatter-glass'] },
      { text: 'Tell Aisyah on the stage what counts more, a loud note or the right one', kind: 'talk', targets: ['camp-singer'] },
    ],
    offer: [
      'People say that a singer can break a glass with one note. I have sung for years and never broken any.',
      'There is a bench with a glass and a loudspeaker beside the stage. Can you find out how it is done?',
      'Then try it yourself at the post. If you would rather not sing, look for the note with the buttons.',
    ],
    reminder: ['The bench stands on the land side of the stage, and the post is next to it.'],
    thanks: ['So it is not the loudest note but the right one, the glass’s own, and I have to hold it.', 'I will keep away from the good glasses at dinner. Thank you!'],
    badge: 'beach-glass-note',
  },
  {
    id: 'beach-fireside-tales',
    giver: 'beach-teller',
    title: 'Stories by the fire',
    summary: 'Mei Lin tells the oldest stories there are: twelve animals, twelve signs and a deck of cards. She wants to know which of them you believe.',
    steps: [
      { text: 'Look at the wheel of the twelve animals and the wheel of the twelve signs', kind: 'visit', targets: ['beach-animals', 'beach-signs'] },
      { text: 'Draw three cards at the tarot table', kind: 'visit', targets: ['beach-tarot'] },
      { text: 'Find out at the table why the cards fit', kind: 'visit', targets: ['beach-tarot-why'] },
      { text: 'Tell Mei Lin what you think', kind: 'talk', targets: ['beach-teller'] },
    ],
    offer: [
      'Come closer, the fire is warm. I am Mei Lin, and I tell stories.',
      'Look at my two wheels first. One is for the year you were born in, the other for the day. Then sit down at my table and draw three cards.',
      'The cards will know you better than you think. Or will they?',
    ],
    reminder: ['The wheels stand either side of my tent. The table is under the striped roof. After you have read your cards, ask the table why they fit.'],
    thanks: [
      'So the cards said the same to everybody, and everybody found themselves in it. That works for horoscopes too.',
      'I still tell the stories. A story does not have to be true to be a good one. You only have to know which is which.',
    ],
    badge: 'beach-fireside',
  },
];

export const badges: Badge[] = [
  { id: 'beach-weather-eye', title: 'Weather eye', text: 'Find out for Mr Zain why the wind at the beach turns round, and how the heat of his fire reaches you.' },
  { id: 'beach-glass-note', title: 'The right note', text: 'Find out for Aisyah how a voice can break a glass, and try it yourself.' },
  { id: 'beach-fireside', title: 'Fireside sceptic', text: 'Hear the stories of the twelve animals, the twelve signs and the tarot cards by the campfire, and find out why they seem to fit.' },
];

export const minigames: MiniGame[] = [
  {
    id: 'campfire-choir',
    title: 'Campfire choir',
    blurb: 'Listen to the singer and play the notes back on eight chime bars, for 75 seconds.',
    rules: [
      'Best with sound on. First say whether the second note is higher or lower, then find single notes, then play back tunes of four and five notes.',
      'Strike a chime bar to answer. The longer the bar, the lower its note.',
      'After a miss the bars light up and show you the notes, so you can also learn every tune by eye. Then you have a second try for half the points.',
      '5, 10 and 20 points for the three kinds of round, and a few more for a quick answer.',
    ],
    requires: 'beach-campfire',
    seconds: 75,
    round: 'Round',
    length: '75 seconds',
    ending: 'time is up',
    how: { touch: 'Tap a chime bar to strike it, or use the buttons.', keys: 'Click a chime bar to strike it, or choose one with the left and right arrow keys and press Space. The up arrow plays the notes again.' },
    noScore: 'Play one round right to score.',
    medals: { bronze: 30, silver: 80, gold: 150 },
    maxScore: 420,
  },
  {
    id: 'shatter-glass',
    title: 'Shatter the glass',
    blurb: 'Listen to the note of a wine glass, sing it back and hold it until the glass breaks.',
    rules: [
      'You hear the note of the glass. Sing the same note and hold it. The strip shows how high your note is.',
      'The nearer you are to the note, the more the glass shakes. When the bar is full, it breaks.',
      'A steady note counts, not a loud one, so do not shout. If the note is too high for you, sing it an octave lower.',
      'Three glasses for 300, 300 and 400 points. After 8 seconds each is worth less and less, and after 45 seconds the next one comes.',
      'With the third glass stands one that must stay whole. If it breaks, you lose 100 points.',
    ],
    requires: 'beach-glass',
    open: true,
    mic: {
      promise: 'Your microphone is used only on this device, to measure how high and how loud your note is. Nothing is recorded, kept or sent.',
      byHand: 'No microphone? Look for the note with two buttons, for up to 600 points.',
    },
    seconds: null,
    rounds: 3,
    round: 'Glass',
    length: 'three glasses',
    ending: 'the last glass is done',
    how: { touch: 'Sing the note. Without a microphone, hold Lower or Higher until the glass shakes the most.', keys: 'Sing the note. Without a microphone, hold the left or right arrow key until the glass shakes the most.' },
    noScore: 'Make a glass shake to score.',
    medals: { bronze: 300, silver: 550, gold: 800 },
    maxScore: 1000,
  },
];
