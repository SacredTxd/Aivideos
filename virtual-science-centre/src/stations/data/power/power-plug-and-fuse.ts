// Plug and fuse station: the three wires of a mains plug, the choice of fuse, earthing, and the cost of
// electrical energy. The model's own figures (the resistance of the fault path, how soon a fuse melts and the
// example price) are in the model file with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-plug-and-fuse',
  hall: 'power',
  number: 3,
  title: 'Why does a plug have three pins and a fuse?',
  position: ringOf(ANCHORS['power-plug-and-fuse']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 16, note: 'Practical electricity: P = VI and E = Pt, the kilowatt-hour, live, neutral and earth wires, fuses, switches, earthing and double insulation' },
  ],
  sim: 'power-plug-and-fuse',
  tryIt: 'Wire the plug: drag each wire’s end to its terminal. Choose the fuse for the 2000 W kettle and switch on. Then push the fault lever, once with the earth wire connected and once with it undone.',
  explain: [
    'A mains cable has three wires. The live wire (brown) is at a high voltage, 230 V, and the neutral wire (blue) is at about 0 V: the current to the appliance flows in these two. The earth wire (green and yellow) joins the metal case of the appliance to earth, and normally carries no current. In the plug, seen from the back with the cable at the bottom, the earth terminal is at the top, the neutral terminal at the bottom left and the live terminal at the bottom right, joined to the fuse.',
    'A fuse is a short thin wire that melts and breaks the circuit when the current through it is larger than its rating. From P = VI, the 2000 W kettle needs I = P ÷ V = 2000 W ÷ 230 V = 8.7 A. A fuse is chosen with a rating a little above the normal current, so of 3 A, 5 A, 10 A and 13 A the 10 A fuse is fitted. A 3 A or 5 A fuse would melt as soon as the kettle was switched on. A 13 A fuse would let the kettle work, but a fault would need a larger current to melt it.',
    'If a fault makes the live wire touch the metal case, the earth wire gives a path of low resistance from the case to earth. A large current flows through the live wire, the case and the earth wire, and it melts the fuse. That cuts the kettle off from the live wire, so the case is safe to touch. Without the earth wire the fuse does not melt and the case stays at 230 V: a person who touched it would get an electric shock. The fuse and the switch are fitted in the live wire, so that the appliance is cut off from the high voltage when the fuse melts or the switch is off. An appliance with double insulation has an insulating case as well as insulated wiring, so it needs no earth wire.',
    'Electrical energy is E = Pt. The kilowatt-hour (kWh) is the energy used by a 1 kW appliance in 1 hour. The kettle running for 15 minutes uses 2.0 kW × 0.25 h = 0.50 kWh; at an example price of 30 cents per kWh that costs 0.50 × 30 = 15 cents. This bench is a model: the fault path is given a resistance of 2.0 Ω, so the fault current is 230 V ÷ 2.0 Ω = 115 A, and a fuse melts 0.6 s after the current rises above its rating. Real figures depend on the wiring and the fuse.',
  ],
  diagram: 'power-plug-and-fuse.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A rice cooker is rated 460 W, 230 V. Fuses of 1 A, 3 A, 5 A and 13 A are available. What is the rating of the fuse that should be fitted in its plug?',
      answer: 3,
      tolerance: 0.01,
      unit: 'A',
      feedback: 'The normal current is I = P ÷ V = 460 W ÷ 230 V = 2.0 A. The fuse should have a rating a little above the normal current, so the 3 A fuse is fitted. A 1 A fuse would melt as soon as the cooker was switched on. A 5 A or 13 A fuse would let a much larger current flow before it melted.',
    },
    {
      kind: 'mcq',
      prompt: 'In which wire is the fuse fitted, and why?',
      options: [
        'The neutral wire, because the current there is smaller',
        'The live wire, so that when the fuse melts the appliance is cut off from the high voltage',
        'The earth wire, because the fault current flows through it',
        'Either the live or the neutral wire: it makes no difference',
      ],
      answer: 1,
      feedback: 'The fuse is fitted in the live wire. When it melts, the appliance is disconnected from the live wire, which is at high voltage, so no part of the appliance stays live. The current is the same in the live and neutral wires, so a fuse in the neutral wire would also stop the current, but the appliance would still be connected to the live wire and could give an electric shock. The switch is fitted in the live wire for the same reason.',
    },
  ],
};
