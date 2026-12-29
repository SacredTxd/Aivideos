// Launch pad, station 8: into space, to find out whether gravity ends there.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/rocket/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'rocket-gravity',
  hall: 'rocket',
  number: 8,
  title: 'Is there gravity in space?',
  position: ringOf(ANCHORS['rocket-gravity']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: gravitational field, gravitational field strength and weight. How the field changes with distance, and orbits, are A-Level' }],
  sim: 'rocket-gravity',
  tryIt: 'Press the launch button and fly to space. Let go of the ball and see what it does. Then move away from the Earth and find where its gravitational field is a quarter as strong as on the ground, and one ninth.',
  explain: [
    'A gravitational field is a region in which a mass feels a gravitational force. The Earth’s field reaches far out into space. It pulls everything towards the Earth’s centre, and the arrows on you and on the field lines point that way.',
    'Gravitational field strength g is the gravitational force on each kilogram. At the ground it is 9.8 N/kg, which we round to 10. In the capsule 400 km up it is still 8.7 N/kg, so with your suit, 100 kg, you were pulled down with W = mg = 100 × 8.7 = 870 N. There is plenty of gravity up there.',
    'Why did you float? You, the ball and the capsule were all falling, and all with the same acceleration, 8.7 m/s². The floor fell as fast as you did, so nothing pressed against you. You did not come down because the capsule also flies sideways at 7.7 km/s. As it falls, the round Earth curves away below it just as fast. That is an orbit.',
    'Further out the field gets weaker. Twice as far from the Earth’s centre it is a quarter as strong, and three times as far one ninth. It never quite reaches zero. Your mass stayed 100 kg all the way, and only your weight changed.',
  ],
  further: [
    'Newton’s law of gravitation gives the force between two point masses, F = GMm/r², where r is the distance between their centres. A uniform sphere such as the Earth pulls as if all its mass were at its centre. Dividing by the mass m gives the field strength g = GM/r². For the Earth GM = 3.99 × 10¹⁴ N m² kg⁻¹, so at r = 6371 + 400 = 6771 km, g = 3.99 × 10¹⁴ ÷ (6.771 × 10⁶)² = 8.7 N/kg.',
    'In a circular orbit gravity is the only force, and it provides the centripetal force: GMm/r² = mv²/r. The mass of the satellite cancels, and v = √(GM/r). At 400 km this is 7.7 km/s, and one round takes T = 2πr/v = 92 minutes. The higher the orbit, the slower the satellite and the longer the round, with T² proportional to r³.',
    'A satellite whose round takes the same time as one turn of the Earth, 23 h 56 min, stays above one place on the equator. This needs r = 42 200 km. You can take one there yourself in the game beside the spacesuit, “Put it in orbit”.',
  ],
  diagram: 'rocket-gravity.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'An astronaut floats inside a space station 400 km above the ground. Which statement is right?',
      options: [
        'No gravitational force acts on the astronaut, because there is no air',
        'The Earth pulls on the astronaut almost as strongly as on the ground, and the astronaut and the station fall together',
        'The Earth’s pull and the Moon’s pull on the astronaut cancel out',
        'The astronaut’s mass is zero in space',
      ],
      answer: 1,
      feedback: 'At that height g is still 8.7 N/kg. The astronaut floats because the station falls with the same acceleration, so its floor does not push up. Air has nothing to do with it: gravity acts through empty space.',
    },
    {
      kind: 'number',
      prompt: 'A satellite of mass 200 kg goes round the Earth where the gravitational field strength is 6.0 N/kg. What is the gravitational force on it?',
      answer: 1200,
      tolerance: 5,
      unit: 'N',
      feedback: 'W = mg = 200 kg × 6.0 N/kg = 1200 N, towards the centre of the Earth.',
    },
  ],
};
