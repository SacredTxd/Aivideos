// From the joints the tracker finds to the plain numbers the class is judged on, and back to a pose the student's
// own character can hold. The tracker's picture is not mirrored, so for someone facing the camera their left is
// on the picture's right: x already runs to their left, and only y and z change sign.
import { ARM, FEET_TOGETHER, HEEL_RISE, STANDING_ARMS, towards, unit, type BodyPose, type V3 } from './body';
import { PER_JOINT } from './messages';

/** the tracker's joint numbers, left first */
const JOINT = { nose: 0, ear: [7, 8], shoulder: [11, 12], elbow: [13, 14], wrist: [15, 16], hip: [23, 24], ankle: [27, 28] } as const;
const other = (pair: readonly [number, number]): [number, number] => [pair[1], pair[0]];
const TURNED = { nose: 0, ear: other(JOINT.ear), shoulder: other(JOINT.shoulder), elbow: other(JOINT.elbow), wrist: other(JOINT.wrist), hip: other(JOINT.hip), ankle: other(JOINT.ankle) };
/** a joint seen less surely than this is not used */
const SURE = 0.5;
/** how far the nose moves across for a head turned right round to the side, in shoulder widths: from between the shoulders, and from between the ears */
export const NOSE_SHOULDERS = 0.25;
export const NOSE_EARS = 0.145;

const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

/** What a pose looks like to the judge. Directions are unit vectors in the person's own space: x left, y up, z ahead. */
export interface Shape {
  upper: [V3 | null, V3 | null];
  fore: [V3 | null, V3 | null];
  /** metres of the picture below the shoulders: a hand further down than this cannot be seen */
  below: number;
  /** hips to shoulders */
  trunk: V3 | null;
  /** the hips are out of the picture: the trunk is then only known from the slope of the shoulders, and says nothing of a bend forwards */
  flat: boolean;
  /** which way the face points, positive to the left */
  yaw: number | null;
  /** feet apart, in shoulder widths; null when the feet are out of the picture */
  stance: number | null;
  /** height of the head and shoulders in metres, from any fixed level */
  height: number | null;
}

/** The shape of a pose that is known exactly, such as the leader's. */
export function shapeOf(p: BodyPose): Shape {
  return {
    upper: p.upper,
    fore: p.fore,
    below: Infinity,
    trunk: unit([Math.cos(p.bend) * Math.sin(p.side), Math.cos(p.bend) * Math.cos(p.side), Math.sin(p.bend)]),
    flat: false,
    yaw: p.headYaw + p.twist,
    stance: p.stance / (2 * ARM.shoulder.x),
    height: p.heels * HEEL_RISE - p.sink,
  };
}

/** Which way the camera is tipped, worked out while the student stands straight: 0 is level. */
export type Tilt = number;

/**
 * What the camera sees of the student, or null when there is nobody to be seen. `aspect` is the picture's width
 * over its height; `tilt` straightens a picture taken from above or below.
 */
