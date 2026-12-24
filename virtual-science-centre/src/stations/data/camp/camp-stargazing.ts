// Telescope station: finding stars by their direction and height, the colours of stars, light years, and the turning
// of the sky. Beyond the school syllabus. The places of the stars are worked in camp-stargazing.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-stargazing',
  hall: 'camp',
  number: 2,
  title: 'Which stars are up tonight?',
  position: ringOf(ANCHORS['camp-stargazing']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 11, note: 'beyond the syllabus: the light of the stars, their colour and temperature, and the turning of the sky' }],
  enrichment: true,
  hours: 'night',
  sim: 'camp-stargazing',
  tryIt: 'Swing the telescope and find three stars: a cool one, a hot one and one that is close to us. Then turn the wheel, run the sky on by two hours and measure how fast it turns.',
  explain: [
    'The Earth rotates once a day from west to east, so the whole sky seems to turn the other way: stars rise in the east and set in the west. A full turn is 360° in about 24 hours, which is 15° in each hour.',
    'The colour of a star shows how hot its surface is. A red star such as Betelgeuse is cool for a star, about 3600 K. A blue-white star such as Rigel is at about 12 000 K. The Sun lies in between, at about 5800 K.',
    'A light year is a distance: how far light travels in one year, about 9.5 million million kilometres. Sirius, the brightest star of the night sky, is 8.6 light years away, so the light you see tonight left it 8.6 years ago. Rigel is about 860 light years away, a hundred times as far.',
    'Singapore lies almost on the equator, at 1.35° north. That is why nearly all of the sky can be seen from here in the course of a year, the northern half and the southern half. The Pole Star stays only about 1° above the horizon, so it is lost in the haze. The stars here stand where they really stand on the evening of 23 December 2026. The planets are left out: Saturn is up that evening too, almost overhead at 8 pm.',
  ],
  diagram: 'camp-stargazing.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A star stands low in the east at 8 pm. The sky turns 15° in each hour. Through what angle has the sky turned by 11 pm?',
      answer: 45,
      tolerance: 0.5,
      unit: '°',
      feedback: 'From 8 pm to 11 pm is 3 hours, and 3 × 15° = 45°. A star that rises due east in Singapore climbs almost straight up, so it is then about 45° higher.',
    },
    {
      kind: 'mcq',
      prompt: 'Star A looks blue-white and star B looks orange-red. What do their colours tell you?',
      options: [
        'Star A has a hotter surface than star B',
        'Star B has a hotter surface than star A',
        'Star A is closer to us than star B',
        'Star B is moving and star A is standing still',
      ],
      answer: 0,
      feedback: 'For stars, blue-white means hotter and red means cooler, the other way round from the taps in a bathroom. Colour does not show the distance: a star that is close and one that is far away can have the same colour.',
    },
  ],
};
