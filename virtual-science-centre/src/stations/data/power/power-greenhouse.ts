// Greenhouse station: the greenhouse effect as an energy balance, and what more carbon dioxide does to it.
// Where the figures come from:
//   280 ppm before industry and 427 ppm now: NOAA Global Monitoring Laboratory, Mauna Loa annual mean for 2025
//   warming: WMO, State of the Global Climate 2025: 2025 about 1.4 °C above the average of 1850 to 1900
//   −18 °C without greenhouse gases: worked in the model, and the figure given by NASA and the IPCC
// The model and its simplifications are described in power-greenhouse.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-greenhouse',
  hall: 'power',
  number: 10,
  title: 'What does carbon dioxide do to the Earth’s temperature?',
  position: ringOf(ANCHORS['power-greenhouse']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: emission and absorption of infrared radiation, and what makes a temperature rise, fall or stay constant' },
    { subject: 'Chemistry', code: 'K324', topic: 12, note: 'Maintaining air quality: greenhouse gases, the greenhouse effect and global warming' },
  ],
  sim: 'power-greenhouse',
  tryIt: 'Hang carbon dioxide molecules in the air until the ground settles at about 15 °C. Then add one more and find out what stops the ground getting warmer and warmer.',
  explain: [
    'Sunlight passes through the greenhouse gases and warms the ground. The ground gives out infrared radiation. Greenhouse gases such as carbon dioxide, water vapour and methane take in much of this infrared and give infrared out again in every direction, so part of it comes back down. Without them the Earth’s average surface temperature would be about −18 °C. With them it is about 15 °C.',
    'Adding a greenhouse gas does not change the sunlight coming in. It cuts the infrared going out, so for a while less energy leaves the Earth than arrives, and the ground warms. A warmer surface gives out more infrared each second. The temperature stops rising when the energy leaving each second is again equal to the energy arriving: a new balance, at a higher temperature.',
    'Burning coal, oil and natural gas adds carbon dioxide to the air, and cutting down forests leaves fewer trees to take it in. Before the age of industry there were about 280 molecules of carbon dioxide in every million molecules of air. In 2025 there were about 427, half as many again. The Earth’s surface is now about 1.4 °C warmer than in the years 1850 to 1900. This is global warming.',
    'This model is simple: one layer of gas, no clouds, and each big molecule stands for a share of all the greenhouse gases together, so its numbers of molecules are not real amounts. The model settles in seconds, while the real Earth takes many years. The ozone layer is a different matter: it takes in ultraviolet radiation from the Sun, and the hole in it is not the cause of global warming.',
  ],
  diagram: 'power-greenhouse.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'More carbon dioxide is added to the air. Why does the Earth’s surface get warmer?',
      options: [
        'The gas takes in more of the infrared from the ground and sends part of it back down',
        'The gas lets more sunlight through to the ground',
        'The gas makes the hole in the ozone layer bigger',
        'The gas gives out heat when it mixes with the air',
      ],
      answer: 0,
      feedback: 'Sunlight coming in stays the same. The extra carbon dioxide takes in more of the infrared on its way out and sends part of it back to the ground, so less energy leaves than arrives until the surface has warmed. The ozone layer has to do with ultraviolet radiation, which is a different matter.',
    },
    {
      kind: 'number',
      prompt: 'Every second a square metre of a planet takes in 240 J from its star, and 230 J leaves it for space. How much energy does this square metre gain in one minute?',
      answer: 600,
      tolerance: 5,
      unit: 'J',
      feedback: 'It gains 240 J − 230 J = 10 J every second. In one minute that is 10 J × 60 = 600 J. As it gains energy it warms and gives out more infrared, until 240 J leaves every second and the gain is zero.',
    },
  ],
};
