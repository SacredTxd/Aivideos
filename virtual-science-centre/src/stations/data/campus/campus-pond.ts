// The pond, in the herb garden (section 17 of the build brief, station 6).
import { ringOf } from '../../../core/anchor';
import { CAMPUS_ANCHORS } from '../../../world/campus/layout';
import type { Station } from '../../types';

/**
 * The figures behind the pond. They describe a simple model of one food chain, good for the direction of
 * each change and the order in which the changes come, not for real numbers: a real pond is a food web.
 * So the station shows the animals themselves and the words "more" and "fewer", never a count or a per cent.
 */
export const PONDLIFE = {
  /** how many of each are drawn when the pond is as it was at the start */
  start: { algae: 10, tadpoles: 12, fish: 6, kingfisher: 2 },
  /** weeks the season wheel runs through, and weeks for each full turn of it */
  weeks: 12,
  weeksPerTurn: 3,
  /** with no tadpoles to eat them, the algae settle at this many times their starting amount */
  algaeUngrazed: 1.8,
  /** with no tadpoles to eat, the small fish settle at this fraction of their starting number */
  fishUnfed: 0.25,
  /** with no small fish to eat, the kingfishers would settle at this fraction of their starting number */
  kingfisherUnfed: 0.5,
  /** weeks each population takes to respond: algae grow fast, fish starve slowly, birds leave last */
  responseWeeks: { algae: 2, fish: 3, kingfisher: 4 },
} as const;

export const station: Station = {
  id: 'campus-pond',
  hall: 'campus',
  number: 6,
  title: 'What happens to the pond if the tadpoles disappear?',
  position: ringOf(CAMPUS_ANCHORS['campus-pond']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: food chains and energy flow' }],
  sim: 'campus-pond',
  tryIt: 'Put the four tiles on the board in the order of the food chain. Scoop the tadpoles out with the net, turn each arrow to predict what happens to the others, then turn the season wheel.',
  explain: [
    'Algae are producers. Tadpoles eat algae, small fish eat tadpoles and a kingfisher eats the fish. This is a food chain: algae → tadpoles → small fish → kingfisher.',
    'Each arrow points from the organism that is eaten to the organism that eats it. It shows the direction in which energy passes along the food chain. Some energy is lost to the environment at each step, for example as heat from respiration, so less is passed on.',
    'Removing one organism changes the numbers of the others. With no tadpoles to eat them, the algae increase. With no tadpoles to eat, the small fish decrease, and then the kingfishers decrease because there are fewer fish for them.',
    'This is what happens in the short term in a single food chain. A real pond has a food web, in which most animals eat more than one kind of food, so the changes are less simple.',
  ],
  diagram: 'campus-pond.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'In the food chain algae → tadpoles → small fish → kingfisher, what does each arrow show?',
      options: [
        'The direction of energy flow, from the organism that is eaten to the organism that eats it',
        'Which organism hunts the one the arrow points to',
        'The order in which the organisms grow bigger',
        'The direction in which the animals move through the pond',
      ],
      answer: 0,
      feedback: 'An arrow in a food chain points from the organism that is eaten to the organism that eats it, because that is the way the energy passes. Tadpoles eat algae, so the arrow goes from algae to tadpoles.',
    },
    {
      kind: 'mcq',
      prompt: 'In another pond with the same food chain, all the small fish are removed. What happens next to the tadpoles and to the kingfishers?',
      options: ['Tadpoles increase and kingfishers decrease', 'Tadpoles decrease and kingfishers decrease', 'Tadpoles increase and kingfishers increase', 'Tadpoles decrease and kingfishers increase'],
      answer: 0,
      feedback: 'Small fish eat tadpoles, so with no fish fewer tadpoles are eaten and the tadpoles increase. Kingfishers eat small fish, so with no fish they have less food and the kingfishers decrease.',
    },
  ],
};
