// Limiting and excess reactants, equations and moles, with burgers, at the food stand (arrival plaza, station 4).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/gate/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'gate-burger',
  hall: 'gate',
  number: 4,
  title: 'What do a burger and a chemical equation have in common?',
  position: ringOf(ANCHORS['gate-burger']),
  syllabus: [{ subject: 'Chemistry', code: 'K324', topic: 4, note: 'Chemical calculations: equations, moles and masses, and the limiting reactant' }],
  sim: 'gate-burger',
  tryIt: 'Build burgers until you cannot make another one. Which ingredient stopped you? Then go to the gas ring and find how much oxygen half a mole of propane needs, with nothing left over.',
  explain: [
    'A recipe tells you in which ratio things go together: 2 halves of a bun + 1 patty + 2 slices of cheese → 1 burger. With 10 halves, 4 patties and 6 slices you could make 5, 4 or 3 burgers from each alone. The cheese runs out first, so it is the limiting ingredient, and it decides how many burgers there are. The rest is in excess. Notice that there were fewer patties than slices. The smallest number does not have to be the limit, because the ratio counts.',
    'A chemical equation is such a recipe, and it counts particles. For the propane under the grill: C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. One molecule of propane needs five of oxygen. Molecules are far too small to count one by one, so chemists count them in moles. One mole of propane needs five moles of oxygen and makes three moles of carbon dioxide and four of water.',
    'To solve such a problem, first turn masses into moles by dividing by the molar mass. Say 22 g of propane burns with 96 g of oxygen. That is 22 ÷ 44 = 0.50 mol and 96 ÷ 32 = 3.0 mol. The propane needs only 5 × 0.50 = 2.5 mol of oxygen, so propane is limiting and 0.5 mol of oxygen is in excess. Then use the ratio from the limiting reactant: 3 × 0.50 = 1.5 mol of carbon dioxide, which is 1.5 × 44 = 66 g.',
    'In a flame, the limiting reactant should always be the fuel. With too little oxygen a real flame burns yellow and makes soot and carbon monoxide, which is poisonous. That is why a grill belongs outdoors or in a kitchen with plenty of fresh air.',
  ],
  further: [
    'Gases can be counted by their volume. At the same temperature and pressure, equal volumes of gases hold equal numbers of molecules. So 10 cm³ of propane needs 50 cm³ of oxygen and makes 30 cm³ of carbon dioxide. Chemists also use this backwards, to find a formula. Any hydrocarbon burns as CₙHₘ + (n + m/4) O₂ → n CO₂ + m/2 H₂O. If 10 cm³ of it makes 30 cm³ of CO₂, then n = 3. If it uses 50 cm³ of oxygen, then 3 + m/4 = 5, so m = 8. It is C₃H₈.',
    'The limiting reactant gives the most that you can get. In a real experiment you get less, because some of the product is lost or a side reaction uses up reactants. The percentage yield is the mass you got ÷ the mass you worked out × 100%. With 66 g expected and 60 g collected it is 91%.',
  ],
  diagram: 'gate-burger.svg',
  checks: [
    {
      kind: 'number',
      prompt: '44 g of propane burns in 128 g of oxygen: C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. Find the limiting reactant. How many grams of carbon dioxide are formed, if the burning is complete as far as the oxygen goes? (Mr: C₃H₈ 44, O₂ 32, CO₂ 44)',
      answer: 105.6,
      tolerance: 1,
      unit: 'g',
      feedback: 'There are 44 ÷ 44 = 1.0 mol of propane and 128 ÷ 32 = 4.0 mol of oxygen. The propane would need 5.0 mol, so oxygen is limiting. It makes 4.0 × 3 ÷ 5 = 2.4 mol of carbon dioxide, which is 2.4 × 44 = 105.6 g.',
    },
    {
      kind: 'mcq',
      prompt: 'One burger takes 2 halves of a bun, 1 patty and 2 slices of cheese. You have 12 halves, 5 patties and 14 slices. What is left over when you have made as many burgers as you can?',
      options: ['Nothing', '2 halves of buns and 4 slices of cheese', '7 halves of buns and 9 slices of cheese', '1 patty and 2 slices of cheese'],
      answer: 1,
      feedback: 'The buns are enough for 6 burgers, the patties for 5 and the cheese for 7. So the patties are limiting. Five burgers use 10 halves and 10 slices, and 2 halves and 4 slices are left.',
    },
  ],
};
