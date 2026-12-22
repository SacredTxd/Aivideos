// Pandan, at the scent tubes in the herb garden (section 17 of the build brief, station 5).
import { ringOf } from '../../../core/anchor';
import { CAMPUS_ANCHORS } from '../../../world/campus/layout';
import type { Station } from '../../types';

/**
 * The figures behind the scent tubes. The particle picture is a model: the dots are far larger and far
 * slower than real particles, and the whole thing is speeded up (in still air a scent needs hours to
 * diffuse two metres). What the model keeps true is how temperature enters: the particles' average speed
 * goes as the square root of the kelvin temperature, and the distance they travel between collisions goes
 * as the kelvin temperature (a gas at constant pressure).
 */
export const SCENT = {
  /** length of each tube, from the leaf to the nose, in metres */
  tubeLength: 2,
  /** height of the space inside a tube, in metres */
  tubeHeight: 0.15,
  /** temperature of the air in each tube, in °C */
  warm: 60,
  cool: 5,
  /** scent particles drawn in each tube, and how many leave the leaf each second */
  particles: 200,
  releaseRate: 50,
  /** air particles drawn in each tube */
  air: 56,
  /** model speed of a scent particle at 300 K, in m/s, and its distance between collisions at 300 K, in m */
  speedAt300: 1.8,
  pathAt300: 0.08,
  /** the nose notices the scent once this many particles are within `noseReach` metres of it */
  noseCount: 12,
  noseReach: 0.3,
  /** the nose averages what it takes in over this many seconds */
  noseTime: 0.6,
  /** metres of rubbing that crush the leaf, and the length of one stroke made by the button */
  rubNeeded: 1.5,
  stroke: 0.3,
  /** seeds of the two tubes' random motion, so a run can be repeated and tested */
  seeds: { warm: 22, cool: 54 },
} as const;

export const station: Station = {
  id: 'campus-pandan',
  hall: 'campus',
  number: 5,
  title: 'Why can you smell a crushed pandan leaf from a few steps away?',
  position: ringOf(CAMPUS_ANCHORS['campus-pandan']),
  syllabus: [
    { subject: 'Chemistry', code: 'K324', topic: 2, note: 'Particulate nature of matter: diffusion' },
    { subject: 'Biology', code: 'K325', topic: 2, note: 'Diffusion' },
  ],
  sim: 'campus-pandan',
  tryIt: 'Pick a pandan leaf and crush it with the roller. Put one piece in the warm tube and one in the cool tube, and see which nose the scent reaches first.',
  explain: [
    'When the leaf is crushed, scent particles leave it and mix with the particles of the air.',
    'The scent particles move randomly in all directions. They keep colliding with air particles, so each one follows a zigzag path and no particle heads straight for your nose.',
    'There are more scent particles near the leaf than far from it. Because the movement is random, more of them move away from the leaf than move back towards it. There is a net movement of scent particles from the region of higher concentration near the leaf to the region of lower concentration further away. This is diffusion.',
    'Diffusion is faster at a higher temperature, because the particles move faster. That is why the scent reached the nose of the warm tube first.',
  ],
  diagram: 'campus-pandan.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Why did the scent reach the nose of the warm tube before the nose of the cool tube?',
      options: [
        'The particles move faster at the higher temperature, so diffusion is faster',
        'The warm plate pushes the scent particles along the tube',
        'Warm scent particles are lighter, so they float to the end of the tube',
        'The scent particles are smaller in the warm tube, so they slip between the air particles',
      ],
      answer: 0,
      feedback: 'The same amount of scent left each piece of leaf. In the warm tube the particles move faster, so they spread along the tube sooner: diffusion is faster at a higher temperature.',
    },
    {
      kind: 'mcq',
      prompt: 'Which statement describes how the scent gets from the leaf to your nose by diffusion?',
      options: [
        'Each particle moves randomly, and there is a net movement of scent particles from a region of higher concentration to a region of lower concentration',
        'Each particle travels in a straight line from the leaf to the nose',
        'The particles move only away from the leaf and never back towards it',
        'The particles stay still until something pushes them towards the nose',
      ],
      answer: 0,
      feedback: 'A single particle moves randomly and changes direction each time it collides with another particle. It is the net movement of many particles that goes from the region of higher concentration near the leaf to the region of lower concentration further away.',
    },
  ],
};
