// Flying field, station 1: drag, measured with a spring arm at the open door of the flying helicopter.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/sky/layout';
import type { Station } from '../../types';

export type ShapeId = 'plate' | 'ball' | 'drop' | 'large';

export const DRAG = {
  /** density of the air in the model, in kg/m³ */
  density: 1.2,
  /** the speeds of the helicopter through the air, in m/s */
  speeds: [10, 20, 30],
  /** drag = ½ × density × speed² × cd × area, with the area that faces the wind in m² */
  shapes: {
    plate: { name: 'Flat plate', cd: 1.2, area: 0.1 },
    ball: { name: 'Ball', cd: 0.5, area: 0.1 },
    drop: { name: 'Teardrop', cd: 0.1, area: 0.1 },
    large: { name: 'Large plate', cd: 1.2, area: 0.2 },
  } satisfies Record<ShapeId, { name: string; cd: number; area: number }>,
  order: ['plate', 'ball', 'drop', 'large'] as ShapeId[],
  /** all four shapes are compared at this speed */
  compare: 20,
  /** the dial's full scale, in newtons */
  full: 140,
  /** a reading counts once the arm has been still for this many seconds */
  settle: 0.7,
} as const;

export const station: Station = {
  id: 'sky-drag',
  hall: 'sky',
  number: 1,
  title: 'What makes drag larger or smaller?',
  position: ringOf(ANCHORS['sky-drag']),
  syllabus: [{ subject: 'Physics', code: 'K323', topic: 3, note: 'Dynamics: air resistance and its effect on the motion of an object' }],
  sim: 'sky-drag',
  tryIt: 'Hang a shape on the spring arm, and the helicopter carries it through the air. Read the drag on the newton meter. Measure all four shapes at 20 m/s. Then measure one of them at 10 m/s too.',
  explain: [
    'Drag, or air resistance, is the force of the air on an object that moves through it. It acts against the motion. The helicopter flew forwards, so the drag on each shape was backwards and the spring arm swung back.',
    'The faster an object moves through the air, the larger the drag. In this model, twice the speed gives four times the drag: 7.2 N on the flat plate at 10 m/s, and 28.8 N at 20 m/s.',
    'Size and shape matter too. The large plate has twice the area of the flat plate, and it had twice the drag. The flat plate, the ball and the teardrop all have the same area facing the wind. At 20 m/s the drag in this model was 28.8 N on the flat plate, 12 N on the ball and only 2.4 N on the teardrop. The teardrop is streamlined: the air flows smoothly round it.',
    'Skydivers use this. A diver who falls flat meets more drag than one who falls head first at the same speed. An open parachute has a very large area, so the drag on it can slow the diver down.',
  ],
  diagram: 'sky-drag.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'A cyclist speeds up from 5 m/s to 10 m/s on a day without wind. What happens to the air resistance on the cyclist?',
      options: ['It stays the same', 'It gets larger', 'It gets smaller', 'It drops to zero once the speed is steady'],
      answer: 1,
      feedback: 'The faster an object moves through the air, the larger the air resistance on it. At a steady speed the air resistance is still there. It is balanced by the force that drives the cyclist forwards.',
    },
    {
      kind: 'mcq',
      prompt: 'Two skydivers of the same weight fall at the same speed. One lies flat and the other falls head first. Which statement is correct?',
      options: [
        'The air resistance is larger on the diver who lies flat',
        'The air resistance is larger on the diver who falls head first',
        'The air resistance is the same, because they fall at the same speed',
        'The air resistance is the same, because they have the same weight',
      ],
      answer: 0,
      feedback: 'A diver who lies flat has a larger area facing the air and is less streamlined, so the air resistance is larger. That is why a diver who falls head first reaches a higher terminal velocity.',
    },
  ],
};
