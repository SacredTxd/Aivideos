// A body pose as plain numbers: which way each arm points, how the trunk leans and turns, and how the legs
// stand. The instructor's movements, what the camera sees of the student, and the characters on the court are
// all written in it, so any one can be compared with, or drawn as, any other.
//
// The space is the person's own: x to their left, y up, z the way they face. Angles are in radians and lengths
// in metres, for a character 1.6 m tall.

export type V3 = readonly [number, number, number];

export interface BodyPose {
  /** the way each upper arm points, shoulder to elbow: [left, right], unit vectors */
  upper: [V3, V3];
  /** the way each forearm points, elbow to wrist: [left, right], unit vectors */
  fore: [V3, V3];
  /** trunk bent forwards */
  bend: number;
  /** trunk leaning sideways, positive to the person's left */
  side: number;
  /** chest turned, positive to the left */
  twist: number;
  /** head turned, positive to the left; and nodded, positive downwards */
  headYaw: number;
  headPitch: number;
  /** distance between the feet */
  stance: number;
  /** how far the hips have come down from standing tall */
  sink: number;
  /** heels off the ground: 0 flat, 1 right up on the toes */
  heels: number;
}

/** feet under the hips */
export const FEET_TOGETHER = 0.17;

export const unit = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Part of the way from one direction to another, always a unit vector. Straight opposites go round by the front. */
export function towards(a: V3, b: V3, t: number): V3 {
  const d = Math.max(-1, Math.min(1, dot(a, b)));
  if (d > 0.9995) return unit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  if (d < -0.98) {
    const mid = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2] + 1]);
    return t < 0.5 ? towards(a, mid, t * 2) : towards(mid, b, t * 2 - 1);
  }
  const w = Math.acos(d);
  const s = Math.sin(w);
  const p = Math.sin((1 - t) * w) / s;
  const q = Math.sin(t * w) / s;
  return unit([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]);
}

const flip = (v: V3): V3 => [-v[0], v[1], v[2]];

/** The same pose with left and right changed over. */
export function mirrored(p: BodyPose): BodyPose {
  return { ...p, upper: [flip(p.upper[1]), flip(p.upper[0])], fore: [flip(p.fore[1]), flip(p.fore[0])], side: -p.side, twist: -p.twist, headYaw: -p.headYaw };
}

const NUMBERS = ['bend', 'side', 'twist', 'headYaw', 'headPitch', 'stance', 'sink', 'heels'] as const;

/** A pose part of the way between two others: 0 is the first, 1 the second. */
export function between(a: BodyPose, b: BodyPose, t: number): BodyPose {
  const out = {
    upper: [towards(a.upper[0], b.upper[0], t), towards(a.upper[1], b.upper[1], t)],
    fore: [towards(a.fore[0], b.fore[0], t), towards(a.fore[1], b.fore[1], t)],
  } as unknown as BodyPose;
  for (const k of NUMBERS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/** An arm as seen from its own side: how far it points outwards, up and ahead. */
type Arm = V3;

/** A pose from arms given as [out, up, ahead], so that a left and a right arm that match are written alike. */
export function pose(arms: { upper: Arm; fore: Arm } | { left: { upper: Arm; fore: Arm }; right: { upper: Arm; fore: Arm } }, rest: Partial<Omit<BodyPose, 'upper' | 'fore'>> = {}): BodyPose {
  const left = 'left' in arms ? arms.left : arms;
  const right = 'right' in arms ? arms.right : arms;
  return {
    upper: [unit(left.upper), unit(flip(right.upper))],
    fore: [unit(left.fore), unit(flip(right.fore))],
    bend: 0,
    side: 0,
    twist: 0,
    headYaw: 0,
    headPitch: 0,
    stance: 0.34,
    sink: 0,
    heels: 0,
    ...rest,
  };
}

/** arms hanging by the sides, a little in front */
export const HANG: { upper: Arm; fore: Arm } = { upper: [0.14, -1, 0.02], fore: [0.08, -1, 0.12] };
export const STANDING_ARMS: { upper: [V3, V3]; fore: [V3, V3] } = pose(HANG);

/** Lengths of a character's arm and where the shoulder sits, for working out where the hands are. */
export const ARM = { upper: 0.262, fore: 0.3, shoulder: { x: 0.156, y: 1.29 }, waist: 0.95 } as const;

/**
 * Where a hand is, in the person's own space, with the feet at the origin. Side 0 is the left.
 * The trunk turns about the waist: it bends, then leans.
 */
export function handAt(p: BodyPose, side: 0 | 1): V3 {
  const s = side === 0 ? 1 : -1;
  const up = ARM.shoulder.y - ARM.waist;
  let x = s * ARM.shoulder.x;
  let y = up;
  let z = 0;
  // turn, bend, then lean the shoulder about the waist
  [x, z] = [x * Math.cos(p.twist) + z * Math.sin(p.twist), z * Math.cos(p.twist) - x * Math.sin(p.twist)];
  [y, z] = [y * Math.cos(p.bend) - z * Math.sin(p.bend), z * Math.cos(p.bend) + y * Math.sin(p.bend)];
  [x, y] = [x * Math.cos(p.side) + y * Math.sin(p.side), y * Math.cos(p.side) - x * Math.sin(p.side)];
  const u = p.upper[side];
  const f = p.fore[side];
  const rise = p.heels * HEEL_RISE - p.sink;
  return [x + u[0] * ARM.upper + f[0] * ARM.fore, ARM.waist + rise + y + u[1] * ARM.upper + f[1] * ARM.fore, z + u[2] * ARM.upper + f[2] * ARM.fore];
}

/** how far the body rises when the heels are right up */
export const HEEL_RISE = 0.075;

/** Where the middle of the head is, in the person's own space. */
export function headAt(p: BodyPose): V3 {
  const up = 1.5 - ARM.waist;
  const y = up * Math.cos(p.bend);
  return [y * Math.sin(p.side), ARM.waist + p.heels * HEEL_RISE - p.sink + y * Math.cos(p.side), up * Math.sin(p.bend)];
}
