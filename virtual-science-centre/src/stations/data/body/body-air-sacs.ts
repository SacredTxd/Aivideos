// Gas exchange in one alveolus, in the upper lobe of the giant right lung (Body hall, station 10).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/**
 * How much there is of each gas, as the pressure it has by itself, in kPa. Usual values for a healthy adult at rest,
 * from physiology textbooks: air in the alveoli 13.3 (oxygen) and 5.3 (carbon dioxide), blood arriving in the lungs 5.3 and
 * 6.1, and the air breathed in, once it is warm and moist, 19.9: 21% of (101 - 6.3) kPa, where 6.3 kPa is the pressure of the
 * water vapour at body temperature. How fast everything happens is the model's own: see the model file.
 */
export const GAS = {
  breathedIn: { oxygen: 19.9, carbonDioxide: 0.04 },
  alveolus: { oxygen: 13.3, carbonDioxide: 5.3 },
  arriving: { oxygen: 5.3, carbonDioxide: 6.1 },
} as const;

/** One breath in the question: its volume in cm³ and the percentage of oxygen in it going in and coming out. */
export const BREATH = { volume: 500, inspired: 21, expired: 16 } as const;

export const station: Station = {
  id: 'body-air-sacs',
  hall: 'body',
  number: 10,
  title: 'How does oxygen get from the air into the blood?',
  position: ringOf(ANCHORS['body-air-sacs']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 6, note: 'Respiration in humans: gas exchange in the alveoli' }],
  sim: 'body-air-sacs',
  tryIt: 'Carry an oxygen molecule from the air in the alveolus into a red blood cell, and a carbon dioxide molecule the other way. Then turn the wheel to keep the blood flowing and work the red handle to breathe. Find out what happens to the exchange when one of the two stops.',
  explain: [
    'Oxygen diffuses from the air in the alveolus, where its concentration is higher, into the blood, where it is lower. Carbon dioxide diffuses from the blood into the alveolus. The molecules move about at random, but more of them cross down the concentration gradient than back.',
    'An alveolus is well suited for this. Its wall and the wall of the capillary are each only one cell thick, so the way is short. Oxygen dissolves in the thin film of moisture that lines it. Hundreds of millions of alveoli give a very large surface, and many capillaries supply them with blood.',
    'Flowing blood carries oxygen away and brings more carbon dioxide. Breathing brings fresh air and takes carbon dioxide out. Together they keep the concentration gradients steep. When either stops, the gradients disappear and the exchange stops too.',
    'Inspired air has about 21% oxygen and 0.04% carbon dioxide. Expired air has about 16% and 4%, and it is saturated with water vapour. The bars give each gas in kilopascals (kPa), the pressure it has by itself. This is beyond the syllabus. Read the bars as concentrations: the higher the bar, the higher the concentration. The levels at rest are usual ones for an adult. The model runs much faster than your body.',
  ],
  diagram: 'body-air-sacs.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'You hold your breath while your heart keeps beating. Why does less and less oxygen pass into your blood?',
      options: [
        'The walls of the alveoli become thicker, so diffusion takes longer',
        'The blood stops flowing through the capillaries of the lungs',
        'The oxygen level in the alveoli falls towards that of the blood, so the concentration gradient becomes smaller',
        'Oxygen starts to diffuse from a lower to a higher concentration',
      ],
      answer: 2,
      feedback: 'No fresh air comes in, while the blood goes on carrying oxygen away. The oxygen level in the alveoli falls until it is hardly higher than in the blood that arrives. With hardly any concentration gradient there is hardly any net diffusion.',
    },
    {
      kind: 'number',
      prompt: 'You breathe in 500 cm³ of air with 21% oxygen and breathe out the same volume with 16% oxygen. How much oxygen has your blood taken up from this breath?',
      answer: 25,
      tolerance: 0.5,
      unit: 'cm³',
      feedback: 'Oxygen breathed in: 21% of 500 cm³ = 105 cm³. Oxygen breathed out: 16% of 500 cm³ = 80 cm³. The blood took up 105 - 80 = 25 cm³. Most of the oxygen you breathe in comes out again.',
    },
  ],
};
