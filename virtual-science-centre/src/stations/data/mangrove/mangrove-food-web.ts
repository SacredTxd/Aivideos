// The food web board, on the mangrove boardwalk (station 1 of the Mangrove boardwalk and water works).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/mangrove/layout';
import type { Station } from '../../types';

/**
 * The figures behind the board. They belong to a simple model of a simplified food web, good for the direction
 * of each change and for which change is the bigger, not for real numbers. So the board shows bars against a
 * "start" mark and the words "more", "slightly fewer" and "fewer", never a count or a per cent.
 */
export const WEB = {
  /** seasons the board runs through once the crabs are off, and the seconds that takes on the board */
  seasons: 4,
  seconds: 8,
  /** a producer with all its eaters gone settles at 1 + this, times the share of its eaters that are gone */
  uneaten: 0.4,
  /** a consumer falls by this much of the share of its food sources that it has lost */
  switching: 0.4,
  /** …and each food it has left falls by this much of that share, split among those foods */
  pressure: 0.2,
  /** seasons a population takes to respond */
  responseSeasons: 1,
} as const;

export const station: Station = {
  id: 'mangrove-food-web',
  hall: 'mangrove',
  number: 1,
  title: 'What happens to the heron if the crabs disappear?',
  position: ringOf(ANCHORS['mangrove-food-web']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 11, note: 'Organisms and their environment: food chains, food webs and energy flow' }],
  sim: 'mangrove-food-web',
  tryIt: 'Hang a rope arrow for every feeding link, from the organism that is eaten to the organism that eats it. Turn the arrow beside the heron to predict, then lift the crabs off the board and watch the bars.',
  explain: [
    'A food web is made of food chains that are linked together. Each arrow points from the organism that is eaten to the organism that eats it, and shows the direction in which energy flows.',
    'Mangrove trees and algae are producers: they make their own food by photosynthesis. The other organisms are consumers: they get their energy by feeding on other organisms. Tree-climbing crabs feed on mangrove leaves, and kingfishers and herons feed on the crabs.',
    'Removing one population changes the numbers of the others. With no crabs, fewer mangrove leaves are eaten. The kingfishers and the herons have lost a food source, so they decrease, and they eat more of their other prey, such as small fish, so those decrease too.',
    'A consumer with several food sources is affected less than one with few. The heron here feeds on four kinds of animal, so it decreases only slightly; the kingfisher feeds on two, so it decreases more. In a single food chain, a consumer whose only food disappears has nothing left to eat. This web is simplified: the mudskipper is the kind that grazes on algae on the mud (the blue-spotted mudskipper), and a real mangrove has many more organisms and links.',
  ],
  diagram: 'mangrove-food-web.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'In the food web, an arrow goes from the tree-climbing crab to the heron. What does this arrow show?',
      options: [
        'Energy passes from the crab to the heron when the heron eats the crab',
        'The crab eats the heron',
        'The crab and the heron compete for the same food',
        'The crab grows into a heron',
      ],
      answer: 0,
      feedback: 'An arrow in a food web points from the organism that is eaten to the organism that eats it, because that is the direction of energy flow. Herons eat tree-climbing crabs, so the arrow goes from the crab to the heron.',
    },
    {
      kind: 'mcq',
      prompt: 'All the tree-climbing crabs disappear. Why do the herons in this food web decrease only slightly?',
      options: [
        'Herons also feed on mudskippers, small fish and prawns, so they still have food',
        'Herons are producers, so they can make their own food',
        'With no crabs, the herons start to feed on mangrove leaves',
        'With no crabs, more energy reaches the herons',
      ],
      answer: 0,
      feedback: 'In this food web the heron has four food sources. When the crabs disappear it loses one of them and eats more of the other three, so it decreases only slightly. Herons are consumers: they cannot make their own food, and they do not feed on leaves.',
    },
  ],
};
