// The alkali metals, beside Group 1 of the Periodic Table laid out as the floor of the Chemistry works' court
// (station 7). The student drops lithium, sodium and potassium into water with tongs, builds the electronic
// structure of each, and predicts how rubidium behaves.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

/**
 * The three metals tested, from the top of Group 1 downwards. `seen` is what the student observes; `seconds`
 * is how long the piece lasts in the exhibit: the times are for show, only their order is meant.
 */
export const METALS = [
  {
    symbol: 'Li',
    name: 'lithium',
    protons: 3,
    structure: [2, 1],
    seconds: 14,
    seen: 'floats and fizzes steadily until it has all reacted',
    equation: '2Li(s) + 2H₂O(l) → 2LiOH(aq) + H₂(g)',
  },
  {
    symbol: 'Na',
    name: 'sodium',
    protons: 11,
    structure: [2, 8, 1],
    seconds: 7,
    seen: 'melts into a silvery ball that darts about on the water, fizzing quickly',
    equation: '2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)',
  },
  {
    symbol: 'K',
    name: 'potassium',
    protons: 19,
    structure: [2, 8, 8, 1],
    seconds: 4,
    seen: 'reacts so fast that the hydrogen given off catches fire at once and burns with a lilac flame, and the metal darts about',
    equation: '2K(s) + 2H₂O(l) → 2KOH(aq) + H₂(g)',
  },
] as const;

/** The most electrons each shell holds, for the first 20 elements (the model used at this level). */
export const SHELL_MAX = [2, 8, 8, 2] as const;

/** The next alkali metal down the group: the student predicts it, and does not test it. */
export const RUBIDIUM = { symbol: 'Rb', name: 'rubidium', protons: 37 } as const;

export const PREDICTIONS = {
  options: ['1 valence electron. Reacts more violently than potassium.', '1 valence electron. Reacts more gently than lithium.', '5 valence electrons. Does not react with water.'],
  answer: 0,
} as const;

/** The indicator in the troughs, and its colours in water and in the alkaline solution. */
export const INDICATOR = { name: 'Universal Indicator', neutral: 'green', alkaline: 'violet' } as const;

export const WORD_EQUATION = 'alkali metal + water → metal hydroxide + hydrogen';

export const station: Station = {
  id: 'chem-periodic-floor',
  hall: 'chem',
  number: 7,
  title: 'Why do elements in the same group behave alike?',
  position: ringOf(ANCHORS['chem-periodic-floor']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 8, note: 'The Periodic Table: valence electrons and group properties; the Group 1 alkali metals and their trend in reactivity' }],
  sim: 'chem-periodic-floor',
  tryIt: 'Goggles on. Lift a piece of each metal out of its jar of oil with the tongs and drop it into its own trough of water. Watch how each reacts and what happens to the indicator. Then place electrons on the shell diagrams and predict how rubidium behaves.',
  explain: [
    'The Periodic Table arranges the elements in order of proton number. A vertical column is a group. Elements in the same group have the same number of valence (outer shell) electrons, so they have similar chemical properties.',
    'Lithium (2.1), sodium (2.8.1) and potassium (2.8.8.1) each have one valence electron: they are in Group 1, the alkali metals. They are soft metals with low densities and low melting points. Their melting points decrease down the group.',
    `Each reacts with cold water to give an alkaline solution of the metal hydroxide and hydrogen gas, for example ${METALS[1].equation}. The alkaline solution turns Universal Indicator from green to violet.`,
    'The alkali metals become more reactive down the group: lithium fizzes steadily, sodium melts into a silvery ball and darts about, and with potassium the hydrogen given off catches fire at once and burns with a lilac flame. Rubidium is below potassium, so it also has one valence electron and reacts even more violently.',
  ],
  diagram: 'chem-periodic-floor.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Sodium has the electronic structure 2.8.1 and potassium 2.8.8.1. Why do they have similar chemical properties?',
      options: ['Both have one valence electron', 'Both have the same number of electron shells', 'Both have the same number of protons', 'Both are in the same period'],
      answer: 0,
      feedback: 'Elements in the same group have the same number of valence (outer shell) electrons, so they have similar chemical properties. Sodium and potassium are both in Group 1: each has one valence electron. They have different numbers of shells and of protons, and are in different periods.',
    },
    {
      kind: 'mcq',
      prompt: 'Caesium is below rubidium in Group 1. What is most likely to happen when a small piece of caesium is added to cold water?',
      options: [
        'It reacts violently, giving an alkaline solution and hydrogen',
        'It does not react with cold water',
        'It reacts slowly, like lithium, giving an acidic solution',
        'It reacts to give a neutral solution and oxygen',
      ],
      answer: 0,
      feedback: 'Group 1 metals react with cold water to give an alkaline solution of the metal hydroxide and hydrogen, and they become more reactive down the group. Caesium is below rubidium, so it reacts even more violently.',
    },
  ],
};
