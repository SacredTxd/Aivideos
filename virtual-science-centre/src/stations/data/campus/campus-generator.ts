// Hand generator, on the centre square. This station is not in the build brief's tables: the owner asked for a
// hand-turned generator like the ones in science museums. The science is the simple a.c. generator of
// Physics topic 19 and is waiting for the owner's check.
import { ringOf } from '../../../core/anchor';
import { CAMPUS_ANCHORS } from '../../../world/campus/layout';
import type { Station } from '../../types';

export const GENERATOR = {
  /** turns of wire in the coil */
  turns: 500,
  /** magnetic field between the poles, in tesla */
  field: 0.1,
  /** area of the coil, in square metres (8 cm x 8 cm) */
  area: 0.0064,
  /** peak e.m.f. at which the lamp shines fully, in volts */
  lampVolts: 3,
  /** how long the lamp must stay fully bright, in seconds */
  goalSeconds: 3,
  /** turning rates for the buttons, in turns each second */
  slow: 0.5,
  fast: 2,
  /** the fastest the handle can be turned by hand, in turns each second: its peak of 4.8 V stays on the meter */
  maxRate: 2.4,
  /** e.m.f. at the ends of the meter's scale and the top of the screen, in volts */
  fullScale: 5,
} as const;

export const station: Station = {
  id: 'campus-generator',
  hall: 'campus',
  number: 7,
  title: 'How does turning a handle light a lamp?',
  position: ringOf(CAMPUS_ANCHORS['campus-generator']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 19, note: 'Electromagnetic induction: the simple a.c. generator' }],
  sim: 'campus-generator',
  tryIt: 'Turn the handle round and round. Keep the lamp fully bright for 3 seconds, and watch the meter and the trace.',
  explain: [
    'The handle turns a coil of wire between the poles of a magnet. As the coil turns, its sides cut the magnetic field lines, and this induces an electromotive force (e.m.f.) in the coil. The induced e.m.f. drives a current through the lamp.',
    'The faster the coil turns, the greater the rate at which it cuts the field lines, so the induced e.m.f. is larger and the lamp is brighter.',
    'Every half turn, each side of the coil changes from moving up through the field to moving down, so the induced e.m.f. changes direction. The current in the lamp keeps changing direction: it is an alternating current (a.c.). Slip rings and brushes keep the turning coil connected to the lamp.',
    'The e.m.f. is greatest when the plane of the coil is parallel to the magnetic field, and zero when the plane of the coil is at right angles to the field. One complete turn of the coil gives one complete cycle of the e.m.f.',
  ],
  diagram: 'campus-generator.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'The handle is turned twice as fast. What happens to the e.m.f. from the generator?',
      options: ['Its peak value doubles and its frequency doubles', 'Its peak value doubles and its frequency stays the same', 'Its peak value stays the same and its frequency doubles', 'Nothing changes'],
      answer: 0,
      feedback: 'At twice the speed the coil cuts the field lines at twice the rate, so the peak e.m.f. doubles. Each turn takes half the time, so the e.m.f. changes direction twice as often: the frequency doubles too.',
    },
    {
      kind: 'number',
      prompt: 'The coil makes 3 complete turns each second. What is the frequency of the alternating e.m.f.?',
      answer: 3,
      tolerance: 0.05,
      unit: 'Hz',
      feedback: 'One complete turn of the coil gives one complete cycle of the e.m.f., so 3 turns each second give 3 cycles each second: 3 Hz.',
    },
  ],
};
