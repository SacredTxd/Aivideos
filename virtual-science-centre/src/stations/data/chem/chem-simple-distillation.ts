// Simple distillation, on an island bench of the laboratory (Chemistry works, station 9). The student sets up the
// flask, the thermometer, the condenser with its two hoses and the receiver, lights the burner, and finds where the
// thermometer's bulb must be to show the boiling point of what is collected.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const DISTIL = {
  /** the salt water in the flask: cm³ of water (taken as the same number of grams) and g of salt */
  water: 100,
  salt: 10,
  /** cm³ of distillate to collect, how much of it with the thermometer right, and where the heating always stops */
  goal: 50,
  steady: 20,
  stop: 70,
  /** °C at the start, °C gained each second and cm³ boiled off each second (model values, speeded up) */
  room: 25,
  warms: 14,
  boil: 4,
  /** boiling point rise of water, in °C for each mol of particles in 1 kg of water, and the molar mass of NaCl in g/mol */
  kb: 0.512,
  molar: 58.5,
  /** heights of the bulb, as a share of the height of the side arm: the stops the buttons use, the liquid's surface,
   *  and how near to 1 counts as beside the side arm */
  stops: [0.16, 0.62, 1, 1.17],
  surface: 0.33,
  near: 0.09,
  /** what it shows above the side arm, in °C; the share of the liquid's warming the air in the flask shows before it
   *  boils; and how fast the thread follows, per second (model values) */
  above: 84,
  air: 0.2,
  quick: 2.2,
} as const;

export const station: Station = {
  id: 'chem-simple-distillation',
  hall: 'chem',
  number: 9,
  title: 'How do you get pure water from salt water?',
  position: ringOf(ANCHORS['chem-simple-distillation']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 1, note: 'Experimental chemistry: simple distillation as a method of purification, and boiling point as evidence of purity' }],
  sim: 'chem-simple-distillation',
  tryIt: 'Goggles on. Drag the boiling chips, thermometer, condenser and conical flask to their places. Connect the two water hoses and light the burner. Then find the height of the bulb at which the thermometer shows a steady 100 °C, and collect 50 cm³ of water.',
  explain: [
    'When salt water boils, only the water turns into steam. The salt does not boil at this temperature, so it stays in the flask. The steam passes through the side arm into the condenser, cools and condenses. The liquid that drips into the conical flask is the distillate: pure water. This is simple distillation. It separates a solvent from a dissolved solid.',
    "The bulb of the thermometer is placed beside the side arm, so it measures the temperature of the steam that goes into the condenser. A steady 100 °C shows that pure water is distilling over. With its bulb in the liquid, the thermometer shows the temperature of the salt water instead. Dissolved salt raises the boiling point, so that reading is above 100 °C, and it climbs as the solution becomes more concentrated.",
    "Cold water goes into the condenser's jacket at the lower end and leaves at the upper end. The jacket then stays full, and the coldest part is where the last of the steam arrives. If the water went in at the top, it would run straight down and out, and the jacket would not fill.",
    'Boiling chips make the liquid boil smoothly, with many small bubbles instead of sudden large ones. The flask is never heated until it is dry, because it could crack. (Heating and boiling are speeded up here. The readings with the bulb in the liquid are worked out for 10 g of salt in 100 cm³ of water. The reading above the side arm is a model value.)',
  ],
  diagram: 'chem-simple-distillation.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'During the distillation of salt water, a student pushes the thermometer down until its bulb is in the boiling liquid. What does it show?',
      options: [
        'Exactly 100 °C, because it is water that is boiling',
        'Below 100 °C, because salt lowers the boiling point of water',
        'Above 100 °C, because it now measures the boiling salt water and not the steam entering the condenser',
        'Room temperature, because the condenser cools it',
      ],
      answer: 2,
      feedback: 'Dissolved salt raises the boiling point of water, so the solution boils above 100 °C. The bulb belongs beside the side arm, where it measures the temperature of the steam that goes on to be collected. That is a steady 100 °C, the boiling point of pure water.',
    },
    {
      kind: 'number',
      prompt: 'A flask holds 400 cm³ of salt solution with 12 g of salt dissolved in it. The student distils off 300 cm³ of pure water. What is the concentration of the salt solution left in the flask, in g/dm³?',
      answer: 120,
      tolerance: 0.5,
      unit: 'g/dm³',
      feedback: 'All 12 g of salt stays in the flask. The volume left is 400 − 300 = 100 cm³, which is 0.100 dm³. The concentration is 12 ÷ 0.100 = 120 g/dm³. At the start it was 12 ÷ 0.400 = 30 g/dm³.',
    },
  ],
};
