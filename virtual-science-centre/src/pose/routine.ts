// The eight movements of the Baduanjin (八段锦), simplified so that each side is done once in 14 seconds. The
// order, the stances and the paths of the arms follow the standing set as it is taught in classes; the times,
// the angles and starting every movement on the left are this game's own. Written from the student's side: "left" is the student's left.
import { between, FEET_TOGETHER, HANG as hang, mirrored, pose, type BodyPose } from './body';

export interface Movement {
  id: string;
  /** the traditional name, and a plain English one */
  zh: string;
  name: string;
  /** what to do, in one line */
  cue: string;
  /** poses by the second, from 0 to LENGTH */
  keys: { t: number; pose: BodyPose }[];
  /** how much each part of the body counts towards the score */
  counts: { arms: number; head?: number; trunk?: number; stance?: number; heels?: number };
  /** by hand: what the student drags to follow the instructor */
  lead: 'hands' | 'hand' | 'head';
}

/** seconds each movement is followed for, and the pause before it while its name is shown */
export const LENGTH = 14;
export const PAUSE = 2.5;

const HALF = LENGTH / 2;

/* arms, as [out, up, ahead] */
const cradle = { upper: [0.2, -0.95, 0.22], fore: [-0.52, -0.6, 0.6] } as const;
const chest = { upper: [0.6, -0.72, 0.35], fore: [-0.78, 0.4, 0.48] } as const;
const sky = { upper: [0.16, 0.98, 0.1], fore: [-0.12, 0.99, 0.05] } as const;
const wide = { upper: [0.98, -0.12, 0.16], fore: [0.97, -0.14, 0.2] } as const;

const REST = pose(hang);
const WAIT = pose(cradle);
const HORSE = { stance: 0.95, sink: 0.15 } as const;

/** The first half to the left, then the same to the right. */
function bothSides(keys: { t: number; pose: BodyPose }[]): { t: number; pose: BodyPose }[] {
  return [...keys, ...keys.slice(1).map((k) => ({ t: k.t + HALF, pose: mirrored(k.pose) }))];
}
const twice = (keys: { t: number; pose: BodyPose }[]) => [...keys, ...keys.slice(1).map((k) => ({ t: k.t + HALF, pose: k.pose }))];

const crossed = pose({ upper: [0.4, -0.75, 0.5], fore: [-0.8, 0.35, 0.5] }, HORSE);
const horseRest = pose({ upper: [0.45, -0.88, 0.15], fore: [0.2, -0.9, 0.4] }, HORSE);
const onKnees = { upper: [0.55, -0.8, 0.22], fore: [-0.05, -0.88, 0.45] } as const;
const LOW = { stance: 1.0, sink: 0.18 } as const;
const fist = { upper: [0.22, -0.78, -0.55], fore: [0.02, -0.12, 1] } as const;