export function measure(joints: Float32Array | null, aspect: number, tilt: Tilt = 0): Shape | null {
  if (!joints) return null;
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const at = (i: number): V3 => {
    const o = i * PER_JOINT;
    const y = -joints[o + 1];
    const z = -joints[o + 2];
    return [joints[o], y * c - z * s, z * c + y * s];
  };
  const picture = (i: number): [number, number] => [joints[i * PER_JOINT + 3] * aspect, joints[i * PER_JOINT + 4]];
  const seen = (i: number): boolean => {
    const o = i * PER_JOINT;
    return joints[o + 5] >= SURE && joints[o + 3] > -0.02 && joints[o + 3] < 1.02 && joints[o + 4] > -0.02 && joints[o + 4] < 1.02;
  };
  if (!seen(JOINT.shoulder[0]) || !seen(JOINT.shoulder[1])) return null;
  // Everyone in the class faces the camera, so their left is on the picture's right. A face turned well away can make
  // the tracker take a front for a back and name the two sides the wrong way round: they are then changed over.
  const J = picture(JOINT.shoulder[0])[0] >= picture(JOINT.shoulder[1])[0] ? JOINT : TURNED;
  const [ls, rs] = J.shoulder;
  const line = (a: number, b: number): V3 | null => {
    if (!seen(a) || !seen(b)) return null;
    const [p, q] = [at(a), at(b)];
    return unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  };
  const middle = (pair: readonly [number, number]): V3 => {
    const [p, q] = [at(pair[0]), at(pair[1])];
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  };
  const shoulders = middle(J.shoulder);
  let trunk: V3 | null;
  const flat = !(seen(J.hip[0]) && seen(J.hip[1]));
  if (flat) {
    const [l, r] = [at(ls), at(rs)];
    const lean = -Math.atan2(l[1] - r[1], Math.max(0.05, l[0] - r[0]));
    trunk = [Math.sin(lean), Math.cos(lean), 0];
  } else {
    const hips = middle(J.hip);
    trunk = unit([shoulders[0] - hips[0], shoulders[1] - hips[1], shoulders[2] - hips[2]]);
  }
  // how wide the shoulders are, in metres and in the picture: that gives the picture its scale
  const [a, b] = [at(ls), at(rs)];
  const wide = Math.max(0.2, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  const [pa, pb] = [picture(ls), picture(rs)];
  const inPicture = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
  const across = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const scale = inPicture > 0.01 ? across / inPicture : 0;
  // The tracker's own depths make any turn of the head look like a full one, so the turn is read from the picture:
  // how far the nose has moved across from between the shoulders, and from between the ears.
  let yaw: number | null = null;
  if (seen(J.nose) && inPicture > 0.01) {
    // measured along the line of the shoulders, so that leaning over is not taken for turning
    const along = (i: number): number => (picture(i)[0] * (pa[0] - pb[0]) + picture(i)[1] * (pa[1] - pb[1])) / inPicture ** 2;
    const nose = along(J.nose);
    const turn = ((nose - (along(ls) + along(rs)) / 2) / NOSE_SHOULDERS + (nose - (along(J.ear[0]) + along(J.ear[1])) / 2) / NOSE_EARS) / 2;
    yaw = Math.asin(clamp(turn, -1, 1));
  }
  let stance: number | null = null;
  if (seen(J.ankle[0]) && seen(J.ankle[1])) stance = Math.abs(at(J.ankle[0])[0] - at(J.ankle[1])[0]) / wide;
  const top = seen(J.nose) ? (pa[1] + pb[1] + picture(J.nose)[1]) / 3 : null;
  return {
    upper: [line(ls, J.elbow[0]), line(rs, J.elbow[1])],
    fore: [line(J.elbow[0], J.wrist[0]), line(J.elbow[1], J.wrist[1])],
    below: scale ? (1 - (pa[1] + pb[1]) / 2) * scale : Infinity,
    trunk,
    flat,
    yaw,
    stance,
    height: top === null || !scale ? null : -top * scale,
  };
}

/** How far the picture is tipped, from someone standing straight in it. */
export function tiltOf(joints: Float32Array | null): Tilt | null {
  const m = measure(joints, 1);
  if (!m?.trunk || m.flat) return null;
  const t = -Math.atan2(m.trunk[2], m.trunk[1]);
  return Math.abs(t) < 0.6 ? t : null;
}

/** A pose for the student's character from what is seen. What is out of the picture rests. `lift` is how far the heels are up, 0 to 1. */
export function poseFrom(m: Shape, lift = 0): BodyPose {
  const t = m.trunk ?? [0, 1, 0];
  const stance = m.stance === null ? 0.34 : clamp(m.stance * 2 * ARM.shoulder.x, FEET_TOGETHER, 1.05);
  return {
    upper: [m.upper[0] ?? STANDING_ARMS.upper[0], m.upper[1] ?? STANDING_ARMS.upper[1]],
    fore: [m.fore[0] ?? STANDING_ARMS.fore[0], m.fore[1] ?? STANDING_ARMS.fore[1]],
    // someone standing up straight is seen a degree or two out: small leans are left out
    bend: soft(Math.asin(clamp(t[2], -0.3, 1)), 0.12),
    side: soft(Math.atan2(t[0], Math.max(0.2, t[1])), 0.06),
    twist: 0,
    headYaw: clamp(m.yaw ?? 0, -1.3, 1.3),
    headPitch: 0,
    stance,
    sink: 0.17 * clamp((stance - 0.45) / 0.5, 0, 1),
    heels: clamp(lift, 0, 1),
  };
}

const soft = (x: number, dead: number): number => (Math.abs(x) < dead ? 0 : x - Math.sign(x) * dead);

/** Follow a target pose smoothly: `k` is how much of the way to go this frame. */
export function follow(now: BodyPose, to: BodyPose, k: number): BodyPose {
  const mix = (a: number, b: number): number => a + (b - a) * k;
  return {
    upper: [towards(now.upper[0], to.upper[0], k), towards(now.upper[1], to.upper[1], k)],
    fore: [towards(now.fore[0], to.fore[0], k), towards(now.fore[1], to.fore[1], k)],
    bend: mix(now.bend, to.bend),
    side: mix(now.side, to.side),
    twist: mix(now.twist, to.twist),
    headYaw: mix(now.headYaw, to.headYaw),
    headPitch: mix(now.headPitch, to.headPitch),
    stance: mix(now.stance, to.stance),
    sink: mix(now.sink, to.sink),
    heels: mix(now.heels, to.heels),
  };
}
