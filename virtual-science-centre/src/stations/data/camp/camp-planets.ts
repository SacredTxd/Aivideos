// Orrery station: rotation gives day and night, an orbit gives a year, the tilt of the axis gives seasons. Beyond the
// school syllabus. The periods and the noon heights of the Sun are worked in camp-planets.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-planets',
  hall: 'camp',
  number: 4,
  title: 'What makes a day, a year and a season?',
  position: ringOf(ANCHORS['camp-planets']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 2, note: 'beyond the syllabus: the rotation and the orbits of the planets, and the seasons' }],
  enrichment: true,
  hours: 'night',
  sim: 'camp-planets',
  tryIt: 'Turn the crank until the Earth has gone once round the Sun. Turn the Earth through one day. Carry it from December to June and find out which city has seasons. Then turn Venus, and find what is odd about it.',
  explain: [
    'The Earth moves in two ways at once. It rotates, which means it turns about its own axis: one turn takes a day, and as each place is carried from the lit side to the dark side it has day and night. It also orbits the Sun: one orbit takes a year of 365.25 days.',
    'The closer a planet is to the Sun, the sooner it completes an orbit. Mercury takes 88 days, Venus 225 days, Mars 687 days, Jupiter 11.9 years and Saturn 29.5 years. A planet close to the Sun has a shorter path, and it also moves faster along it.',
    'Seasons come from the tilt of the Earth’s axis, 23.4°. The axis points the same way all year. In June the northern half leans towards the Sun, so London has more than 16 hours of daylight and a noon Sun 62° high. In December it leans away: about 8 hours, and a noon Sun only 15° high. Singapore lies almost on the equator. Its days are about 12 hours long all year and its noon Sun is never lower than 65°, so it has no summer or winter.',
    'Venus rotates backwards, from east to west, and one turn takes 243 days. On the table the periods and the tilt of the Earth are true, but the sizes and distances are not, and the orbits are drawn as circles.',
  ],
  diagram: 'camp-planets.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why does London have summer in June?',
      options: [
        'The Earth is closest to the Sun in June',
        'The northern half of the Earth leans towards the Sun in June',
        'The Earth rotates more slowly in June, so the days are longer',
        'The Earth’s axis turns round in spring to point at the Sun',
      ],
      answer: 1,
      feedback: 'When the northern half leans towards the Sun, London has longer days and a higher noon Sun, so the ground receives more energy each day. The axis itself keeps pointing the same way. The Earth is in fact farthest from the Sun in early July, so distance is not the cause.',
    },
    {
      kind: 'number',
      prompt: 'Mercury takes 88 days to orbit the Sun once. How many orbits does it complete in one Earth year of 365 days?',
      answer: 4.15,
      tolerance: 0.06,
      unit: 'orbits',
      feedback: 'Divide the time by the period: 365 ÷ 88 = 4.15. Mercury goes round the Sun a little more than four times while the Earth goes round once.',
    },
  ],
};
