// Thin-layer chromatography, on an island bench of the laboratory (Chemistry works, station 13). The student spots a
// mystery tablet and three reference medicines on a plate of silica gel, runs it in a closed jar, finds the
// colourless spots with a UV lamp and names what is in the tablet.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const TLC = {
  /** the plate, the height of its start line, the depth of the solvent and how far the front goes, in cm */
  w: 6,
  h: 7.6,
  line: 1,
  depth: 0.5,
  stop: 6,
  /** where each lane is, in cm from the middle of the plate */
  lanes: { T: -2.1, P: -0.7, A: 0.7, C: 2.1 },
  /** Rf values on silica gel in ethyl ethanoate (model values, close to published ones), and what each sample holds */
  rf: { paracetamol: 0.25, aspirin: 0.45, caffeine: 0.1 },
  holds: { T: ['paracetamol', 'caffeine'], P: ['paracetamol'], A: ['aspirin'], C: ['caffeine'] },
  /** speed of the climb in cm² per second, and what share of it is left with the lid off (model values) */
  climb: 1.75,
  open: 0.25,
  /** seconds for which the front can be seen once the plate is out */
  dries: 18,
  /** how near the pencil has to be to the front, and the patch the lamp lights (half its width and height), in cm */
  near: 0.5,
  pool: { x: 3.3, y: 2.1 },
} as const;

export const station: Station = {
  id: 'chem-tlc',
  hall: 'chem',
  number: 13,
  title: 'Which medicine is in the mystery tablet?',
  position: ringOf(ANCHORS['chem-tlc']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: chromatography, comparison with known samples and Rf values. The thin-layer plate and the UV lamp go beyond the syllabus' }],
  enrichment: true,
  sim: 'chem-tlc',
  tryIt: 'Goggles on. Spot the dissolved tablet and three known medicines on the plate. Stand the plate in the jar and put the lid back on. When the solvent has climbed, mark the solvent front, hold the UV lamp over the plate and circle every spot. Then name what is in the tablet.',
  explain: [
    'The plate has a thin layer of silica gel on it, which stays in place: the stationary phase. The solvent, ethyl ethanoate, climbs through this layer and carries the medicines with it: the mobile phase. A substance that clings strongly to the silica gel moves slowly and ends up low on the plate. Paper chromatography works in the same way, but a thin plate is faster and its spots are smaller and sharper.',
    'The tablet gave two spots, so it holds at least two substances. One spot is level with the paracetamol reference and the other with the caffeine reference. No spot is level with aspirin. References are run on the same plate, because an Rf value depends on the solvent. Two substances can have the same Rf value in one solvent, so a chemist checks a match in a second solvent too.',
    'These medicines are colourless. The silica gel is mixed with a powder that glows green under a UV lamp. Where a medicine absorbs the UV light, the plate cannot glow, and a dark spot shows. The spots are circled in pencil because they vanish when the lamp is taken away. UV light from this lamp harms eyes and skin, so nobody looks into it.',
    'The lid keeps the air in the jar full of solvent vapour. With the lid off, solvent evaporates from the plate as it climbs. The front then rises slowly and unevenly. (The climb is speeded up here. The Rf values are model values, close to published ones for silica gel and ethyl ethanoate: aspirin 0.45, paracetamol 0.25 and caffeine 0.10.) Never swallow a tablet to find out what it is.',
  ],
  diagram: 'chem-tlc.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In one solvent the Rf value of paracetamol is 0.25. On a plate run in this solvent, the solvent front moves 8.0 cm from the start line. How far from the start line is the spot of paracetamol, in cm?',
      answer: 2,
      tolerance: 0.05,
      unit: 'cm',
      feedback: 'Rf = distance moved by the substance ÷ distance moved by the solvent front. So the distance moved by the substance = 0.25 × 8.0 = 2.0 cm.',
    },
    {
      kind: 'mcq',
      prompt: 'Tablet Z gives one spot with an Rf value of 0.45. A book gives 0.45 for aspirin, but in a different solvent. Can a student conclude that the tablet contains aspirin?',
      options: [
        'Yes, because the two Rf values are the same',
        'No, because the Rf value depends on the solvent. Aspirin has to be run beside the tablet on the same plate',
        'Yes, because every substance has only one Rf value, whatever the solvent is',
        'No, because a medicine that gives one spot must be a mixture',
      ],
      answer: 1,
      feedback: 'An Rf value belongs to one substance in one solvent on one kind of plate. In a different solvent, aspirin moves a different distance. A reference spot on the same plate gives a fair comparison.',
    },
  ],
};
