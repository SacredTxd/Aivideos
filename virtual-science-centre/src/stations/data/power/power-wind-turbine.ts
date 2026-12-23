// The wind turbine, in the switchyard: how much power the wind brings, how much of it a turbine can catch, and
// why the wind speed matters most. Energy sources, power and efficiency are in the Physics syllabus (topic 6). The formula for the
// power in the wind and the Betz limit are enrichment. What each rotor catches is a model value within the range of real ones
// (src/stations/sims/power/power-wind-turbine.model.ts has the working).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-wind-turbine',
  hall: 'power',
  number: 8,
  title: 'How much of the wind can a turbine catch?',
  position: ringOf(ANCHORS['power-wind-turbine']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 6, note: 'Energy: wind as an energy source, power and efficiency, extended to the power in the wind and the Betz limit' }],
  enrichment: true,
  sim: 'power-wind-turbine',
  tryIt: 'Bring the head round until it faces the wind. Then turn the hand wheel to find the best angle for three, two and six blades, and read one turbine’s power in both winds.',
  explain: [
    'Moving air has kinetic energy, and a turbine transfers some of it to the generator. The power in the wind is ½ρAv³, where ρ is the density of air, A the area of the circle that the blades sweep and v the wind speed. With blades 2.0 m long A is 12.57 m². In a wind of 8.0 m/s that is ½ × 1.2 × 12.57 × 8.0³ = 3860 W.',
    'No turbine can catch all of it. If the blades took all the energy, the air behind them would stop and block the air that comes after it. The most that any turbine can catch is 59 %, which is called the Betz limit. Your best rotor caught 40 %, or 1544 W. Good real turbines catch about 35 to 45 %.',
    'Half the wind speed gave only an eighth of the power: 483 W in the wind at 4.0 m/s. Twice the speed brings twice the mass of air each second, and each kilogram has four times the kinetic energy. So engineers look for windy places and build tall towers. Many small turbines turn themselves into the wind with a tail fin, and large ones use motors.',
    'The average wind speed in Singapore is only about 2 to 3 m/s. At 2.5 m/s this turbine would catch about 47 W, enough for a few LED lamps. That is the main reason why Singapore relies on solar panels rather than wind turbines. (The blade angles and the share that each rotor catches are model values.)',
  ],
  diagram: 'power-wind-turbine.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'In a wind of 8.0 m/s, 3860 W passes through the circle that the blades sweep. The turbine catches 1540 W. What is its efficiency?',
      answer: 40,
      tolerance: 0.5,
      unit: '%',
      feedback: 'Efficiency = power caught ÷ power in the wind × 100 % = 1540 ÷ 3860 × 100 % = 39.9 %, about 40 %. The most that any turbine can reach is 59 %.',
    },
    {
      kind: 'mcq',
      prompt: 'The wind speed rises from 4 m/s to 8 m/s. How does the power in the wind that reaches the turbine change?',
      options: [
        'It is 8 times as great, because it depends on the cube of the wind speed',
        'It is twice as great, because the wind speed is twice as great',
        'It is 4 times as great, because it depends on the square of the wind speed',
        'It stays the same, because the area swept by the blades has not changed',
      ],
      answer: 0,
      feedback: 'Twice the speed brings twice the mass of air each second, and each kilogram of it has 2² = 4 times the kinetic energy. Together that is 2 × 4 = 8 times the power.',
    },
  ],
};
