// Shells and carbon dioxide, on the wet lab's veranda (hall 3, station 10 of the build brief). The wording
// follows the brief. The brief asks for a carbon dioxide slider with a pH meter: here the student works a hand
// pump that bubbles carbon dioxide from a cylinder through a tank of seawater with a shell in it.
//
// The pH values are a model, and the station says so. The seawater starts at about pH 8.1, as in the open sea.
// The real sea stays alkaline as it takes in carbon dioxide; the tank is pushed much further than the sea.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const SHELLS = {
  /** pH of the seawater in the tank at the start: about that of the open sea */
  seaPH: 8.1,
  /** strokes of the pump the gas cylinder holds */
  maxDoses: 40,
  /** the seawater at the start holds this many times the carbonate below which a shell dissolves (a model) */
  spare: 3.5,
  /** the fastest the shell dissolves, in % of its starting mass each second (speeded up) */
  dissolve: 2.5,
  /** the shell counts as dissolving once this % of it is left, and the experiment ends at `goal` % */
  noticed: 99.5,
  goal: 80,
  /** seconds for one stroke when a button works the pump */
  strokeSeconds: 0.7,
} as const;

/** The reaction of an acid with a carbonate, as the syllabus gives it, with hydrochloric acid as the example. */
export const EQUATION = {
  words: 'acid + carbonate → salt + water + carbon dioxide',
  symbols: 'CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)',
} as const;

export const station: Station = {
  id: 'ocean-shells',
  hall: 'ocean',
  number: 10,
  title: 'Why does more carbon dioxide make shells harder to build?',
  position: ringOf(ANCHORS['ocean-shells']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 5, note: 'Acid-base chemistry: pH, and the reaction of acids with carbonates' },
    { subject: 'Chemistry', code: 'K324', topic: 12, note: 'Maintaining air quality: carbon dioxide' },
  ],
  sim: 'ocean-shells',
  tryIt: 'Push the handle of the pump down to bubble carbon dioxide through the seawater, and watch the pH meter. Keep pumping until the shell starts to dissolve, then watch until only 80% of it is left.',
  explain: [
    'Carbon dioxide dissolves in seawater to form a weak acid, carbonic acid. This lowers the pH of the water: every stroke of the pump made the pH meter read lower.',
    `Acids react with carbonates: ${EQUATION.words}. For example, with the strong acid hydrochloric acid and calcium carbonate: ${EQUATION.symbols}. In the sea the acid is the weak acid, carbonic acid. (Enrichment: carbonic acid reacts with carbonate too, but it forms hydrogencarbonate and no gas is given off.)`,
    'Shells are made of calcium carbonate. As more carbon dioxide dissolves, the weak acid reacts with more of the carbonate in the water, so shells are harder to build. When the pH is low enough, a shell can dissolve, as the shell in the tank did. In the tank this starts while the water is still slightly alkaline, because by then the weak acid has reacted with most of the carbonate in the water.',
    'The pH values in this tank are a model. The open sea has a pH of about 8.1. As it takes in more carbon dioxide its pH falls a little, but it stays alkaline, above pH 7. The tank is pushed much further than the sea, and its shell dissolves far faster than a real shell would.',
  ],
  diagram: 'ocean-shells.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Which word equation shows what happens when an acid reacts with a carbonate?',
      options: ['acid + carbonate → salt + water + carbon dioxide', 'acid + carbonate → salt + hydrogen', 'acid + carbonate → salt + water', 'acid + carbonate → metal oxide + carbon dioxide'],
      answer: 0,
      feedback: `An acid reacts with a carbonate to form a salt, water and carbon dioxide. For example, ${EQUATION.symbols}. A shell is made of calcium carbonate, so an acid reacts with it.`,
    },
    {
      kind: 'mcq',
      prompt: 'More carbon dioxide dissolves in a tank of seawater. What happens to the pH of the water, and why?',
      options: [
        'It falls, because carbon dioxide forms a weak acid in water',
        'It rises, because carbon dioxide forms an alkali in water',
        'It stays the same, because carbon dioxide does not dissolve in water',
        'It falls, because carbon dioxide takes the salt out of the water',
      ],
      answer: 0,
      feedback: 'Carbon dioxide dissolves in water to form a weak acid, carbonic acid, so the pH falls. The open sea is at about pH 8.1 and stays alkaline, but the weak acid reacts with carbonate, which makes calcium carbonate shells harder to build.',
    },
  ],
};
