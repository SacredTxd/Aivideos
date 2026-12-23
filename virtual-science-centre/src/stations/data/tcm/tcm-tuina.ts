// The tuina bench (the Chinese medicine hall, station 1): one push, three contact areas.
//
// The contact areas are round figures for a grown-up's hand, chosen so that the pressures can be worked in the head.
// What is not physics, and where it comes from:
// - Students of tuina train on a bag of rice for months before they work on people (tuina teaching manuals).
// - Experts rolled at 120 to 160 rolls a minute when 10 doctors with more than 15 years of practice were
//   measured with a sensor glove (Technology and Health Care, 2023, on Ding's rolling technique).
// - Massage and low back pain: Furlan et al., Cochrane Database of Systematic Reviews 2015, CD001929: 25 trials,
//   3096 people, relief in the short term, evidence judged to be of low to very low quality.
// - In Singapore a clinic's tuina must be given by registered TCM practitioners (TCM Practitioners Board).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/tcm/layout';
import type { Station } from '../../types';

/** The figures behind the practice bag. The simulation's model and the exhibit both read them from here. */
export const TUINA = {
  /** the push every hand is asked to hold, in newtons, and how far either side of it still counts */
  target: 40,
  band: 4,
  /** the scale's dial goes up to this many newtons */
  full: 80,
  /** area of each wooden hand that touches the bag, in square centimetres */
  area: { palm: 100, elbow: 10, thumb: 4 },
  /** seconds the push must be held on the mark */
  hold: 1.2,
  /** rolls that finish the last part, and the pace measured for experts, in rolls a minute */
  rolls: 10,
  expert: [120, 160],
  /** while rolling, a push this far either side of the mark still counts, in newtons */
  rollBand: 12,
} as const;

export const station: Station = {
  id: 'tcm-tuina',
  hall: 'tcm',
  number: 1,
  title: 'Why does a thumb press deeper than a palm?',
  position: ringOf(ANCHORS['tcm-tuina']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: p = F/A' }],
  sim: 'tcm-tuina',
  tryIt: 'Students of tuina, Chinese massage, train on a bag of rice. Drag the wooden palm onto the bag and push down until the dial reads 40 N. Then give the thumb the same 40 N and compare the dents. Last, try the rolling hand.',
  explain: [
    'Pressure is the force acting per unit area: p = F/A. The palm touched the bag over 100 cm², which is 0.010 m². Your push of 40 N gave a pressure of 40 N ÷ 0.010 m² = 4000 Pa. The thumb touched it over only 4 cm², which is 0.0004 m², so the same 40 N gave 40 N ÷ 0.0004 m² = 100 000 Pa.',
    'The force was the same, but the area was 25 times smaller, so the pressure was 25 times greater and the thumb sank much deeper. An elbow, with 10 cm² (0.0010 m²) touching, comes in between: 40 N ÷ 0.0010 m² = 40 000 Pa. This is why a practitioner can use a palm to spread a push gently over a wide area, and a thumb or an elbow to press hard on one small spot without pushing any harder.',
    'Skin shows pressure too. Under a pressing thumb it turns paler (easiest to see on lighter skin), because the pressure squeezes the blood out of the capillaries, the tiny blood vessels under the surface. When the thumb lifts, blood flows back in and the skin flushes pink.',
    'Tuina (推拿) is one of the traditional Chinese treatments. What has been tested? For massage of all kinds, a 2015 Cochrane review of 25 trials with 3096 people found that it eased low back pain for a short time, but judged the evidence to be of low or very low quality, so nobody can be sure yet. Tuina is not for broken bones, open wounds or infected skin. In Singapore, treating people is for trained practitioners, so do your pushing only on the bag.',
  ],
  diagram: 'tcm-tuina.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A thumb with a contact area of 4 cm² (0.0004 m²) presses the practice bag with a force of 60 N. What is the pressure on the bag, in pascals?',
      answer: 150_000,
      tolerance: 500,
      unit: 'Pa',
      feedback: 'p = F/A = 60 N ÷ 0.0004 m² = 150 000 Pa. The area has to be in square metres: 1 m² is 10 000 cm², so 4 cm² = 4 ÷ 10 000 = 0.0004 m².',
    },
    {
      kind: 'mcq',
      prompt: 'Two school bags have the same weight. One has wide straps and the other has narrow straps. Why do the wide straps hurt the shoulders less?',
      options: [
        'The wide straps make the bag lighter',
        'The same force is spread over a larger area, so the pressure is smaller',
        'The force on the shoulders is smaller, so the pressure is larger',
        'The larger area makes the pressure on the shoulders larger',
      ],
      answer: 1,
      feedback: 'The weight of the bag, and so the force on the shoulders, is the same. Pressure = force ÷ area, so a larger area gives a smaller pressure, just as the palm made a smaller pressure than the thumb with the same 40 N.',
    },
  ],
};
