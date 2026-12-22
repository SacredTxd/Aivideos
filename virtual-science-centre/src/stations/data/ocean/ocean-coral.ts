// Coral reef, on the wet lab's veranda (hall 3, station 9 of the build brief). The wording follows the brief.
// The brief asks the student to raise the water temperature, watch the reef bleach, and lower it in time: here
// the student turns the valve wheels of a warm inlet and a cool inlet on a reef tank.
//
// The temperatures and times are a model, and the station says so. They are chosen to be plausible: on real
// reefs, bleaching tends to follow water about 1 °C above the usual summer maximum that lasts for weeks.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const REEF = {
  /** the tank's temperature at the start, in °C */
  start: 28,
  /** this model reef's usual summer maximum, in °C */
  usualMax: 29,
  /** the water is too warm for the coral when it is this many °C or more above the usual summer maximum */
  margin: 1,
  /** temperatures of the two supplies, in °C */
  warmSupply: 32,
  coolSupply: 26,
  /** with one inlet fully open, the tank goes about two-thirds of the way to the supply's temperature in this many weeks */
  mixWeeks: 2,
  /** heat stress, in °C-weeks above the usual summer maximum, at which the model coral starts to expel its algae */
  bleachAt: 4,
  /** fraction of its algae the coral expels for each further °C-week of heat stress */
  expel: 0.25,
  /** heat stress that fades each week once the water is no longer too warm, in °C-weeks */
  fade: 0.5,
  /** weeks for the algae to return fully to a coral that has lost them all */
  regrowWeeks: 8,
  /** weeks a coral with no algae at all can live on its food store */
  starveWeeks: 8,
  /** the coral counts as bleached with this fraction of its algae or less, and as recovered with this fraction or more */
  bleached: 0.2,
  recovered: 0.8,
  /** seconds of play for one week in the tank */
  weekSeconds: 1.5,
  /** seconds a button takes to open or close a valve fully, and turns of the wheel from closed to fully open */
  valveSeconds: 1,
  wheelTurns: 1,
} as const;

export const station: Station = {
  id: 'ocean-coral',
  hall: 'ocean',
  number: 9,
  title: 'Why do corals turn white when the sea warms?',
  position: ringOf(ANCHORS['ocean-coral']),
  syllabus: [
    { subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment' },
    { subject: 'Biology', code: 'K325', topic: 10, note: 'Nutrition in plants: photosynthesis' },
  ],
  sim: 'ocean-coral',
  tryIt: 'Turn the red wheel to let warm water into the reef tank, and keep the water too warm until the coral turns white. Then turn the blue wheel to cool the water in time for the coral to recover.',
  explain: [
    'A coral is an animal that relies on algae living in its tissues. The algae photosynthesise and pass food to the coral. They also give the coral its colour.',
    'When the water stays too warm, the coral expels its algae. It loses its colour and turns white: this is coral bleaching. A bleached coral is still alive, but it has lost most of its supply of food.',
    'If the water cools in time, the algae return and the coral recovers. If the water stays too warm for too long, the coral may starve.',
    'The temperatures and the numbers of weeks in this tank are a model. On real reefs, bleaching tends to follow water about 1 °C warmer than the usual summer maximum that lasts for weeks.',
  ],
  diagram: 'ocean-coral.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'What do the algae living in the tissues of a coral do for the coral?',
      options: ['They photosynthesise and pass food to the coral', 'They keep the water around the coral cool', 'They build the hard skeleton of the coral', 'They take in oxygen so that the coral does not need any'],
      answer: 0,
      feedback: 'The algae photosynthesise: they use light energy to make food, and pass some of it to the coral. That is why a coral that has expelled its algae may starve.',
    },
    {
      kind: 'mcq',
      prompt: 'A reef has bleached after weeks of unusually warm water. The water then cools to its usual temperature. What is most likely to happen?',
      options: [
        'The algae return and the corals recover, if they have not starved first',
        'The corals stay white for good, because a bleached coral is dead',
        'The corals recover at once, because they never needed the algae',
        'The corals start to photosynthesise for themselves',
      ],
      answer: 0,
      feedback: 'A bleached coral is still alive: it has expelled its algae and lost its colour and most of its food. If the water cools in time the algae return and the coral recovers. If it stays too warm for too long, the coral may starve.',
    },
  ],
};
