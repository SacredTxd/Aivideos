// Campfire station: the three ways thermal energy is transferred, each found by hand at one fire. The temperatures,
// times and absorbed shares are model values, worked in beach-campfire.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/beach/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'beach-campfire',
  hall: 'beach',
  number: 2,
  title: 'How does the heat of a fire reach you?',
  position: ringOf(ANCHORS['beach-campfire']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: conduction, convection and radiation' }],
  hours: 'night',
  sim: 'beach-campfire',
  tryIt: 'Push the two rods into the embers, swing the spiral over the fire and hang the three cards beside it. Then hang each tag at the evidence it belongs to.',
  explain: [
    'Conduction passes thermal energy on through a material, while the material itself stays where it is. Particles at the hot end vibrate more and pass energy on to the particles next to them. A metal also has free electrons, which move through it and carry energy quickly from the hot end to the cold end. Wood has no free electrons, so the stick is a poor conductor and kept its beads.',
    'Convection is the transfer of thermal energy by the movement of a heated fluid, a liquid or a gas. Air over the fire is heated, expands and becomes less dense than the air around it, so it rises. Cooler, denser air flows in along the ground to take its place. This convection current turned the spiral over the fire, and left it still beside the fire. The water in the pot is heated through by the same kind of current.',
    'Radiation is the transfer of thermal energy by infrared waves. It needs no medium, and it goes out from the fire in all directions. Dull black surfaces are good absorbers and good emitters of infrared. Shiny silver surfaces are poor absorbers and poor emitters, and reflect most of it. So the black card got warmest and the foil stayed coolest.',
    'Beside the fire the hot air rises past you, and air is a poor conductor, so it is radiation that warms your face. In this model the embers are at 700 °C and the wax melts at 60 °C. The black, white and foil surfaces absorb 95 %, 60 % and 10 % of the infrared that reaches them. The slow burning of the stick is left out.',
  ],
  diagram: 'beach-campfire.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Two marshmallows are held at the same distance from the flames, one beside them and one above them. Why does the one above toast faster?',
      options: [
        'Infrared radiation only travels upwards',
        'Hot air rises to it, so it is heated by convection as well as by radiation',
        'Air is a good conductor of heat, but only upwards',
        'It is further from the cool ground, so it loses no heat',
      ],
      answer: 1,
      feedback: 'Infrared radiation goes out in all directions, so it heats both marshmallows. The air over the fire is heated, becomes less dense and rises, so the marshmallow above the flames also sits in a stream of hot air. Air is a poor conductor in every direction.',
    },
    {
      kind: 'number',
      prompt: 'The pot on the tripod holds 1.0 kg of water at 28 °C. How much thermal energy, in kJ, does the water need to reach 100 °C? The specific heat capacity of water is 4200 J/(kg °C).',
      answer: 302.4,
      tolerance: 2.5,
      unit: 'kJ',
      feedback: 'E = mcΔθ = 1.0 kg × 4200 J/(kg °C) × (100 − 28) °C = 302 400 J, which is 302.4 kJ. The fire has to give out much more than this, because it also heats the pot, the air and everyone on the benches.',
    },
  ],
};
