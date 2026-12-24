// Paper chromatography, on an island bench of the laboratory (Chemistry works, station 12). The student draws the
// start line, spots green ink and three reference dyes, hangs the paper in the solvent, marks the solvent front and
// measures the distances with a ruler for the Rf values.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const PAPER = {
  /** the paper, the height of its start line and how far above that the solvent front waits, in cm */
  w: 8,
  h: 13.5,
  line: 2,
  stop: 10,
  /** Rf values of the three dyes in this solvent (model values), and what each sample holds */
  rf: { blue: 0.75, yellow: 0.4, red: 0.55 },
  holds: { G: ['blue', 'yellow'], B: ['blue'], Y: ['yellow'], R: ['red'] },
  /** a line drawn between these heights is good, in cm */
  low: 1.4,
  high: 3,
  /** the bottom edge below the surface of the solvent, in cm: as it is first hung, as deep as it goes, and when it is wet */
  hung: -0.5,
  deep: 2.5,
  touch: 0.1,
  /** seconds: the spots need to wash off, and the front stays visible once the paper is out */
  washes: 0.9,
  dries: 22,
  /** speed of the climb, in cm² per second (model value, speeded up) */
  climb: 4.4,
  /** how near the hand has to be, in cm: to the wet edge, to the start line with the ruler's zero, to a spot */
  near: 0.8,
  snap: 0.6,
  aim: 0.45,
} as const;

export const station: Station = {
  id: 'chem-paper-chromatography',
  hall: 'chem',
  number: 12,
  title: 'Which dyes are in the green ink?',
  position: ringOf(ANCHORS['chem-paper-chromatography']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: paper chromatography, comparison with known samples, Rf values, and why a locating agent is needed for colourless substances' }],
  sim: 'chem-paper-chromatography',
  tryIt: 'Draw a start line across the paper. Put a spot of green ink and of each reference dye on it, and hang the paper in the beaker so that only its edge is in the solvent. When the solvent has climbed, take the paper out, mark the solvent front at once and measure how far the dyes moved.',
  explain: [
    'The solvent climbs the paper and carries the dyes with it. A dye that dissolves well in the solvent and clings only weakly to the paper travels far. The green ink split into two spots. One is level with the blue reference dye and the other is level with the yellow one, so the ink is a mixture of these two dyes. Neither spot is level with the red dye, so there is no red dye in the ink. A pure substance gives only one spot.',
    'The start line is drawn in pencil because pencil does not dissolve in the solvent. A line in ink would run up the paper with the dyes. The solvent has to stand below the start line. If the line is under the surface, the spots dissolve into the solvent in the beaker instead of climbing the paper.',
    'Rf value = distance moved by the substance ÷ distance moved by the solvent front. Both distances are measured from the start line. The blue dye moved 7.5 cm and the solvent front moved 10.0 cm, so its Rf value is 7.5 ÷ 10.0 = 0.75. For the yellow dye it is 4.0 ÷ 10.0 = 0.40. The solvent front is marked at once, because it cannot be seen when the paper is dry.',
    'Colourless substances, such as amino acids, separate in the same way, but nobody can see their spots. A locating agent is sprayed on the paper. It reacts with the substances to give coloured spots. (The climb is speeded up here and stops at 10.0 cm. In a real beaker it can take half an hour or more. The Rf values of the dyes are model values. A real Rf value depends on the solvent and the paper.)',
  ],
  diagram: 'chem-paper-chromatography.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'On a chromatogram, a spot of dye is 7.8 cm above the start line. The solvent front is 12.0 cm above the start line. What is the Rf value of the dye?',
      answer: 0.65,
      tolerance: 0.005,
      unit: '',
      feedback: 'Rf = distance moved by the substance ÷ distance moved by the solvent front = 7.8 ÷ 12.0 = 0.65. An Rf value has no unit, because it is one distance divided by another. It is never more than 1.',
    },
    {
      kind: 'mcq',
      prompt: 'A student runs a mixture of colourless amino acids. The solvent front has climbed well, but the dry paper looks blank. What should the student do next?',
      options: [
        'Run a new paper with the start line drawn in ink',
        'Put the paper back until the solvent reaches the top edge',
        'Spray the paper with a locating agent, which gives coloured spots with the amino acids',
        'Conclude that the amino acids did not dissolve in the solvent',
      ],
      answer: 2,
      feedback: 'The amino acids may have separated, but they are colourless, so their spots cannot be seen. A locating agent reacts with them to give coloured spots. Their Rf values can then be measured in the usual way.',
    },
  ],
};
