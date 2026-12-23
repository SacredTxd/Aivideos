// The fridge (the Infinity Hotel, station 4): it moves energy, and an open one warms the kitchen.
//
// The figures (hotel-fridge.model.ts, all model values): a motor of 100 W that takes 250 J from the inside each second
// and gives out 350 J, coils at −15 °C and 50 °C, and a closed kitchen of 150 m³ in which only the air warms up
// (180 kg, 1000 J to warm 1 kg by 1 °C, from 28 °C). The packet is the refrigerant that is pumped in one second.
// What the text states, and where it comes from:
// - A coefficient of performance of 2.5 is usual for a household fridge (about 2.4 to 2.7 for isobutane at these
//   temperatures). The number itself is beyond the syllabus and said to be so.
// - Singapore Food Agency: fridges at 4 °C or below, freezers at −18 °C or below (sfa.gov.sg, food safety tips).
// - Cold slows bacteria down but does not kill most of them (general food safety advice).
// In a real fridge the pump is inside a sealed case, the refrigerant cannot be seen, and the gas moves far faster than
// the liquid compared with the drawing.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/hotel/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'hotel-fridge',
  hall: 'hotel',
  number: 4,
  title: 'Does an open fridge cool the kitchen?',
  position: ringOf(ANCHORS['hotel-fridge']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 6, note: 'Energy: conservation of energy, and power' },
    { subject: 'Physics', code: 'K323', topic: 8, note: 'Thermal processes: energy moves from the coils to the air, and cold air sinks' },
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Thermal properties of matter: latent heat of vaporisation' },
  ],
  sim: 'hotel-fridge',
  tryIt: 'Turn the crank of the pump and follow the yellow packet once round the circuit. Where does it take in energy, and where does it give energy out? Then pull the door open and keep turning. Each turn now stands for 10 minutes. Watch the three thermometers.',
  explain: [
    'The pump drives a refrigerant round a closed circuit. In the cold coils it changes from liquid to gas. For this it needs latent heat of vaporisation, and it takes that energy from the inside of the fridge. The pump squeezes the gas and makes it hot. In the coils at the back, the gas condenses to a liquid and gives out energy to the kitchen. A very narrow tube then lets the liquid back in at low pressure, and it is cold again. A fridge does not make cold. It moves energy from the inside to the outside.',
    'Energy is conserved. In our model, 250 J comes from the inside every second and the motor does 100 J of work, so the coils at the back give out 250 + 100 = 350 J. With the door open, the 250 J comes out of the kitchen’s own air, and 350 J goes back into it. The kitchen gains 100 J every second, which is the 100 W of the motor. In one hour that is 360 000 J. It warms the 180 kg of air in our closed model kitchen by 2.0 °C. A real kitchen warms up more slowly, because the walls and the furniture take in energy too.',
    'The motor moves 2.5 J for every 1 J of work (250 ÷ 100 = 2.5). That is not an efficiency of 250 %, because the 250 J is moved from place to place, not made. Beyond the syllabus, this number is called the coefficient of performance. An air conditioner works in the same way, but its hot coils are outside the building. That is why it can cool a room.',
    'Cold air is denser than warm air, so it sinks. When you open a fridge door, cold air falls out at the bottom. A drawer that slides out keeps more of its cold air in, like water in a bowl. In many simple fridges the freezer is at the top, so the air that it cools sinks past the food below. Cold slows down the bacteria in food, but it does not kill most of them. The Singapore Food Agency advises 4 °C or below for a fridge and −18 °C or below for a freezer.',
  ],
  diagram: 'hotel-fridge.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'The motor of another fridge has a power of 80 W. Every second, 200 J is taken from the inside. How much energy does the back of the fridge give out to the kitchen each second?',
      answer: 280,
      tolerance: 0.5,
      unit: 'J',
      feedback: '80 W is 80 J every second. Energy is conserved, so the energy given out is the energy from the inside plus the work of the motor: 200 + 80 = 280 J each second.',
    },
    {
      kind: 'mcq',
      prompt: 'An air conditioner also has cold coils, a pump and hot coils. Why does it cool a room when an open fridge does not?',
      options: ['Its hot coils give out their energy outside the building', 'Its refrigerant destroys the energy in the air', 'Its motor uses no electrical energy', 'It makes cold, and a fridge does not'],
      answer: 0,
      feedback: 'Energy is never destroyed, and neither machine makes cold. Both move energy from the cold coils to the hot coils. The fridge has both sets of coils in the same room. The air conditioner has its hot coils outside.',
    },
  ],
};
