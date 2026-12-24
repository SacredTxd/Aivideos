// Dark matter station: the speeds of stars in a galaxy and the mass that holds them. Beyond the school syllabus. The
// galaxy is a model: its numbers are worked in camp-dark-matter.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-dark-matter',
  hall: 'camp',
  number: 6,
  title: 'What holds a galaxy together?',
  position: ringOf(ANCHORS['camp-dark-matter']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'beyond the syllabus: gravity as the force that keeps stars in their orbits, and the mass it needs' }],
  enrichment: true,
  hours: 'night',
  sim: 'camp-dark-matter',
  tryIt: 'Measure how fast the stars go round, from the middle of a galaxy to its rim. Then find out how much matter it takes to hold the outermost ones.',
  explain: [
    'Gravity holds a star in its orbit round the middle of its galaxy. The faster the star goes, the more mass has to pull on it. Most of the light of a galaxy comes from its middle, so astronomers expected the outer stars to go more slowly, just as the outer planets go more slowly round the Sun.',
    'In 1970 Vera Rubin and Kent Ford measured the Andromeda galaxy and found that the outer parts go round almost as fast as the inner ones. Later they found the same in many other galaxies. At such speeds the matter we can see could not hold the outer stars.',
    'In this model galaxy the rim turns at 225 km/s, but the visible matter alone could hold only 92 km/s there. At the same distance the mass needed grows with the square of the speed: (225 ÷ 92)² is about 6. So the galaxy needs about six times the mass we can see: one part of visible matter and five parts of dark matter. The model was built to give the ratio that holds for the universe as a whole. Real galaxies differ from one another.',
    'Dark matter does not give out light and does not block it. It shows itself only by its gravity, and nobody has yet caught a particle of it. Of everything in the universe about 5 % is ordinary matter, 27 % is dark matter and 68 % is dark energy, which makes space expand faster and faster. What the last two are is not known. A few scientists think that our law of gravity has to be changed instead, but dark matter explains more of the measurements.',
  ],
  diagram: 'camp-dark-matter.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'The rim of another galaxy turns 3 times as fast as the visible matter could hold. The mass needed grows with the square of the speed. How many times the visible mass is needed altogether?',
      answer: 9,
      tolerance: 0,
      unit: 'times',
      feedback: '3² = 9. The galaxy needs nine times its visible mass: one part that we see and eight parts of dark matter.',
    },
    {
      kind: 'mcq',
      prompt: 'How do astronomers know that there is dark matter in galaxies?',
      options: [
        'They see it as dark clouds in front of the stars',
        'Its particles have been caught in detectors under the ground',
        'Stars far from the middle go round faster than the visible matter could hold them',
        'Galaxies look dark in their middle',
      ],
      answer: 2,
      feedback: 'Dark matter is known only by its gravity. The dark clouds in photographs of galaxies are dust, which is ordinary matter. Detectors deep under the ground are searching for the particles, but none has been found so far.',
    },
  ],
};
