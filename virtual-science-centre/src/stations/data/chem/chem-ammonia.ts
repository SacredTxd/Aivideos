// Making ammonia: what iron, pressure and temperature do to how fast it is made and how much, at the control desk of the
// ammonia plant in the yard of the Chemistry works (station 18). O-Level: the Haber process, its conditions and the graphs.
// A-Level: K, Le Chatelier's principle, ΔG and the activation energy.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/chem/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'chem-ammonia',
  hall: 'chem',
  number: 18,
  title: 'How do you get the most ammonia out of a plant?',
  position: ringOf(ANCHORS['chem-ammonia']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 5, note: 'Ammonia: made from nitrogen and hydrogen by the Haber process, a reversible reaction, and the conditions for it' },
    { subject: 'Chemistry', code: 'K324', topic: 10, note: 'Rate of reactions: pressure, temperature and a catalyst, read from graphs' },
  ],
  sim: 'chem-ammonia',
  tryIt: 'Run the converter without iron, then with it. Then change only the pressure, and after that only the temperature. Compare the lines each time: which one climbs faster, and which one ends higher?',
  explain: [
    'Ammonia is made by the Haber process: N₂(g) + 3H₂(g) ⇌ 2NH₃(g). The nitrogen comes from the air and the hydrogen from cracking petroleum or from natural gas. The sign ⇌ means that the reaction is reversible: while ammonia is being made, some of it splits up again. When both go on equally fast, the amounts no longer change. That is why every line on the graph ends level.',
    'Pressure: at a higher pressure the molecules are closer together and collide more often, so the reaction is faster. There is more ammonia at the end too, because four molecules on the left become only two on the right. But high pressure needs thick steel and a lot of energy. School books give 250 atm.',
    'Temperature: when it is hotter, more molecules have the activation energy, so the line climbs faster. But the reaction that makes ammonia gives out heat, and heating favours the way back. The line ends lower. At 250 atm there is 32% ammonia at 450 °C and only 16% at 550 °C. So 450 °C is a compromise: fast enough, and still a fair yield.',
    'Catalyst: finely divided iron makes the reaction much faster by giving it a way with a lower activation energy. It does not change where the line ends. In the plant the gas does not stay long enough to reach that level. It is cooled, the ammonia turns into a liquid and is run off, and the nitrogen and hydrogen that are left go round again. In the end nearly all of it is used.',
  ],
  further: [
    'The equilibrium constant is Kp = p(NH₃)² ÷ (p(N₂) × p(H₂)³). At 450 °C and 50 atm the gas is 9.1% ammonia: p(NH₃) = 4.6 atm, p(N₂) = 11.4 atm and p(H₂) = 34.1 atm, so Kp = 4.7 × 10⁻⁵ atm⁻². At 350 °C it is 7.7 × 10⁻⁴ atm⁻², about 17 times larger. Kp changes with the temperature only. A catalyst or a higher pressure leaves it as it is, though at hundreds of atm the gases are no longer ideal and the simple sum gives a somewhat larger number.',
    'Le Chatelier’s principle says which way each change goes. Raise the pressure, and the position of equilibrium moves to the side with fewer molecules of gas. Raise the temperature, and it moves in the endothermic direction, back to nitrogen and hydrogen, because ΔH = −92 kJ mol⁻¹. Take the ammonia out, and more is made. A catalyst speeds up both directions equally, so nothing moves.',
    'Why not simply work at room temperature, where the yield would be almost 100%? ΔS is −199 J K⁻¹ mol⁻¹, because four moles of gas become two. ΔG = ΔH − TΔS is therefore negative only below 92 000 ÷ 199 = 462 K, or 189 °C. There the reaction is favourable but far too slow: the triple bond N≡N, 944 kJ mol⁻¹, has to be broken first. On iron the molecules are adsorbed and their bonds weakened, but even iron needs about 400 °C.',
  ],
  diagram: 'chem-ammonia.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A plant runs at 450 °C and 200 atm. The temperature is raised to 500 °C and nothing else changes. How does the graph of ammonia against time change?',
      options: ['It climbs faster and ends higher', 'It climbs faster and ends lower', 'It climbs more slowly and ends higher', 'It climbs faster and ends at the same level'],
      answer: 1,
      feedback: 'Hotter molecules react faster, so the line climbs faster. The reaction that makes ammonia is exothermic, so heating favours the way back, and the line ends lower. A catalyst would make it climb faster and end at the same level.',
    },
    {
      kind: 'number',
      prompt: 'In the plant 90 dm³ of hydrogen reacts completely with nitrogen. What volume of ammonia is formed, measured at the same temperature and pressure?',
      answer: 60,
      tolerance: 0.5,
      unit: 'dm³',
      feedback: 'Equal volumes of gases hold equal numbers of molecules, so the equation gives the volumes: 3 of hydrogen make 2 of ammonia. 90 × 2 ÷ 3 = 60 dm³. It needs 30 dm³ of nitrogen.',
    },
  ],
};
