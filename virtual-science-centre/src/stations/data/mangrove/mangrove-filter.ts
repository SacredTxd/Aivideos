// The filter column in the water works (station 4 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

/**
 * The figures on the bench. The clearness readings are MODEL VALUES: the percentage of a lamp's light that
 * passes through a sample, right for which filter gives the clearer water and not for real numbers. The bench
 * says so. The salt in the salty water is about that of seawater.
 */
export const FILTER = {
  /** clearness of the muddy water as poured, and of the filtrate by the finest layer it has passed through */
  clearness: { muddy: 5, gravel: 20, coarse: 55, fine: 98 },
  /** the salty water is clear to begin with */
  saltyClearness: 98,
  /** a sample reads as clear from here up */
  clearAt: 95,
  /** dissolved salt in the salty water, in g/dm³ */
  salt: 35,
  /** seconds a jug of water takes to pass through the column */
  pourSeconds: 5,
} as const;

export const station: Station = {
  id: 'mangrove-filter',
  hall: 'mangrove',
  number: 4,
  title: 'How does muddy water become safe to drink?',
  position: ringOf(ANCHORS['mangrove-filter']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: filtration as a method of separation (the water works is the context)' }],
  sim: 'mangrove-filter',
  tryIt: 'Lower the layers into the column and pour in the muddy water until the filtrate reads clear. Add chlorine with the dropper. Then pour the salty water through the same filter and dip the probe in the filtrate.',
  explain: [
    'Filtration separates an insoluble solid from a liquid. The solid that stays behind in the filter is the residue, and the liquid that passes through is the filtrate. Here the mud is the residue and the clear water is the filtrate.',
    'The gaps between grains of fine sand are too small for the mud particles to pass through, but water passes. In this column the gravel holds up the coarse sand and the coarse sand holds up the fine sand. Lowered in another order, the sand washes away through the bigger gaps beneath it.',
    'Clear water is not yet safe to drink, because harmful microorganisms can pass through the filter. Chlorine is added to kill them. In a water works, large particles are first left to settle in a tank, the water is then filtered through beds of sand and gravel, and chlorine is added last.',
    'Filtration does not remove dissolved substances. Dissolved salt passes through with the water, so the filtrate is as salty as the water that was poured in. Getting pure water from seawater needs another method, such as distillation. The clearness readings here are model values, and a real water works has more steps than these three.',
  ],
  diagram: 'mangrove-filter.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Salty water is poured through the sand filter. The filtrate is still salty. Why?',
      options: [
        'The salt is dissolved in the water, and filtration separates only an insoluble solid from a liquid',
        'The sand adds salt to the water as it passes through',
        'The salt particles are bigger than the mud particles, so they push through the sand',
        'The filter works only on water that is cloudy',
      ],
      answer: 0,
      feedback: 'Filtration separates an insoluble solid from a liquid: the residue stays in the filter and the filtrate passes through. Dissolved salt is part of the solution and passes through the gaps between the sand grains with the water, so the probe reads the same 35 g/dm³ in the filtrate.',
    },
    {
      kind: 'mcq',
      prompt: 'The water from the filter beds of a water works is clear. Why is chlorine still added to it?',
      options: [
        'To kill harmful microorganisms',
        'To remove dissolved salts',
        'To make the remaining mud particles settle',
        'To make the water clearer',
      ],
      answer: 0,
      feedback: 'Filtration removes insoluble particles, but harmful microorganisms can pass through the filter, so clear water is not yet safe to drink. Chlorine is added to kill them. Chlorine does not remove dissolved salts, and the settling of large particles happens before filtration.',
    },
  ],
};
