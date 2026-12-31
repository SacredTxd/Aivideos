// How a person's feet go at each speed: a walk up to about 2 m/s, where one foot is always down, a light jog and a run,
// where both are off the ground between steps. Figures are for a student with legs 0.835 m long, and follow what gait
// studies give for people: how long a foot stays down, how far the heel comes up, how much the hips rise and sink.
import { clamp, lerp, smooth } from '../../core/math';
import { BALL } from './rig';

export interface Gait {
  /** speed in m/s */
  v: number;
  /** full cycles (two steps) a second */
  cadence: number;
  /** share of the cycle a foot is down: over a half in a walk, under a half in a run */
  stance: number;
  /** share of the ground a planted foot covers that lies ahead of the hip */
  front: number;
  /** pitch of the foot as it lands (toes up is negative) and as it leaves the ground */
  strike: number;
  toeOff: number;
  /** how high the ankle rises in the swing, in metres above the line from take-off to landing */
  lift: number;
  /** how much further the toes point down behind, early in the swing */
  kick: number;
  /** the hips: lower than standing by this much on average, and up and down by this much twice a cycle */
  drop: number;
  bob: number;
  /** the hips turn with the leading leg, tip towards the leg in the air, and move over the leg that stands */
  turn: number;
  tip: number;
  sway: number;
  /** each foot lands this much nearer the middle than its hip */
  narrow: number;
  /** the shoulders turn the other way */
  chest: number;
  lean: number;
  /** the upper arm swings this far each way; the elbow is bent by `elbow`, and by up to `fold` more in front */
  arm: number;
  elbow: number;
  fold: number;
  /** the forearms point in towards the middle, and the fingers curl */
  inward: number;
  curl: number;
}

const GAITS: Gait[] = [
  { v: 0.35, cadence: 0.72, stance: 0.66, front: 0.44, strike: -0.12, toeOff: 0.5, lift: 0.02, kick: 0, drop: 0.009, bob: 0.005, turn: 0.04, tip: 0.02, sway: 0.016, narrow: 0.02, chest: 0.05, lean: 0.01, arm: 0.12, elbow: 0.2, fold: 0.05, inward: 0.06, curl: 0.55 },
  { v: 1.1, cadence: 1.0, stance: 0.615, front: 0.425, strike: -0.3, toeOff: 0.98, lift: 0.035, kick: 0, drop: 0.021, bob: 0.013, turn: 0.1, tip: 0.068, sway: 0.026, narrow: 0.034, chest: 0.2, lean: 0.025, arm: 0.34, elbow: 0.22, fold: 0.24, inward: 0.1, curl: 0.6 },
  { v: 1.9, cadence: 1.36, stance: 0.565, front: 0.42, strike: -0.4, toeOff: 1.08, lift: 0.055, kick: 0.05, drop: 0.036, bob: 0.02, turn: 0.15, tip: 0.085, sway: 0.024, narrow: 0.042, chest: 0.3, lean: 0.055, arm: 0.52, elbow: 0.32, fold: 0.44, inward: 0.18, curl: 0.7 },
  { v: 2.6, cadence: 1.42, stance: 0.42, front: 0.4, strike: -0.2, toeOff: 1.05, lift: 0.13, kick: 0.2, drop: 0.046, bob: 0.028, turn: 0.15, tip: 0.065, sway: 0.013, narrow: 0.05, chest: 0.32, lean: 0.08, arm: 0.48, elbow: 1.0, fold: 0.34, inward: 0.34, curl: 0.95 },
  { v: 3.5, cadence: 1.45, stance: 0.32, front: 0.38, strike: -0.14, toeOff: 1.05, lift: 0.2, kick: 0.3, drop: 0.05, bob: 0.036, turn: 0.16, tip: 0.06, sway: 0.012, narrow: 0.056, chest: 0.35, lean: 0.11, arm: 0.54, elbow: 1.3, fold: 0.3, inward: 0.44, curl: 1.15 },
  { v: 5.6, cadence: 1.7, stance: 0.225, front: 0.36, strike: -0.06, toeOff: 1.1, lift: 0.31, kick: 0.45, drop: 0.062, bob: 0.034, turn: 0.2, tip: 0.04, sway: 0.006, narrow: 0.062, chest: 0.42, lean: 0.17, arm: 0.84, elbow: 1.45, fold: 0.32, inward: 0.4, curl: 1.3 },
  { v: 9, cadence: 2.2, stance: 0.18, front: 0.35, strike: -0.03, toeOff: 1.12, lift: 0.36, kick: 0.5, drop: 0.066, bob: 0.032, turn: 0.22, tip: 0.035, sway: 0.004, narrow: 0.064, chest: 0.46, lean: 0.24, arm: 1.0, elbow: 1.5, fold: 0.34, inward: 0.38, curl: 1.35 },
];
const KEYS = Object.keys(GAITS[0]) as (keyof Gait)[];

