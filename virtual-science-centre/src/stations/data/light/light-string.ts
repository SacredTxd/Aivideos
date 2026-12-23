// The string bench, in the sound gallery: what sets the note of a stretched string, the one loop it moves in, and
// matching a tuning fork by ear. Pitch and frequency are in the Physics syllabus (topic 10); the formula for a string, standing waves
// and beats are enrichment. The strings, the discs and the fork are model values
// (src/stations/sims/light/light-string.model.ts has the working).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/light/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'light-string',
  hall: 'light',
  number: 9,
  title: 'What makes a string’s note higher?',
  position: ringOf(ANCHORS['light-string']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 10, note: 'Sound: vibrating sources, and pitch related to frequency, extended to stretched strings and beats' }],
  enrichment: true,
  sim: 'light-string',
  tryIt: 'Find three ways to change the note, one at a time: hang on another disc, lay on the other string, slide the bridge. Then make the string stand still with the strobe lamp, and match the fork.',
  explain: [
    'The pitch of a note depends on its frequency: how many times the string swings to and fro each second. A tighter string springs back faster, so the note is higher. A thicker string has more mass to move, so the note is lower. A shorter string gives a higher note.',
    'In the flashes of the strobe lamp the string moved in one loop. Its ends, at the bridges, are nodes: they do not move. Its middle is the antinode, where it swings the most. When the lamp flashed once for each swing, it caught the string at the same place every time, so the string seemed to stand still.',
    'For a string of length L, tension T and mass per metre μ, the frequency is f = (1 ÷ 2L) √(T ÷ μ). At 0.80 m the thin string gives 125 Hz with a tension of 20 N and 250 Hz with 80 N: four times the tension, twice the frequency. Half the length also gives twice the frequency. The thick string has twice the diameter and four times the mass per metre, so its frequency is half.',
    'Two notes that are nearly the same make beats: the sound swells and fades. The number of beats each second is the difference of the two frequencies, so when the beats stop, the notes match. Musicians tune by listening for this. (The picture shows the string swinging further than a real one would.)',
  ],
  diagram: 'light-string.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Two steel strings have the same length and the same tension. String X is thicker than string Y. How do their notes compare?',
      options: [
        'X gives the lower note, because each metre of it has more mass and it vibrates at a lower frequency',
        'X gives the higher note, because a thicker string is stronger',
        'Both give the same note, because the tension is the same',
        'X gives the lower note, because sound travels more slowly from a thick string',
      ],
      answer: 0,
      feedback: 'The same pull has more mass to move in the thicker string, so it swings to and fro fewer times each second. A lower frequency is a lower pitch. The sound then travels through the air at the same speed from both strings.',
    },
    {
      kind: 'number',
      prompt: 'A string 0.60 m long sounds a note of 300 Hz. The same string is shortened to 0.30 m and its tension is kept the same. What frequency does it sound now?',
      answer: 600,
      tolerance: 1,
      unit: 'Hz',
      feedback: 'The frequency is inversely proportional to the length. Half the length gives twice the frequency: 300 Hz × 0.60 ÷ 0.30 = 600 Hz.',
    },
  ],
};
