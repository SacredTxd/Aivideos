// Zodiac station: the constellations on the Sun's yearly path, the signs of a horoscope and what tests of astrology
// have found. Beyond the school syllabus. Dates and angles are worked in camp-zodiac.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-zodiac',
  hall: 'camp',
  number: 7,
  title: 'Does your star sign match the sky?',
  position: ringOf(ANCHORS['camp-zodiac']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 1, note: 'beyond the syllabus: measured positions of the Sun and the stars, and testing a claim fairly' }],
  enrichment: true,
  hours: 'night',
  sim: 'camp-zodiac',
  tryIt: 'Turn the zodiac ring to your birthday and see where the Sun really stood. Turn the stars back through time, look for a thirteenth constellation, and then test what a character sketch can tell.',
  explain: [
    'In one year the Sun seems to pass in front of 13 constellations. They differ in width: the Sun needs about 44 days for Virgo and only 6 for Scorpius. The borders used here are those that the International Astronomical Union fixed in 1930, and the dates are for 2026. Between about 30 November and 18 December the Sun stands in Ophiuchus. It is a constellation like the others, but it was never made a sign, because the year was to be divided into twelve equal parts.',
    'Western horoscopes use twelve equal signs that are tied to the seasons. (Indian astrology ties its twelve signs to the stars instead.) They were named after the constellations more than 2000 years ago, when the names fitted on most days. But the Earth’s axis swings round like that of a spinning top, once in about 26 000 years. So the stars have moved on by almost one sign, and today sign and constellation agree on only 42 days a year.',
    'For a long time astronomy and astrology were one craft. People who looked for messages in the sky, in Babylon and in China for example, wrote down careful records that astronomers still use. China divided the sky along the Moon’s path into 28 mansions. But when astrology is tested fairly, it does not foretell character or events. In a study published in 1985, astrologers had to find the right character profile among three for a given birth chart. They were right about one time in three, which is what guessing gives.',
    'Why does it feel true all the same? In 1949 the psychologist Bertram Forer described how he gave 39 students a sketch of their character. Every sketch was the same, yet on average they gave it more than 4 out of 5 points for how well it fitted. Sentences that fit almost everybody feel personal. Many people enjoy horoscopes, and the stories are old and beautiful. For a decision, look at better evidence.',
  ],
  diagram: 'camp-zodiac.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'The Earth’s axis swings round by 360° in about 26 000 years. About how many years does it take to shift the stars by one sign, which is 30°?',
      answer: 2167,
      tolerance: 40,
      unit: 'years',
      feedback: '30° is one twelfth of 360°. 26 000 years ÷ 12 is about 2170 years. This is why the names of signs and constellations fitted about 2000 years ago and do not fit now.',
    },
    {
      kind: 'mcq',
      prompt: 'A classmate says: “My horoscope describes me perfectly, so astrology works.” What would be a fair test?',
      options: [
        'Ask whether the classmate is quite sure',
        'Read the horoscope of the next day as well',
        'Give several people all twelve texts without the names of the signs and let each pick the one that fits best',
        'Ask an astrologer whether the text is right',
      ],
      answer: 2,
      feedback: 'Without the names nobody knows which text is “theirs”. If the texts really described people by their sign, far more than one person in twelve would pick the right one.',
    },
  ],
};
