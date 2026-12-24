// Singing station: sound as a longitudinal wave from a vibrating string to a listener, pitch and loudness, and the
// distance of a rock face from its echo. The numbers are worked in camp-singing.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-singing',
  hall: 'camp',
  number: 1,
  title: 'How does a song get across the camp?',
  position: ringOf(ANCHORS['camp-singing']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: vibrating sources, longitudinal waves, compressions and rarefactions, pitch, loudness and echoes; the frequency of a string is beyond the syllabus' }],
  hours: 'night',
  sim: 'camp-singing',
  tryIt: 'Pluck the string softly and hard, and watch the air on the way to the owl. Shorten the string until the note is one octave higher. Then use an echo to find how far away the rock face is.',
  explain: [
    'A vibrating string pushes the air next to it to and fro. Where the air particles are pushed closer together there is a compression, with a higher pressure. Where they are spread further apart there is a rarefaction, with a lower pressure. Sound is a longitudinal wave: the particles vibrate parallel to the direction in which the wave travels. Like the ribbon, each particle stays near its own place. The wave carries energy to the listener, not air.',
    'Frequency is the number of complete vibrations in one second, and a higher frequency is heard as a higher pitch. With the same string at the same tension, half the length vibrates at twice the frequency: 220 Hz instead of 110 Hz. Musicians call this step an octave. Pulling the string further aside gives a larger amplitude, which is heard as a louder sound. The frequency stays the same.',
    'An echo is the reflection of sound from a large, hard surface. The clap took 0.50 s to go to the rock face and back, so it travelled 340 m/s × 0.50 s = 170 m. The rock face is half as far away: 85 m.',
    'The picture of the string and the air runs 200 times slower than the real sound, and their movements are drawn much larger than they are. Sound travels at about 330 m/s in air at 0 °C and a little faster in warmer air. This station uses 340 m/s.',
  ],
  diagram: 'camp-singing.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Someone at the tents hears a singer 30 m away. What travels all the way from the singer to the listener?',
      options: [
        'The air that the singer breathes out',
        'Energy, passed on by air particles that vibrate to and fro along the way',
        'Compressions, each made of the same particles all the way',
        'Air particles that move up and down as the wave carries them along',
      ],
      answer: 1,
      feedback: 'Each air particle vibrates to and fro about its own place, parallel to the direction of the wave, and passes energy on to the next. A compression moves along, but it is made of different particles from one moment to the next. No air has to travel from the singer to the listener.',
    },
    {
      kind: 'number',
      prompt: 'You clap in front of another cliff and hear the echo 0.80 s later. The speed of sound is 340 m/s. How far away is the cliff?',
      answer: 136,
      tolerance: 1,
      unit: 'm',
      feedback: 'The sound travels 340 m/s × 0.80 s = 272 m, to the cliff and back again. The cliff is half of that away: 272 m ÷ 2 = 136 m.',
    },
  ],
};
