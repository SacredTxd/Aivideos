// Focusing and the pupil reflex, at a giant eye cut open on the plaza below the giant's left eye (Body hall, station 11).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/** Pupil diameters in the question, in mm: the usual range of a young adult, from bright to dim light. */
export const PUPIL = { bright: 2, dim: 8 } as const;

export const station: Station = {
  id: 'body-eye',
  hall: 'body',
  number: 11,
  title: 'How does the eye focus on something near?',
  position: ringOf(ANCHORS['body-eye']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 8, note: 'Co-ordination and response: the eye as a receptor organ, and the pupil reflex as a reflex action' }],
  sim: 'body-eye',
  tryIt: 'Squeeze and release the ciliary muscles with the two red knobs until the tree is sharp on the retina. Then slide the book up close and focus on it. After that, turn the lamp up and down and watch what the iris does.',
  explain: [
    'The cornea bends the light most. The lens bends it a little more, so that a sharp image forms on the retina. The image is upside down and smaller than the object. When you look straight at something, the middle of its image falls on the fovea, where you see the most detail.',
    'To look at something near, the ciliary muscles contract. They form a ring round the lens, and the ring becomes smaller. The suspensory ligaments slacken, and the elastic lens becomes thicker and more convex, so it bends light more. For something far away the ciliary muscles relax, the ligaments are pulled taut, and they pull the lens thinner.',
    'In bright light the circular muscles of the iris contract and the radial muscles relax. The pupil becomes smaller, and less light reaches the retina. In dim light the radial muscles contract, the circular muscles relax, and the pupil becomes larger. This is a reflex action: it is quick and you do not think about it.',
    'Receptors in the retina send nerve impulses along the optic nerve to the brain. Where the nerve leaves the eye there are no receptors: this is the blind spot. In the model the bending of the rays, the blur and the change of the lens are larger than in life. Distances outside the eye are not to scale, and the optic nerve, which leaves on the side of the nose, is turned down so that you can see it.',
  ],
  diagram: 'body-eye.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'You look up from your book at a tree far away. What happens in your eyes?',
      options: [
        'The ciliary muscles contract, the suspensory ligaments slacken and the lens becomes thicker',
        'The ciliary muscles relax, the suspensory ligaments become taut and the lens becomes thinner',
        'The ciliary muscles relax, the suspensory ligaments slacken and the lens becomes thinner',
        'The ciliary muscles contract, the suspensory ligaments become taut and the lens becomes thinner',
      ],
      answer: 1,
      feedback: 'When the ciliary muscles relax, the ring they form becomes wider and pulls the suspensory ligaments taut. The ligaments pull the lens thinner and less convex. It then bends light less, which is what light from a distant object needs.',
    },
    {
      kind: 'number',
      prompt: 'A pupil is 2 mm across in bright light and 8 mm across in dim light. How many times larger is its area in dim light?',
      answer: 16,
      tolerance: 0.1,
      unit: 'times',
      feedback: 'The area of a circle goes with the square of its diameter. The diameter is 8 mm ÷ 2 mm = 4 times as large, so the area is 4 × 4 = 16 times as large. In the same light, 16 times as much light enters the eye.',
    },
  ],
};
