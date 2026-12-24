// Star maker station: how stars form, what makes them shine, and how their mass decides their lives. Beyond the school
// syllabus. The lifetimes and temperatures are in camp-star-life.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-star-life',
  hall: 'camp',
  number: 4,
  title: 'Where do stars come from?',
  position: ringOf(ANCHORS['camp-star-life']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 20, note: 'beyond the syllabus: nuclear fusion in stars, and how stars form, live and end' }],
  enrichment: true,
  hours: 'night',
  sim: 'camp-star-life',
  tryIt: 'Gather gas between the paddles and squeeze it until a star lights up. Turn the wheel and follow its life to the end. Do it for a star like the Sun and for a much heavier one. Which lives longer?',
  explain: [
    'A star forms in a cold cloud of gas, mostly hydrogen, with a little dust. Gravity pulls the densest part of the cloud together. As the gas falls inwards it gets hotter. At about 10 million °C hydrogen nuclei move so fast that they fuse to form helium. This is nuclear fusion. It releases the energy that makes the star shine, and nothing in it burns the way wood burns.',
    'Mass decides the rest. A star like the Sun fuses hydrogen for about 10 billion years, and the Sun is now 4.6 billion years old. Then it swells into a red giant, sheds its outer layers as a planetary nebula and leaves a white dwarf, which slowly cools.',
    'A star of 20 times the mass has 20 times as much hydrogen to start with, but it shines so brightly that this lasts only about 10 million years. It swells into a red supergiant and explodes as a supernova. The middle is left as a neutron star or, for the heaviest stars, a black hole. Where exactly the line between the two lies is not yet known.',
    'Stars make the elements. Fusion makes carbon and oxygen, and in the heaviest stars elements up to iron. Many of the heavier ones, such as gold, form when neutron stars collide and in some exploding stars. Dead stars spread these elements into new clouds, from which the Sun, the Earth and we ourselves were made. The carbon in your body was made inside stars. The times here are rounded and the sizes are not to scale.',
  ],
  diagram: 'camp-star-life.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'What makes the Sun shine?',
      options: [
        'Hydrogen burns in the oxygen of space',
        'Hydrogen nuclei fuse into helium nuclei and release energy',
        'Uranium in the middle of the Sun decays',
        'The Sun reflects the light of brighter stars',
      ],
      answer: 1,
      feedback: 'In the middle of the Sun it is hot enough for hydrogen nuclei to fuse into helium nuclei. That releases far more energy than any chemical reaction. Burning is a reaction with oxygen, and there is next to none of it in space.',
    },
    {
      kind: 'number',
      prompt: 'A star like the Sun fuses hydrogen for 10 000 million years, one with 20 times its mass for 10 million years. How many times as long does the star like the Sun live?',
      answer: 1000,
      tolerance: 0,
      unit: 'times',
      feedback: '10 000 million ÷ 10 million = 1000. The heavier star starts with 20 times as much fuel but lives only a thousandth as long, so it uses fuel 20 × 1000 = 20 000 times as fast.',
    },
  ],
};
