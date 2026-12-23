// Electromagnet crane station: the field of a coil, what makes an electromagnet stronger, soft iron against
// steel, and the right-hand grip rule. The model's own figures (clips for each ampere-turn, what steel keeps)
// are in the model file with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-electromagnet',
  hall: 'power',
  number: 4,
  title: 'How can a magnet let go of its load?',
  position: ringOf(ANCHORS['power-electromagnet']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 17, note: 'Magnetism: induced magnetism, temporary magnets (iron) and permanent magnets (steel)' },
    { subject: 'Physics', code: 'K323', topic: 18, note: 'Electromagnetism: the magnetic field of a solenoid and the effect of the size and direction of the current' },
  ],
  sim: 'power-electromagnet',
  tryIt: 'Drag a core into the coil, close the switch, then pull the magnet down to the clips and lift. Change one thing at a time until it lifts 8 clips. Then open the switch, and try a steel core.',
  explain: [
    'A current in a coil of wire (a solenoid) sets up a magnetic field. The field outside the coil is like that of a bar magnet, with a north pole at one end and a south pole at the other. The field magnetises a core inside the coil, and the core makes the electromagnet much stronger.',
    'More turns, a larger current and a soft-iron core each make an electromagnet stronger. In this model, 10 turns at 0.5 A lift 1 clip, 40 turns at 0.5 A lift 4 and 40 turns at 1.0 A lift 8. The clips near the core become magnets too (induced magnetism), so they are attracted to the core and to each other.',
    'Soft iron is easy to magnetise and easy to demagnetise: it is a temporary magnet. When the current is switched off it loses its magnetism and the clips fall. Steel is harder to magnetise but keeps its magnetism, so some clips stay on. That is why a lifting magnet has a soft-iron core, and why permanent magnets are made of steel.',
    'The right-hand grip rule gives the poles. Curl the fingers of your right hand round the coil the way the conventional current flows, and your thumb points to the north pole. Reversing the battery reverses the current, so the poles change ends and the compass needle swings round. The numbers here are a model’s. A current heats the coil, so switch it off between lifts.',
  ],
  diagram: 'power-electromagnet.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'An electromagnet with a soft-iron core and 20 turns lifts 2 paper clips. The current is kept at 0.5 A. Which one change makes it lift more?',
      options: ['Wind on 20 more turns', 'Turn the battery round', 'Use a steel core of the same size', 'Take the core out of the coil'],
      answer: 0,
      feedback: 'With the same current, more turns give a stronger magnetic field, so the electromagnet lifts more clips. Turning the battery round only makes the poles change ends. Steel is harder to magnetise than soft iron, and with no core the electromagnet is much weaker.',
    },
    {
      kind: 'mcq',
      prompt: 'A scrapyard crane lifts old cars with an electromagnet. Why is its core made of soft iron and not steel?',
      options: [
        'Soft iron stays magnetised, so the car is held even if the current fails',
        'Soft iron loses its magnetism when the current is off, so the car is let go',
        'Soft iron makes the current in the coil larger, so heavier cars can be lifted',
        'Steel is not a magnetic material, so a steel core cannot be magnetised',
      ],
      answer: 1,
      feedback: 'The crane has to put the car down. Soft iron loses its magnetism when the current is switched off, so the car is released. Steel is a magnetic material, but it keeps some of its magnetism, so a steel core would go on pulling on the car. The core does not change the size of a steady current.',
    },
  ],
};
