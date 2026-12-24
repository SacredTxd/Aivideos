// Sea breeze station: why the wind at a beach blows from the sea by day and from the land at night, found out in a glass
// tank with a small beach in it. The temperatures are model values, worked in beach-breeze.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/beach/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'beach-breeze',
  hall: 'beach',
  number: 1,
  title: 'Why does the wind at the beach turn round at night?',
  position: ringOf(ANCHORS['beach-breeze']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: convection currents and their effects, here the sea breeze and the land breeze' },
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Thermal properties of matter: specific heat capacity, E = mcΔθ' },
  ],
  sim: 'beach-breeze',
  tryIt: 'Swing the lamp round the hoop and watch the two thermometers. Hold the smoke stick in the tank by day and by night. Then hang the four arrows on the pictures.',
  explain: [
    'The same sunshine warms sand much more than the sea. Sand has a specific heat capacity of about 800 J/(kg °C), and water has 4200 J/(kg °C), which is more than five times as much. Sunlight also warms only a thin top layer of the sand. In the sea it goes deeper, and the waves mix the water. In this model the sand goes from 26 °C just before sunrise to 50 °C at 2 pm, and the sea only from 29 °C to 30 °C.',
    'By day the land is hotter than the sea and heats the air over it. This air expands, becomes less dense and rises. Cooler, denser air from over the sea flows in to take its place. That is the sea breeze. Higher up, air flows back out over the sea and sinks there. The whole loop is a convection current.',
    'At night the land cools faster than the sea, until the sea is the warmer of the two. Now air rises over the sea, and air from the land flows out to take its place: the land breeze. It is usually weaker, because the difference in temperature is smaller at night. A breeze is named after the place it comes from.',
    'The temperatures in the tank are model values for a clear, hot day. On a real beach, clouds, rain and the winds of the monsoon can hide both breezes. The flags, the kites and the smoke of the campfire on this beach follow the same model as the tank, so look at them again after 9 pm.',
  ],
  diagram: 'beach-breeze.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Before boats had engines, many fishermen sailed out before dawn and came home in the afternoon. How did the wind help them?',
      options: [
        'A land breeze carried them out before dawn, and a sea breeze carried them home in the afternoon',
        'A sea breeze carried them out before dawn, and a land breeze carried them home in the afternoon',
        'Air rises over the land before dawn and pulls the boats out to sea',
        'The wind at a beach blows out to sea all day, and is strongest before dawn',
      ],
      answer: 0,
      feedback: 'Before dawn the land is cooler than the sea, so air flows from the land out to sea: the land breeze. In the afternoon the land is hotter, and the sea breeze blows towards the shore. Air rises over the warmer side, and before dawn that is the sea.',
    },
    {
      kind: 'number',
      prompt: 'A tray holds 2.0 kg of dry sand. Sunshine gives it 16 kJ of thermal energy. By how many °C does its temperature rise? The specific heat capacity of sand is 800 J/(kg °C), and no energy is lost.',
      answer: 10,
      tolerance: 0.1,
      unit: '°C',
      feedback: 'E = mcΔθ, so Δθ = E ÷ (mc) = 16 000 J ÷ (2.0 kg × 800 J/(kg °C)) = 10 °C. The same energy would warm 2.0 kg of water by only 1.9 °C, because its specific heat capacity is 4200 J/(kg °C).',
    },
  ],
};
