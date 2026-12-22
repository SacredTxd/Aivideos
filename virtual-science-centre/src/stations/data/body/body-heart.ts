// The hand pumps at the foot of the giant heart (Body hall, station 1).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/** The figures behind the model heart. */
export const HEARTPUMP = {
  /**
   * Blood pressure in each ventricle as it contracts, in millimetres of mercury: typical values for a healthy
   * adult at rest. The station shows them in kilopascals, rounded to a whole number: about 3 kPa and 16 kPa.
   */
  peakMmHg: { right: 25, left: 120 },
  /** one millimetre of mercury, in kilopascals */
  kPaPerMmHg: 0.1333,
  /** beads of blood drawn in each lot */
  beads: 4,
} as const;

export const station: Station = {
  id: 'body-heart',
  hall: 'body',
  number: 1,
  title: 'Why does the heart have two sides?',
  position: ringOf(ANCHORS['body-heart']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 5, note: 'Transport in humans: the heart and double circulation' }],
  sim: 'body-heart',
  tryIt: 'Press the two bulbs to pump the model heart. Take the marked red blood cell from the right atrium all the way round until it is back there, and count how many times it passes through the heart.',
  explain: [
    'The heart is two pumps side by side. The right side pumps deoxygenated blood to the lungs. The left side pumps oxygenated blood to the rest of the body. A wall called the septum separates the two sides.',
    'Deoxygenated blood from the body enters the right atrium through the venae cavae and passes to the right ventricle, which pumps it through the pulmonary artery to the lungs. Oxygenated blood returns through the pulmonary veins to the left atrium and passes to the left ventricle, which pumps it through the aorta to the rest of the body.',
    'This is a double circulation: blood passes through the heart twice in one complete circuit. Valves prevent the backflow of blood, so it flows in one direction only.',
    'The left ventricle has a thicker muscular wall than the right ventricle, because it pumps blood at a higher pressure, all round the body. The right ventricle pumps blood only as far as the lungs.',
  ],
  diagram: 'body-heart.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Blood is pumped out of the right ventricle. Which chamber of the heart does it enter next?',
      options: ['The left atrium', 'The right atrium', 'The left ventricle', 'None: it goes straight to the rest of the body'],
      answer: 0,
      feedback: 'The right ventricle pumps deoxygenated blood through the pulmonary artery to the lungs. Oxygenated blood then returns through the pulmonary veins to the left atrium.',
    },
    {
      kind: 'mcq',
      prompt: 'Why is the muscular wall of the left ventricle thicker than the wall of the right ventricle?',
      options: [
        'It pumps blood at a higher pressure, all round the body',
        'It holds much more blood than the right ventricle',
        'It pumps blood to the lungs, which need more blood than the body',
        'Oxygenated blood is harder to pump than deoxygenated blood',
      ],
      answer: 0,
      feedback: 'The left ventricle pumps blood through the aorta to the whole of the body, so it must pump at a higher pressure. Its thicker wall of muscle lets it do this. The right ventricle pumps blood only to the lungs.',
    },
  ],
};
