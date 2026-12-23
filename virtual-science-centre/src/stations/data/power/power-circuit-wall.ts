// Circuit wall station: current, potential difference and resistance, and what series and parallel circuits do
// to them. The model's own choices (lamps as fixed resistors, an ideal battery and meters) are in the model
// file with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-circuit-wall',
  hall: 'power',
  number: 2,
  title: 'What changes when you add a second lamp?',
  position: ringOf(ANCHORS['power-circuit-wall']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 14, note: 'Current electricity: current, potential difference, resistance and I = V ÷ R; conventional current and electron flow' },
    { subject: 'Physics', code: 'K323', topic: 15, note: 'D.C. circuits: series and parallel circuits, combined resistance, where the ammeter and the voltmeter go' },
  ],
  sim: 'power-circuit-wall',
  tryIt: 'Hang one lamp in the loop, then two in series, then two in parallel. Read the ammeter in different places and clip the voltmeter across a lamp each time. Then predict what three lamps in series will do, and test it.',
  explain: [
    'The current I in a part, the potential difference V across it and its resistance R are linked by V = IR, so I = V ÷ R. One 3.0 Ω lamp across the 6.0 V battery carries 6.0 ÷ 3.0 = 2.0 A. Conventional current flows from the battery’s positive terminal round the circuit to its negative terminal. The electrons in the wires move the other way.',
    'In a series circuit there is only one path, so the current is the same at every point. The resistances add: R = R₁ + R₂ = 3.0 + 3.0 = 6.0 Ω, so the current is 6.0 ÷ 6.0 = 1.0 A. The potential differences across the lamps add up to the battery’s: 3.0 V + 3.0 V = 6.0 V. Each lamp has a smaller current and a smaller potential difference than the single lamp had, so it is dimmer.',
    'In a parallel circuit each branch is connected across the battery, so the potential difference across each lamp is 6.0 V and each carries 2.0 A: each is as bright as the single lamp. The current from the battery is the sum of the currents in the branches: 2.0 A + 2.0 A = 4.0 A. The combined (effective) resistance is less than that of either lamp: 1/R = 1/R₁ + 1/R₂ = 1/3.0 + 1/3.0, so R = 1.5 Ω.',
    'An ammeter measures current, so it is connected in series: the current must pass through it. A voltmeter measures potential difference, so it is connected in parallel, across the part. This board is a model: each lamp is treated as a fixed 3.0 Ω resistor, and the battery and the meters are treated as ideal. The resistance of a real filament lamp rises as it gets hotter.',
  ],
  diagram: 'power-circuit-wall.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'Three 4.0 Ω resistors are connected in series to a 6.0 V battery. What is the current in the circuit?',
      answer: 0.5,
      tolerance: 0.01,
      unit: 'A',
      feedback: 'In series the resistances add: R = 4.0 + 4.0 + 4.0 = 12 Ω. Current I = V ÷ R = 6.0 V ÷ 12 Ω = 0.50 A. The current is the same at every point in a series circuit.',
    },
    {
      kind: 'number',
      prompt: 'Two 6.0 Ω lamps are connected in parallel to a 6.0 V battery. What is the current from the battery?',
      answer: 2,
      tolerance: 0.05,
      unit: 'A',
      feedback: 'Each lamp is connected across the battery, so the potential difference across each is 6.0 V and each carries I = V ÷ R = 6.0 ÷ 6.0 = 1.0 A. The current from the battery is the sum of the currents in the branches: 1.0 A + 1.0 A = 2.0 A. (The combined resistance is 3.0 Ω, from 1/R = 1/6.0 + 1/6.0, and 6.0 V ÷ 3.0 Ω = 2.0 A.)',
    },
  ],
};
