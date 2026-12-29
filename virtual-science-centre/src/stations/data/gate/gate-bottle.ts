// The pressure of CO₂ in a cola bottle, from moving particles to pV = nRT, at the food stand (arrival plaza, station 3).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/gate/layout';
import type { Station } from '../../types';

/** the space at the top of a 500 cm³ bottle */
export const SPACE = { volume: 25, celsius: 20, kPa: 370 } as const;

export const station: Station = {
  id: 'gate-bottle',
  hall: 'gate',
  number: 3,
  title: 'What makes the pressure inside a cola bottle?',
  position: ringOf(ANCHORS['gate-bottle']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 7, note: 'Kinetic particle model of matter: gas pressure from the motion of particles. The equation pV = nRT is A-Level' },
    { subject: 'Chemistry', code: 'K324', topic: 2, note: 'The particulate nature of matter: kinetic particle theory' },
  ],
  sim: 'gate-bottle',
  tryIt: 'The cylinder stands for the space over the cola in a bottle. Press the gas to half its volume, let in more CO₂, and warm it. Watch the molecules on the screen and the gauge. Which changes double the pressure?',
  explain: [
    'A sealed bottle of cola feels hard because CO₂ is packed into the small space at its top. At 20 °C the pressure there is about 370 kPa, more than three times that of the air outside. It comes from particles. The molecules move at some 400 m/s in all directions, and each time one hits a wall it pushes on it. Countless pushes in every moment add up to a steady pressure.',
    'The particle model explains what you saw. In half the volume the molecules hit the walls twice as often, so the pressure doubles. With twice as many molecules there are twice as many hits, so it doubles too. When the gas is warmer, the molecules move faster. They hit the walls more often and harder.',
    'For an ideal gas we imagine particles that take up no room themselves and do not attract each other. Then one equation holds: pV = nRT. Here p is in pascals, V in cubic metres, n in moles, T in kelvin, and R is 8.31 J/(mol K). Real CO₂ in a bottle comes within a few per cent of it. The temperature must be in kelvin, because only at 0 K would the pressure of an ideal gas be zero. From 20 °C to 40 °C is not twice as hot. It is only 293 K to 313 K.',
    'In a real bottle the cola joins in. Warm cola holds less CO₂, so more gas comes out of solution, and n rises as well as T. In a car at 50 °C the pressure in the bottle roughly doubles. That is why the bottles say: store in a cool place.',
  ],
  further: [
    'The temperature in kelvin measures the average kinetic energy of the molecules. For one mole of gas, ½M⟨c²⟩ = 3/2 RT. For CO₂, with M = 0.044 kg/mol, at 293 K this gives a typical speed of √(3 × 8.31 × 293 ÷ 0.044) = 407 m/s. From 20 °C to 40 °C the speed grows by only about 3%.',
    'Real gases differ from the ideal gas for two reasons. Their molecules attract each other, which lowers the pressure, and they take up some room, which raises it. In the cola bottle the attraction wins, and the real pressure is a little under 2% lower. The difference is largest at high pressure and low temperature, when the molecules are close together and slow. Then a gas can even turn into a liquid.',
  ],
  diagram: 'gate-bottle.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'The space at the top of a bottle is 25 cm³. The CO₂ in it has a pressure of 370 kPa at 20 °C (293 K). How many millimoles of CO₂ are there? Use pV = nRT with R = 8.31 J/(mol K). 1 cm³ = 0.000001 m³.',
      answer: 3.8,
      tolerance: 0.05,
      unit: 'mmol',
      feedback: 'n = pV ÷ RT = 370 000 × 0.000025 ÷ (8.31 × 293) = 9.25 ÷ 2435 = 0.0038 mol, which is 3.8 mmol. The cola below it holds about twenty times as much.',
    },
    {
      kind: 'mcq',
      prompt: 'A gas is sealed in a steel bottle at 20 °C and 300 kPa. It is heated to 40 °C. What is its pressure now?',
      options: ['600 kPa, because the temperature has doubled', 'About 320 kPa, because 293 K became 313 K', '300 kPa, because the volume did not change', 'About 150 kPa, because the particles spread out'],
      answer: 1,
      feedback: 'The volume and the amount of gas stay the same, so the pressure goes with the temperature in kelvin: 300 × 313 ÷ 293 = 320 kPa.',
    },
  ],
};
