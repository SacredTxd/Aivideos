// Transformer and power line station: how a transformer works, the turns ratio, and why power is transmitted
// at high voltage. The model's own numbers are in the model file with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-transformer',
  hall: 'power',
  number: 6,
  title: 'Why do power lines carry electricity at such a high voltage?',
  position: ringOf(ANCHORS['power-transformer']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 19, note: 'Electromagnetic induction: the transformer, the turns ratio and high-voltage transmission' }],
  sim: 'power-transformer',
  tryIt: 'Lift each loose coil on to the iron core and read the voltmeter, then try steady d.c. Then send the model station’s power to the town both ways: directly, and through the two transformers.',
  explain: [
    'A transformer has two coils on a soft-iron core. The alternating current in the primary coil sets up a changing magnetic field in the core. The changing field passes through the secondary coil and induces an e.m.f. in it. A steady d.c. gives a steady field, so no e.m.f. is induced and the voltmeter reads 0 V.',
    'The voltages are in the same ratio as the numbers of turns: Vp ÷ Vs = Np ÷ Ns. With 200 turns on the primary coil at 12 V, a secondary coil of 100 turns gives 6 V (a step-down transformer), 200 turns gives 12 V and 400 turns gives 24 V (a step-up transformer).',
    'An ideal transformer loses no power, so Vp × Ip = Vs × Is. When the voltage is stepped up ten times, the current becomes ten times smaller. The transformers in this model are treated as ideal.',
    'A cable has resistance, so some power is lost as heat in it: P = I²R. The model station sends 2000 W along a 10 Ω line. At 200 V the current is 10 A and 10² × 10 = 1000 W is lost. Stepped up to 2000 V the current is 1.0 A and only 1.0² × 10 = 10 W is lost. That is why electricity is transmitted at high voltage and stepped down again near homes.',
  ],
  diagram: 'power-transformer.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A power line has a resistance of 10 Ω. 2000 W is sent along it at 2000 V. How much power is lost as heat in the line?',
      answer: 10,
      tolerance: 0.5,
      unit: 'W',
      feedback: 'Current in the line = P ÷ V = 2000 W ÷ 2000 V = 1.0 A. Power lost as heat = I²R = 1.0² × 10 = 10 W. At 200 V the current would be 10 A and the loss 10² × 10 = 1000 W: ten times the current gives a hundred times the loss.',
    },
    {
      kind: 'mcq',
      prompt: 'The primary coil is connected to a steady 12 V d.c. supply instead of 12 V a.c. What does the voltmeter across the 400-turn secondary coil read?',
      options: ['0 V', '6 V', '12 V', '24 V'],
      answer: 0,
      feedback: 'A steady current in the primary coil gives a steady magnetic field in the core. An e.m.f. is induced in the secondary coil only while the magnetic field through it is changing, so the reading is 0 V. On a.c. the field keeps changing, and the reading is 12 V × 400 ÷ 200 = 24 V.',
    },
  ],
};