export const MOVEMENTS: Movement[] = [
  {
    id: 'sky',
    zh: '两手托天理三焦',
    name: 'Hold up the sky',
    cue: 'Lift both hands past your chest, press them up to the sky, then open them out to the sides.',
    keys: twice([
      { t: 0, pose: WAIT },
      { t: 1.6, pose: pose(chest) },
      { t: 3.2, pose: pose(sky, { headPitch: -0.35 }) },
      { t: 4.4, pose: pose(sky) },
      { t: 5.7, pose: pose(wide) },
      { t: HALF, pose: WAIT },
    ]),
    counts: { arms: 1 },
    lead: 'hands',
  },
  {
    id: 'bow',
    zh: '左右开弓似射雕',
    name: 'Draw the bow',
    cue: 'Sit into a wide stance. Stretch one arm out to the side and draw the other back, like an archer.',
    keys: bothSides([
      { t: 0, pose: horseRest },
      { t: 1.5, pose: crossed },
      { t: 3.2, pose: pose({ left: { upper: [1, 0.02, 0.12], fore: [1, 0.05, 0.1] }, right: { upper: [0.95, -0.08, -0.12], fore: [-0.9, 0.08, 0.42] } }, { ...HORSE, headYaw: 1.05 }) },
      { t: 4.7, pose: pose({ left: { upper: [1, 0.02, 0.12], fore: [1, 0.05, 0.1] }, right: { upper: [0.95, -0.08, -0.12], fore: [-0.9, 0.08, 0.42] } }, { ...HORSE, headYaw: 1.05 }) },
      { t: 5.9, pose: pose(wide, { ...HORSE, headYaw: 0.4 }) },
      { t: HALF, pose: horseRest },
    ]),
    counts: { arms: 1, head: 0.3, stance: 0.3 },
    lead: 'hand',
  },
  {
    id: 'raise',
    zh: '调理脾胃须单举',
    name: 'Raise one hand',
    cue: 'Press one palm up to the sky and the other down beside your hip. Then change hands.',
    keys: bothSides([
      { t: 0, pose: WAIT },
      { t: 1.3, pose: pose({ left: chest, right: { upper: [0.3, -0.93, 0.05], fore: [-0.35, -0.6, 0.65] } }) },
      { t: 2.8, pose: pose({ left: sky, right: { upper: [0.34, -0.92, -0.14], fore: [0.12, -0.85, 0.4] } }) },
      { t: 4.4, pose: pose({ left: sky, right: { upper: [0.34, -0.92, -0.14], fore: [0.12, -0.85, 0.4] } }) },
      { t: 5.8, pose: pose({ left: chest, right: { upper: [0.3, -0.93, 0.05], fore: [-0.35, -0.6, 0.65] } }) },
      { t: HALF, pose: WAIT },
    ]),
    counts: { arms: 1 },
    lead: 'hand',
  },
  {
    id: 'look',
    zh: '五劳七伤往后瞧',
    name: 'Look behind you',
    cue: 'Arms down and open, palms turned out. Turn only your head and look back over your shoulder.',
    keys: bothSides([
      { t: 0, pose: REST },
      { t: 2.6, pose: pose({ upper: [0.42, -0.88, -0.2], fore: [0.42, -0.9, -0.08] }, { headYaw: 1.15 }) },
      { t: 4.4, pose: pose({ upper: [0.42, -0.88, -0.2], fore: [0.42, -0.9, -0.08] }, { headYaw: 1.15 }) },
      { t: HALF, pose: REST },
    ]),
    counts: { arms: 0.35, head: 1 },
    lead: 'head',
  },
  {
    id: 'sway',
    zh: '摇头摆尾去心火',
    name: 'Sway from side to side',
    cue: 'Hands on your thighs in a wide stance. Lean over one leg, swing low through the middle, and come up on the other side.',
    keys: bothSides([
      { t: 0, pose: pose(onKnees, LOW) },
      { t: 1.7, pose: pose(onKnees, { ...LOW, side: 0.5, bend: 0.25 }) },
      { t: 3.3, pose: pose(onKnees, { ...LOW, side: 0, bend: 0.75, headPitch: 0.2 }) },
      { t: 4.9, pose: pose(onKnees, { ...LOW, side: -0.5, bend: 0.25 }) },
      { t: HALF, pose: pose(onKnees, LOW) },
    ]),
    counts: { arms: 0.3, trunk: 1, stance: 0.3 },
    lead: 'head',
  },
  {
    id: 'feet',
    zh: '两手攀足固肾腰',
    name: 'Reach for your feet',
    cue: 'Stretch up, bring your hands down past your chest, then fold forward and reach towards your feet. Go only as far as is comfortable.',
    keys: [
      { t: 0, pose: REST },
      { t: 2.2, pose: pose(sky) },
      { t: 4.2, pose: pose(chest) },
      { t: 5.6, pose: pose({ upper: [0.45, -0.85, 0], fore: [-0.2, -0.9, 0.2] }, { bend: 0.3 }) },
      { t: 8, pose: pose({ upper: [0.06, -0.98, 0.18], fore: [0.02, -0.98, 0.18] }, { bend: 1.45, headPitch: 0.2 }) },
      { t: 9.6, pose: pose({ upper: [0.06, -0.98, 0.18], fore: [0.02, -0.98, 0.18] }, { bend: 1.45, headPitch: 0.2 }) },
      { t: 11.8, pose: pose(sky) },
      { t: LENGTH, pose: REST },
    ],
    counts: { arms: 0.6, trunk: 0.8 },
    lead: 'hands',
  },
  {
    id: 'fist',
    zh: '攒拳怒目增气力',
    name: 'Punch slowly',
    cue: 'Fists at your waist in a wide stance. Push one fist slowly straight ahead, look hard at it, then draw it back.',
    keys: bothSides([
      { t: 0, pose: pose(fist, HORSE) },
      { t: 2.4, pose: pose({ left: { upper: [0.05, -0.2, 1], fore: [-0.08, 0.02, 1] }, right: fist }, HORSE) },
      { t: 4.2, pose: pose({ left: { upper: [0.05, -0.2, 1], fore: [-0.08, 0.02, 1] }, right: fist }, HORSE) },
      { t: 6, pose: pose(fist, HORSE) },
      { t: HALF, pose: pose(fist, HORSE) },
    ]),
    counts: { arms: 1, stance: 0.3 },
    lead: 'hand',
  },
  {
    id: 'heels',
    zh: '背后七颠百病消',
    name: 'Seven heel drops',
    cue: 'Feet together, arms by your sides. Rise onto your toes, then let your heels down gently. Seven times.',
    keys: Array.from({ length: 7 }, (_, i) => [
      { t: i * 2, pose: pose(hang, { stance: FEET_TOGETHER }) },
      { t: i * 2 + 0.8, pose: pose(hang, { stance: FEET_TOGETHER, heels: 1 }) },
      { t: i * 2 + 1.3, pose: pose(hang, { stance: FEET_TOGETHER, heels: 1 }) },
      { t: i * 2 + 1.65, pose: pose(hang, { stance: FEET_TOGETHER }) },
    ])
      .flat()
      .concat([{ t: LENGTH, pose: pose(hang, { stance: FEET_TOGETHER }) }]),
    counts: { arms: 0.2, heels: 1 },
    lead: 'head',
  },
];

