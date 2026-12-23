// Dome generator station: charging by friction, like and unlike charges, and a spark to an earthed conductor.
// The model's own numbers (charge as a percentage, the spark's reach) are in the model file with their reasons.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/power/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'power-static-dome',
  hall: 'power',
  number: 1,
  title: 'Why does your hair stand on end when you touch the dome?',
  position: ringOf(ANCHORS['power-static-dome']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 13, note: 'Static electricity: charging by friction, like and unlike charges, discharge to earth' }],
  sim: 'power-static-dome',
  tryIt: 'Turn the crank until the hair stands on end. Predict what the foil ball will do, test it, then bring the earthed ball near and make a spark.',
  explain: [
    'Turning the crank runs a rubber belt over a roller. The belt and the roller rub together, and electrons are transferred from one to the other. This is charging by friction. An object that gains electrons becomes negatively charged; an object that loses electrons becomes positively charged.',
    'In this model the belt gains electrons and carries them up to the metal dome, so the dome becomes negatively charged. The model head touches the dome, so electrons spread over it and onto every hair. Every hair has the same kind of charge. Like charges repel, so the hairs push away from the dome and from each other and stand on end.',
    'The foil ball is uncharged, yet it is pulled towards the charged dome. The dome’s negative charge repels electrons in the foil to the far side of the ball, so the side nearer the dome is left positively charged (induced charges). That side is closer to the dome, so it is attracted more strongly than the far side is repelled, and the ball swings in. When it touches, electrons move from the dome onto the ball. Now the ball is negatively charged, like the dome, so it is pushed away. Unlike charges attract; like charges repel.',
    'The earthed metal ball is a conductor joined to the earth. When it is brought near, the extra electrons on the dome jump through the air to it as a spark and flow to earth. The dome is left uncharged, so the hair falls. In this model, the more charge the dome holds, the longer the spark it can make.',
  ],
  diagram: 'power-static-dome.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'In this model the belt carries electrons up to the dome. What kind of charge do the dome and each hair of the head touching it have?',
      options: ['The dome is negative and each hair is negative', 'The dome is negative and each hair is positive', 'The dome is positive and each hair is negative', 'The dome is positive and each hair is positive'],
      answer: 0,
      feedback: 'The dome gains electrons, so it is negatively charged. Electrons spread from the dome onto the head and every hair, so each hair is negatively charged too. Like charges repel: that is why the hairs stand apart.',
    },
    {
      kind: 'mcq',
      prompt: 'An uncharged foil ball touches the negatively charged dome. What happens to the ball next, and why?',
      options: [
        'It is pushed away: it has gained electrons, so it has the same kind of charge as the dome',
        'It clings to the dome: it has gained electrons, and unlike charges attract',
        'It is pushed away: it has lost electrons, so it is positively charged',
        'It hangs straight down: touching the dome takes all its charge away',
      ],
      answer: 0,
      feedback: 'When the ball touches the dome, electrons move onto it from the dome. The ball is now negatively charged, the same as the dome. Like charges repel, so the ball is pushed away.',
    },
  ],
};
