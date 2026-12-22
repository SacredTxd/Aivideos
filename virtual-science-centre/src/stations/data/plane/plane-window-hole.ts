// Aviation hangar, station 1: the tiny hole in the cabin window. Wording and numbers follow row 1 of the
// build brief's table for the hangar (section 5).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/plane/layout';
import type { Station } from '../../types';

export const WINDOW_HOLE = {
  /** cruising height, in metres */
  cruise: 11000,
  /** air pressure at sea level, in kilopascals */
  seaLevel: 101.3,
  /** the cabin is never allowed to fall below this pressure, in kilopascals */
  cabinMin: 75,
  /** area of one pane, in square metres */
  paneArea: 0.1,
  /** how fast the buttons climb and descend, in metres each second of the exhibit's time */
  climbRate: 2200,
  /** the first find: reach at least this height with the hole open */
  goalAltitude: 10500,
  /** the second find: with the hole plugged, a pressure difference of at least this many kilopascals across the middle pane */
  goalLoad: 10,
} as const;

export const station: Station = {
  id: 'plane-window-hole',
  hall: 'plane',
  number: 1,
  title: 'Why is there a tiny hole in the plane window?',
  position: ringOf(ANCHORS['plane-window-hole']),
  syllabus: [
    { subject: 'Physics', code: 'K323', topic: 5, note: 'Pressure: p = F/A, atmospheric pressure' },
    { subject: 'Physics', code: 'K323', topic: 7, note: 'Gas pressure from the motion of particles' },
  ],
  sim: 'plane-window-hole',
  tryIt: 'Turn the wheel to climb to 11 000 m and see which pane takes the load. Then push the stopper into the tiny hole, change the height and find out what the hole is for.',
  explain: [
    'Each cabin window has three acrylic panes. The middle pane has a small bleed hole, so the air gap between the outer pane and the middle pane is always at cabin pressure.',
    'The particles of a gas move about and hit the surfaces round them, and this causes the pressure of the gas. At 11 000 m the outside air is thin: its pressure is only about 23 kPa, while the cabin is kept near 75 kPa. Each pane is pushed from both sides, and the resultant force on it depends on the pressure difference: F = pressure difference × area, from p = F/A.',
    'With the hole open, the gap and the cabin are at the same pressure, so there is no resultant force on the middle pane. The whole pressure difference acts on the outer pane. The middle pane is a backup: it can hold the cabin pressure if the outer pane cracks.',
    'When you pushed the stopper in, the air in the gap was trapped at the pressure it had at that moment. As the height changed, the gap no longer matched the cabin, and a resultant force appeared on the middle pane as well. The tiny hole stops this from happening.',
  ],
  diagram: 'plane-window-hole.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'At 11 000 m the cabin air is at 75 kPa and the outside air is at 23 kPa. One pane has an area of 0.10 m². What is the resultant force of the air on the outer pane? (1 kPa = 1000 Pa)',
      answer: 5200,
      tolerance: 50,
      unit: 'N',
      feedback: 'The pressure difference is 75 kPa − 23 kPa = 52 kPa = 52 000 Pa. Force = pressure difference × area = 52 000 Pa × 0.10 m² = 5200 N, pushing the pane outwards.',
    },
    {
      kind: 'mcq',
      prompt: 'In normal flight, with the bleed hole open, which pane has the pressure difference across it?',
      options: ['The middle pane', 'The outer pane', 'The inner pane', 'All three panes share it equally'],
      answer: 1,
      feedback: 'The hole lets cabin air into the gap, so the middle pane has the same pressure on both sides and no resultant force. Only the outer pane has cabin pressure on one side and the low outside pressure on the other.',
    },
  ],
};
