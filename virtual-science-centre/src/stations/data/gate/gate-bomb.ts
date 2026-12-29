// The energy in a burger, measured with a bomb calorimeter, at the food stand (arrival plaza, station 5).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/gate/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'gate-bomb',
  hall: 'gate',
  number: 5,
  title: 'How do we know how many calories are in a burger?',
  position: ringOf(ANCHORS['gate-bomb']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 9, note: 'Chemical energetics: combustion is exothermic. The bomb calorimeter and enthalpy changes of combustion are A-Level' },
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Thermal properties of matter: energy, heat capacity and the rise in temperature' },
  ],
  sim: 'gate-bomb',
  tryIt: 'Burn a pellet of burger in the bomb calorimeter: pellet in, oxygen in, bomb into the water, spark. Read how much warmer the water gets. Then weigh a whole burger. What happens if you forget the oxygen?',
  explain: [
    'Food gives energy because its fats, carbohydrates and proteins can react with oxygen. Burning them in a bomb calorimeter shows how much. The “bomb” is a strong steel vessel. A dried and pressed sample lies in it in pure oxygen at about 30 times the pressure of the air, so that it burns completely. An electric spark lights it, and the heat goes into the water around the vessel.',
    'The whole apparatus takes 10.0 kJ to warm by 1 °C. This is its heat capacity C, and it is found beforehand by burning a substance whose energy is known exactly. The energy is E = C × ΔT. Here the water rose by 1.44 °C, so one gram of burger gave 10.0 × 1.44 = 14.4 kJ. A burger of 91 g gives 91 times as much: about 1310 kJ.',
    'On labels, energy is given in kJ and kcal. One kilocalorie is the energy that warms 1 kg of water by 1 °C, about 4.18 kJ. In everyday talk “a calorie” in food means a kilocalorie. So the burger gives 1310 ÷ 4.18 = 313 kcal in the calorimeter.',
    'Its label says about 280 kcal. The body is not a bomb calorimeter. Some of the food is not digested, and protein is not burnt to the end: its nitrogen leaves the body as urea, which still holds energy. So labels use smaller values, 4 kcal for a gram of protein or carbohydrate and 9 kcal for a gram of fat. How much energy a person needs in a day depends on age, size and how active they are.',
  ],
  further: [
    'How is the heat capacity of the calorimeter found? By burning benzoic acid, which gives 26.4 kJ for each gram. In this calorimeter one gram of it would warm the water by 26.4 ÷ 10.0 = 2.64 °C. Turned round, 26.4 kJ ÷ 2.64 °C gives the 10.0 kJ/°C.',
    'The bomb is closed, so its volume cannot change. What it measures is the change in internal energy, ΔU. The enthalpy change ΔH in the tables is the heat given out at constant pressure. The two differ by ΔH = ΔU + Δn RT, where Δn is the change in the number of moles of gas. For glucose, C₆H₁₂O₆(s) + 6O₂(g) → 6CO₂(g) + 6H₂O(l), Δn is zero and they are the same. For a fat they differ by less than 0.2%, so for food nobody needs to correct it.',
  ],
  diagram: 'gate-bomb.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In the same calorimeter (10.0 kJ for each °C), 0.50 g of potato crisps warms the water from 24.80 °C to 25.95 °C. How many kJ are there in one gram of the crisps?',
      answer: 23,
      tolerance: 0.3,
      unit: 'kJ',
      feedback: 'The rise is 25.95 − 24.80 = 1.15 °C, so the sample gave 10.0 × 1.15 = 11.5 kJ. That came from half a gram, so one gram has 11.5 ÷ 0.50 = 23 kJ. Crisps have more fat than a burger, and hardly any water.',
    },
    {
      kind: 'mcq',
      prompt: 'Why is the energy on a food label smaller than the energy measured in a bomb calorimeter?',
      options: [
        'The calorimeter adds the energy of the oxygen',
        'The body does not take up everything, and it does not burn protein completely',
        'Food burns at a lower temperature in the calorimeter',
        'Labels leave out the energy of fat',
      ],
      answer: 1,
      feedback: 'Part of the food leaves the body undigested, and the nitrogen of protein leaves as urea, which could still burn. The label shows what the body can use.',
    },
  ],
};
