// Big bang station: the expansion of the universe, Hubble's law, redshift, the age of the universe and the leftover
// glow. Beyond the school syllabus. The numbers are worked in camp-big-bang.model.ts.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/camp/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'camp-big-bang',
  hall: 'camp',
  number: 5,
  title: 'How do we know the universe had a beginning?',
  position: ringOf(ANCHORS['camp-big-bang']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 11, note: 'beyond the syllabus: light from distant galaxies, and microwaves from the early universe' }],
  enrichment: true,
  hours: 'night',
  sim: 'camp-big-bang',
  tryIt: 'Stretch a sheet of space and see what the galaxies do. Look from another galaxy. Push the sheet back to the beginning, and then tune an old radio to the glow that is left from it.',
  explain: [
    'Almost every galaxy is moving away from us, and one that is twice as far recedes twice as fast. This is Hubble’s law, also called the Hubble-Lemaître law. We are not at the centre: from any other galaxy it looks the same. Space itself expands, and it carries the galaxies along. The galaxies themselves do not grow.',
    'We can tell because of light. While light travels, its wavelength is stretched together with space, so light from distant galaxies arrives redder than it set out. This is called redshift. On the sheet, light that starts out violet at 420 nm arrives red at 700 nm.',
    'Run the expansion backwards and all distances shrink to almost nothing about 13.8 billion years ago. The young universe was hot and glowed. That glow still fills the sky, stretched into microwaves as if from something at only 2.7 K. A small part of the “snow” on an old television set, tuned between two stations, came from it. The first minutes also explain why the early gas was about three quarters hydrogen and one quarter helium by mass.',
    'The big bang was not an explosion at one place in an empty space. It happened everywhere, and it has no centre. The sheet has an edge, but no edge of the universe has ever been found. Nobody knows yet what came before, or why it began. The speeds here use 67.4 km/s for every 3.26 million light years, the value measured by the Planck satellite. Other methods give up to about 73.',
  ],
  diagram: 'camp-big-bang.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A galaxy 200 million light years away recedes at about 4100 km/s. At about what speed does a galaxy 600 million light years away recede?',
      answer: 12300,
      tolerance: 150,
      unit: 'km/s',
      feedback: 'Three times the distance means three times the speed: 3 × 4100 km/s = 12 300 km/s.',
    },
    {
      kind: 'mcq',
      prompt: 'Where in the universe did the big bang happen?',
      options: [
        'At a point in the middle of our galaxy',
        'At a point far away, from which all galaxies fly apart',
        'Everywhere: all of space was hot and dense, and it has been expanding ever since',
        'At the edge of the universe',
      ],
      answer: 2,
      feedback: 'Every galaxy sees the others recede, and the leftover glow comes from every direction with almost exactly the same strength. Both fit a beginning that happened everywhere at once. Neither points to a centre.',
    },
  ],
};