export const newGait = (): Gait => ({ ...GAITS[0] });

/** The figures at a speed, between those of the table. */
export function gaitAt(v: number, out: Gait): Gait {
  let i = 1;
  while (i < GAITS.length - 1 && v > GAITS[i].v) i++;
  const [a, b] = [GAITS[i - 1], GAITS[i]];
  const t = clamp((v - a.v) / (b.v - a.v), 0, 1);
  for (const key of KEYS) out[key] = lerp(a[key], b[key], t);
  return out;
}

/** metres a whole cycle covers at this speed */
export const strideOf = (speed: number, g: Gait): number => Math.max(0.3, speed / g.cadence);
/** where a foot lands, and where it leaves the ground, ahead of the hip */
export const landing = (g: Gait, stride: number): number => g.stance * stride * g.front;
export const leaving = (g: Gait, stride: number): number => g.stance * stride * (g.front - 1);

/** One foot, seen from the side: the ankle ahead of the hip and above the ground, the pitch of the sole (toes down is
 * positive) and the bend at the ball of the foot (toes up is negative). */
export interface FootPose {
  z: number;
  y: number;
  pitch: number;
  toe: number;
}

const HEEL = 0.05;
/** the tip of the shoe, ahead of the ankle */
const TIP = 0.165;

/** The ankle of a foot that stands at `z` (the spot under the ankle when the sole is flat): with the heel up it turns
 * about the ball, with the toes up about the heel. */
export function stand(z: number, pitch: number, ankle: number, k: number, out: FootPose): FootPose {
  if (pitch >= 0) {
    const ball = BALL * k;
    out.z = z + ball + ankle * Math.sin(pitch) - ball * Math.cos(pitch);
    out.y = ankle * Math.cos(pitch) + ball * Math.sin(pitch);
    out.toe = -pitch;
  } else {
    const heel = HEEL * k;
    out.z = z - heel + ankle * Math.sin(pitch) + heel * Math.cos(pitch);
    out.y = ankle * Math.cos(pitch) - heel * Math.sin(pitch);
    out.toe = 0;
  }
  out.pitch = pitch;
  return out;
}

/** The pitch of a foot on the ground, u of the way through its stance: it rolls down off the heel, lies flat, and the heel comes up faster and faster. */
export function roll(u: number, g: Gait): number {
  // a runner's heel comes up sooner and more evenly than a walker's
  const off = 0.46 - 0.25 * g.kick;
  return g.strike * (1 - smooth(0, 0.17, u)) + g.toeOff * (Math.max(0, u - off) / (1 - off)) ** (1.8 - 0.8 * g.kick);
}

/**
 * A foot in the air, u of the way from where it left the ground (`from`) to where it will land (`to`). It leaves and
 * arrives moving back with the ground (a runner's foot not quite as fast), so it neither drags nor skids; `ground` is
 * how far the ground runs back meanwhile.
 */
export function swing(u: number, from: FootPose, to: FootPose, ground: number, g: Gait, ankle: number, k: number, out: FootPose): FootPose {
  const u2 = u * u;
  const u3 = u2 * u;
  const e = 3 * u2 - 2 * u3;
  out.z = from.z + (to.z - from.z) * e - ground * (0.5 * (u3 - 2 * u2 + u) + (1 - 1.5 * g.kick) * (u3 - u2));
  // the heel goes on rising for a moment, then the toes are drawn up again well before the heel lands
  const p = Math.min(1, u / 0.84);
  const p2 = p * p;
  const p3 = p2 * p;
  out.pitch = lerp(from.pitch, to.pitch, 3 * p2 - 2 * p3) + (1.1 + 3.4 * g.kick) * (p3 - 2 * p2 + p);
  // highest early on, as the knee folds, and low again by the time the shin swings out in front (the shape is 1 at its peak)
  const y = lerp(from.y, to.y, e) + g.lift * k * 7.27 * u * (1 - u) ** 2.2;
  out.toe = from.toe * (1 - smooth(0, 0.4, u));
  // whatever the pitch, no part of the sole goes into the ground
  const front = lerp(BALL, TIP, smooth(0, 0.4, u)) * k;
  const low = ankle * Math.cos(out.pitch) + (out.pitch > 0 ? front : -HEEL * k) * Math.sin(out.pitch);
  out.y = Math.max(y, low + 0.012 * k * Math.sin(Math.PI * u));
  return out;
}
