// Fading light, in the submarine's cabin at the bow window (hall 3, station 5 of the build brief). The wording
// follows the brief. The depths at which each colour fades are rounded figures for clear ocean water, chosen
// to agree with the brief: red goes within the first few metres, blue reaches deepest, little sunlight is left
// below about 200 m and almost none by 1000 m. Absorption colour by colour is enrichment.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const LIGHT = {
  /**
   * The colours of sunlight, in the order water absorbs them, with the depth of clear seawater that halves
   * each one, in metres. Every further "half depth" halves what is left again.
   */
  bands: [
    { id: 'red', name: 'Red', halfDepth: 1.5, css: '#e03a2c' },
    { id: 'orange', name: 'Orange', halfDepth: 3, css: '#f08a24' },
    { id: 'yellow', name: 'Yellow', halfDepth: 8, css: '#f2d43a' },
    { id: 'green', name: 'Green', halfDepth: 15, css: '#3fb65a' },
    { id: 'violet', name: 'Violet', halfDepth: 20, css: '#8a5bd0' },
    { id: 'blue', name: 'Blue', halfDepth: 30, css: '#2f7fe0' },
  ],
  /** a colour counts as gone when less than this fraction of it is left */
  gone: 0.01,
  /** the red tile's depth is accepted between these depths, in metres: red has just gone */
  redFrom: 9,
  redTo: 20,
  /** the last of the sunlight is accepted between these depths, in metres: blue has just gone */
  darkFrom: 195,
  darkTo: 260,
  /** how far the buttons move the submarine, in metres */
  step: 5,
  bigStep: 50,
} as const;

export const station: Station = {
  id: 'ocean-fading-light',
  hall: 'ocean',
  number: 5,
  title: 'Why does the sea turn blue, then dark, as you go deeper?',
  position: ringOf(ANCHORS['ocean-fading-light']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 11, note: 'Electromagnetic spectrum: visible light' },
    { subject: 'Physics', code: 'K323', topic: 12, note: 'Light' },
  ],
  enrichment: true,
  sim: 'ocean-fading-light',
  tryIt: 'Push the dive lever and watch the colour tiles outside the window. Log the depth where the red tile has just turned grey, light it with the lamp, then log the depth where almost no sunlight is left.',
  explain: [
    'Sunlight is a mixture of colours: red, orange, yellow, green, blue and violet. Together they make up visible light, one part of the electromagnetic spectrum.',
    'Water absorbs light. It absorbs red light within the first few metres, then the other colours. Blue light reaches deepest, so the sea looks bluer and bluer as you go down.',
    'A red object looks red because it reflects red light. About 10 m down almost no red light is left to reach it, so it has no red light to reflect and it looks grey. In the white light of the lamp it is red again.',
    'Little sunlight is left below about 200 m, and almost none by 1000 m. Deeper than that the sea is dark all the time.',
  ],
  diagram: 'ocean-fading-light.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Which colour of sunlight reaches deepest in the sea?',
      options: ['Red', 'Yellow', 'Green', 'Blue'],
      answer: 3,
      feedback: 'Water absorbs red light within the first few metres, then the other colours. Blue light is absorbed least, so it reaches deepest. That is why the sea looks blue before it turns dark.',
    },
    {
      kind: 'mcq',
      prompt: 'A diver takes a red toy down to 30 m. In the sunlight that reaches that depth, what does the toy look like, and why?',
      options: [
        'Grey or black, because almost no red light is left for it to reflect',
        'Bright red, because red light travels furthest in water',
        'White, because every colour is reflected at depth',
        'Red, because the toy makes its own red light',
      ],
      answer: 0,
      feedback: 'A red object reflects red light and absorbs the other colours. Water has absorbed the red light within the first few metres, so at 30 m there is no red light for the toy to reflect and it looks grey or black. Shine a white torch on it and it looks red again.',
    },
  ],
};
