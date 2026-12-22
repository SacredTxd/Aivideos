// The bell-jar breathing model in front of the giant lungs (Body hall, station 2).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/**
 * The figures of the model. They are model values, chosen so that the gauge is easy to read: in real lungs
 * the pressure changes by far less than this as you breathe (a fraction of one kilopascal).
 */
export const BELLJAR = {
  /** atmospheric pressure, in kPa, as in the Deep Sea Dock */
  atmospheric: 101,
  /** volume of the model lungs after breathing out, in dm³ */
  rest: 2.5,
  /** how much bigger the lungs are with the diaphragm pulled down flat, in dm³ */
  diaphragm: 0.3,
  /** how much bigger the lungs are with the ribs swung up and out, in dm³ */
  ribs: 0.2,
  /** how easily air moves through the windpipe: dm³ of air a second for each kPa of difference in pressure */
  conductance: 0.1,
  /** pressures closer than this, in kPa, count as equal */
  settled: 0.2,
  /** percentage of each gas in the air breathed in and in the air breathed out */
  inspired: { oxygen: 21, carbonDioxide: 0.04 },
  expired: { oxygen: 16, carbonDioxide: 4 },
} as const;

export const station: Station = {
  id: 'body-lungs',
  hall: 'body',
  number: 2,
  title: 'How does air get into your lungs?',
  position: ringOf(ANCHORS['body-lungs']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 6, note: 'Respiration in humans: the role of the diaphragm, ribs and intercostal muscles in breathing' }],
  sim: 'body-lungs',
  tryIt: 'Pull the rubber diaphragm down by its red handle, then push it back up. Then lift the blue handle to swing the ribs up and out. Watch the balloon lungs and the gauge: what happens to the volume and to the pressure each time air moves in?',
  explain: [
    'When you breathe in, your diaphragm muscles contract and the diaphragm flattens. Your external intercostal muscles contract and your internal intercostal muscles relax, so your ribs move upwards and outwards.',
    'Both movements increase the volume of the thoracic cavity. The lungs expand, so the air pressure in them falls below atmospheric pressure. Air is forced into the lungs from outside.',
    'Breathing out is the reverse. The diaphragm muscles relax and the diaphragm arches upwards. The external intercostal muscles relax and the internal intercostal muscles contract, so the ribs move downwards and inwards. The volume of the thoracic cavity decreases, the air pressure in the lungs rises above atmospheric pressure, and air is forced out.',
    'Inspired air is about 21% oxygen and 0.04% carbon dioxide. Expired air is about 16% oxygen and 4% carbon dioxide. The bell jar is a model: its balloons stand for the lungs and its rubber sheet for the diaphragm, and the figures on its gauge are model values. In real lungs the pressure changes far less.',
  ],
  diagram: 'body-lungs.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'When you breathe in, the volume of your thoracic cavity increases. Why does air then enter your lungs?',
      options: [
        'The air pressure in the lungs rises above atmospheric pressure, so air is drawn in',
        'The air pressure in the lungs falls below atmospheric pressure, so air is forced in',
        'The diaphragm relaxes and arches upwards, pushing air into the lungs',
        'The ribs move downwards and inwards and squeeze air into the lungs',
      ],
      answer: 1,
      feedback: 'A bigger volume means a lower pressure in the lungs. Atmospheric pressure outside is now higher than the pressure in the lungs, so air is forced in. The diaphragm flattens and the ribs move upwards and outwards to make the volume bigger.',
    },
    {
      kind: 'mcq',
      prompt: 'How is expired air different from inspired air?',
      options: [
        'It has no oxygen at all: it is carbon dioxide',
        'It has more oxygen and less carbon dioxide',
        'It is the same: the lungs only move the air in and out',
        'It has less oxygen (about 16% instead of 21%) and more carbon dioxide (about 4% instead of 0.04%)',
      ],
      answer: 3,
      feedback: 'In the lungs some oxygen passes from the air into the blood, and carbon dioxide passes from the blood into the air. Expired air still holds about 16% oxygen, but it has about 100 times as much carbon dioxide as inspired air: 4% against 0.04%.',
    },
  ],
};
