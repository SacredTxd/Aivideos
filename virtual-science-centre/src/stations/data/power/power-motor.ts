// Open motor station: the force on a current-carrying conductor in a magnetic field, the turning effect on a
// coil, and the split-ring commutator. The model's own numbers are in the model file with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-motor',
  hall: 'power',
  number: 5,
  title: 'What makes a motor turn?',
  position: ringOf(ANCHORS['power-motor']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 18, note: 'Electromagnetism: force on a current-carrying conductor, the d.c. motor and the split-ring commutator' }],
  sim: 'power-motor',
  tryIt: 'Clip the leads on and make the coil spin. Make it spin the other way by two different methods, then add the second cell and say what it does.',
  explain: [
    'A current-carrying conductor in a magnetic field experiences a force. The force is at right angles to both the current and the field. Fleming’s left-hand rule gives its direction: with the First finger along the Field (north to south) and the seCond finger along the Current, the thuMb points along the force (the Motion).',
    'The current flows in opposite directions along the two sides of the coil, so the forces on the two sides act in opposite directions: one side is pushed up and the other is pushed down. Together the two forces have a turning effect on the coil.',
    'Every half turn the two sides of the coil change places. The split-ring commutator reverses the current in the coil every half turn, as the coil passes the upright position, so the side on the left always carries current the same way. The turning effect stays in the same direction and the coil keeps turning.',
    'Reversing the current (swapping the leads) or reversing the field (turning the magnet round) reverses the forces, so the coil turns the other way. The turning effect is greater with a larger current, with more turns on the coil or with a stronger magnet. In this model the current stays the same while the coil spins, so a second cell doubles the current and the coil turns twice as fast.',
  ],
  diagram: 'power-motor.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A motor’s coil is turning clockwise. Which one of these changes makes it turn anticlockwise?',
      options: ['Swapping the battery leads only', 'Swapping the battery leads and turning the magnet round as well', 'Adding a second cell in series', 'Winding more turns on the coil'],
      answer: 0,
      feedback: 'Reversing the current reverses the force on each side of the coil, so the coil turns the other way. Reversing the field alone does the same. Reversing both together leaves every force as it was. More cells or more turns make the turning effect greater but do not change its direction.',
    },
    {
      kind: 'number',
      prompt: 'The coil and its leads have a resistance of 1.5 Ω. Two cells, each of e.m.f. 1.5 V, are connected in series to it. What is the current in the coil at the moment it is switched on, before the coil starts to turn?',
      answer: 2,
      tolerance: 0.05,
      unit: 'A',
      feedback: 'Cells in series add their e.m.f.s: 1.5 V + 1.5 V = 3.0 V. Current = V ÷ R = 3.0 V ÷ 1.5 Ω = 2.0 A. That is twice the 1.0 A from one cell, so the force on each side of the coil, and the turning effect, are twice as large.',
    },
  ],
};
