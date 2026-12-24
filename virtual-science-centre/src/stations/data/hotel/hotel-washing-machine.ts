// The washing machine (the Infinity Hotel, station 5): a dose of detergent and a speed for the spin.
//
// Detergents and circular motion are beyond the syllabus and shown as enrichment. Latent heat, energy and force are in it.
// The physics of the spin is worked exactly in hotel-washing-machine.model.ts: ω = 2π × 1200 ÷ 60 = 125.7 rad/s and
// ω²r = 3948 m/s² for r = 0.25 m, with g = 10 N/kg. The rest are model values, and the text says so:
// - The dose: 50 ml for this load, 20 % of the grease removed by water alone and 95 % at best, suds above 65 ml.
//   That more detergent stops helping once micelles form (above the critical micelle concentration) is standard
//   chemistry of surfactants.
// - The water left in 5 kg of dry towels that held 10 kg: 3.5, 2.65 and 2.5 kg at 800, 1200 and 1400 rev/min are the
//   usual 70, 53 and 50 % of makers' tables for cotton. 5 kg at 400 rev/min, and the creases, are invented.
// - The spin: 400 W for 10 minutes.
// Latent heat of vaporisation of water: 2.26 MJ/kg (at 100 °C, a little more at the temperature of a dryer).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/hotel/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'hotel-washing-machine',
  hall: 'hotel',
  number: 5,
  title: 'How fast should the drum spin, and how much detergent is enough?',
  position: ringOf(ANCHORS['hotel-washing-machine']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: an object goes straight on unless a force acts on it. Motion in a circle is beyond the syllabus' },
    { subject: 'Physics', code: 'K323', topic: 9, note: 'Thermal properties of matter: latent heat of vaporisation when towels dry' },
  ],
  enrichment: true,
  sim: 'hotel-washing-machine',
  tryIt: 'A load of greasy towels is waiting. Tilt the bottle to pour detergent into the giant cup, then drag the cup to the drawer. Watch the towel in the round window. When the towels are clean, turn the wheel to spin them. Get the water below 3 kg with as few creases as possible.',
  explain: [
    'Grease does not mix with water. A detergent molecule has a head that is attracted to water and a tail that is attracted to grease. The tails go into the grease and the heads stay in the water. When enough molecules surround a drop of grease, it lifts off and is rinsed away. A ball of detergent molecules with their tails inside is called a micelle, and grease is carried away inside such balls. In our model, 25 ml removes 58 % of the grease and 50 ml removes 95 %. More than 50 ml cleans no better. Hardly any grease is left for the extra molecules to surround, so they form empty micelles and suds, and are wasted. At home, follow the label on the pack.',
    'Hard water contains calcium ions. They join with soap to make a grey solid called scum, so some of the soap is wasted and you need more of it. Most washing powders and liquids are soapless detergents, which do not make scum.',
    'A moving towel would go straight on if nothing pushed it. The wall of the drum pushes it towards the centre all the time, and this keeps it moving in a circle. At a hole there is no wall to push the water, so the water goes straight on, along the tangent. No force throws it outwards. At 1200 revolutions per minute, ω = 2π × 1200 ÷ 60 = 125.7 rad/s. The drum has a radius of 0.25 m, so the acceleration towards the centre is ω²r = 3948 m/s², about 395 times g. (The drum here turns 20 times slower than a real one, so that you can see it.)',
    'The masses of water and the creases are model values. Going from 1200 to 1400 took out only 0.15 kg more water, but it creased the towels more. Spinning also saves energy. To dry a towel, its water must turn to vapour, and that takes about 2.26 MJ for each kilogram. A spin at 1200 instead of 800 leaves 0.85 kg less water, which saves the dryer 0.85 × 2.26 = 1.9 MJ. The whole spin takes only about 0.24 MJ (400 W for 10 minutes).',
  ],
  diagram: 'hotel-washing-machine.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'You look at the open front of a drum that turns anticlockwise. A drop of water leaves through a hole at the very top. Which way does it move at that moment?',
      options: ['Straight up, away from the centre', 'To the left, along the tangent', 'To the right, along the tangent', 'Down, towards the centre'],
      answer: 1,
      feedback: 'At the top of an anticlockwise drum, everything on the wall is moving to the left. With no wall to push it towards the centre, the drop keeps that direction and goes straight on along the tangent.',
    },
    {
      kind: 'number',
      prompt: 'After a spin, 2.5 kg of water is left in the towels. How much energy is needed to turn all of it to vapour? Take 2.26 MJ for each kilogram.',
      answer: 5.65,
      tolerance: 0.05,
      unit: 'MJ',
      feedback: 'Energy = mass × latent heat of vaporisation = 2.5 × 2.26 = 5.65 MJ. A faster spin costs little and leaves less water, so the dryer has less to do.',
    },
  ],
};