const ease = (t: number): number => t * t * (3 - 2 * t);

/** The pose `t` seconds into a movement; before it and after it, its first and last. */
export function poseIn(m: Movement, t: number): BodyPose {
  const k = m.keys;
  if (t <= k[0].t) return k[0].pose;
  for (let i = 1; i < k.length; i++) if (t < k[i].t) return between(k[i - 1].pose, k[i].pose, ease((t - k[i - 1].t) / (k[i].t - k[i - 1].t)));
  return k[k.length - 1].pose;
}

/** the whole routine: a pause and a movement, eight times */
export const TOTAL = MOVEMENTS.length * (PAUSE + LENGTH);

/** Where the class is, `t` seconds after it began: which movement, and how far into it (below 0 in the pause before it). */
export function placeIn(t: number): { index: number; into: number } {
  const each = PAUSE + LENGTH;
  const index = Math.max(0, Math.min(MOVEMENTS.length - 1, Math.floor(t / each)));
  return { index, into: t - index * each - PAUSE };
}

/** The pose the instructor is showing `t` seconds after the class began. In a pause they move to where the next movement starts. */
export function routineAt(t: number): BodyPose {
  const { index, into } = placeIn(t);
  const m = MOVEMENTS[index];
  if (into >= 0) return poseIn(m, into);
  const from = index ? poseIn(MOVEMENTS[index - 1], LENGTH) : REST;
  return between(from, m.keys[0].pose, ease(Math.max(0, Math.min(1, (into + PAUSE) / (PAUSE * 0.8)))));
}

export const STANDING: BodyPose = REST;
