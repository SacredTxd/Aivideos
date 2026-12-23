// The nerve bay beside the right knee of the giant (Body hall, station 6): a ruler drop to time a voluntary action, and a reflex arc to build.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

export const station: Station = {
  id: 'body-reflex',
  hall: 'body',
  number: 6,
  title: 'Why do you pull your hand away before you feel the pain?',
  position: ringOf(ANCHORS['body-reflex']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 8, note: 'Co-ordination and response: the nervous system, sensory, relay and motor neurones, reflex actions' }],
  sim: 'body-reflex',
  tryIt:
    'Tap the clip to set it, watch the ruler, and catch it by tapping the hand the moment it falls: three catches. Then lift the three neurones into their places in the reflex arc and bring the hot object to the fingertip.',
  explain: [
    'Catching the ruler is a voluntary action. Receptors in the eye detect the ruler moving, nerve impulses travel along sensory neurones to the brain, the brain decides to act, and impulses travel along motor neurones to the muscles of the hand (the effectors). All of that takes time: the further the ruler falls before you catch it, the longer your reaction time.',
    'The ruler falls from rest, so distance = average speed × time = ½ × g × t × t. With g = 10 m/s², a fall of 5 cm takes 0.10 s, 20 cm takes 0.20 s and 45 cm takes 0.30 s. A time taken on a screen is a little longer than your true reaction time, because the screen and the mouse add a small delay of their own.',
    'A reflex action is a rapid, automatic response to a stimulus that does not involve conscious control. It protects the body from harm. Its pathway is the reflex arc: receptor → sensory neurone → relay neurone in the spinal cord → motor neurone → effector. Here the receptor is in the skin of the fingertip and the effector is the biceps, which contracts and pulls the hand away. Nerve impulses travel one way only along this pathway, from the receptor to the effector.',
    'The reflex is faster than the timed catch because its pathway is shorter and no decision by the brain is needed. Impulses also travel up the spinal cord to the brain, so you do feel the pain, but only after the hand has already moved. On this board the impulse is slowed down so that you can follow it. (Beyond the syllabus: neurones do not touch. The tiny gap between two neurones is a synapse, and a chemical carries the signal across it.)',
  ],
  diagram: 'body-reflex.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A ruler falls 45 cm before it is caught. Use distance = ½ × g × t × t with g = 10 m/s². What is the reaction time, in seconds?',
      answer: 0.3,
      tolerance: 0.01,
      unit: 's',
      feedback: '45 cm is 0.45 m. 0.45 = ½ × 10 × t × t, so t × t = 0.45 ÷ 5 = 0.09 and t = 0.30 s. This is the 45 cm row of the card beside the ruler.',
    },
    {
      kind: 'mcq',
      prompt: 'In a reflex arc, which neurone carries nerve impulses from the spinal cord to the effector?',
      options: ['The sensory neurone', 'The relay neurone', 'The motor neurone', 'None: the receptor is joined to the effector'],
      answer: 2,
      feedback:
        'The order is receptor → sensory neurone → relay neurone (in the spinal cord) → motor neurone → effector. The sensory neurone brings impulses in from the receptor, the relay neurone passes them on inside the spinal cord, and the motor neurone carries them out to the effector, here the biceps.',
    },
  ],
};
