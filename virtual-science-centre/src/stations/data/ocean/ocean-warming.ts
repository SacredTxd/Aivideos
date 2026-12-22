// Ocean warming, on the wet lab's veranda (hall 3, station 8 of the build brief). The wording follows the
// brief. The brief asks for the same energy into 1 kg of rock and 1 kg of water: here a hand generator feeds
// two identical heaters, and the student turns its handle.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/ocean/layout';
import type { Station } from '../../types';

export const WARMING = {
  /** mass of each sample, in kg */
  mass: 1,
  /** specific heat capacity of water, in J/(kg °C) */
  cWater: 4200,
  /** specific heat capacity of the rock (granite), in J/(kg °C) */
  cRock: 800,
  /** temperature of both samples at the start, in °C */
  start: 28,
  /** energy one turn of the handle sends to each sample, in J. The exhibit is speeded up (see speedUp). */
  perTurn: 420,
  /** one turn here stands for this many turns of a real hand generator, which would give each heater about 21 J */
  speedUp: 20,
  /** energy to each sample at which the student stops to predict, in J */
  first: 4200,
  /** energy to each sample at the end, in J */
  goal: 8400,
  /** the prediction marker moves in steps of this many °C, up to this rise */
  markerStep: 0.25,
  markerMax: 14,
  /** a prediction this close to the rock's real rise, in °C, counts as right */
  close: 0.5,
  /** turns each second when a button turns the handle, and how many turns one press gives */
  autoRate: 2,
  autoTurns: 5,
} as const;

export const station: Station = {
  id: 'ocean-warming',
  hall: 'ocean',
  number: 8,
  title: 'Why does the sea take in so much heat without getting much hotter?',
  position: ringOf(ANCHORS['ocean-warming']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Thermal properties of matter: specific heat capacity, ΔE = mcΔθ' },
    { subject: 'Chemistry', code: 'K324', topic: 12, note: 'Maintaining air quality: greenhouse gases and global warming' },
  ],
  sim: 'ocean-warming',
  tryIt: 'Turn the handle of the generator. It sends the same energy to 1 kg of water and to 1 kg of rock. Stop at 4200 J, predict the rise in temperature of the rock with the red marker, then turn on to 8400 J to test your prediction.',
  explain: [
    'The two heaters transfer the same amount of energy to 1 kg of water and to 1 kg of rock, yet the temperature of the water rises much less than the temperature of the rock.',
    'The specific heat capacity c of a substance is the energy needed to raise the temperature of 1 kg of it by 1 °C. Energy transferred ΔE = mcΔθ, where m is the mass and Δθ is the change in temperature, so Δθ = ΔE ÷ (m × c).',
    'Water has a high specific heat capacity, about 4200 J/(kg °C). The rock here is granite, about 800 J/(kg °C). For 8400 J, the water rises by 8400 J ÷ (1 kg × 4200 J/(kg °C)) = 2.0 °C, and the rock by 8400 J ÷ (1 kg × 800 J/(kg °C)) = 10.5 °C.',
    'So the sea can take in a large amount of energy with only a small rise in temperature. Greenhouse gases such as carbon dioxide cause global warming, and the ocean has absorbed more than 90% of the extra heat.',
  ],
  diagram: 'ocean-warming.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A 2.0 kg block of rock has a specific heat capacity of 800 J/(kg °C). How much energy is needed to raise its temperature by 5.0 °C?',
      answer: 8000,
      tolerance: 1,
      unit: 'J',
      feedback: 'ΔE = mcΔθ = 2.0 kg × 800 J/(kg °C) × 5.0 °C = 8000 J. The same energy would raise the temperature of 2.0 kg of water by less than 1 °C, because water has a much higher specific heat capacity.',
    },
    {
      kind: 'mcq',
      prompt: 'The same amount of energy is transferred to 1 kg of water and to 1 kg of rock. Why does the temperature of the water rise less?',
      options: [
        'Water has a higher specific heat capacity, so 1 kg of water needs more energy for each 1 °C rise',
        'Water has a lower specific heat capacity, so it cannot take in as much energy',
        'The water has a greater mass than the rock',
        'Water is a liquid, so the energy passes straight through it',
      ],
      answer: 0,
      feedback: 'Δθ = ΔE ÷ (m × c). The energy and the mass are the same, so the substance with the higher specific heat capacity has the smaller rise in temperature. Water needs about 4200 J for each kilogram and each 1 °C; granite needs only about 800 J.',
    },
  ],
};
