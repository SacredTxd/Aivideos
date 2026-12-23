// A made-up person for the pose tests: the joints the tracker would report for someone holding a pose in front of a camera.
import { ARM, handAt, headAt, HEEL_RISE, type BodyPose, type V3 } from '../../../src/pose/body';
import { NOSE_EARS, NOSE_SHOULDERS } from '../../../src/pose/measure';
import { PER_JOINT } from '../../../src/pose/messages';

export interface Camera {
  aspect: number;
  /** metres of the scene from the top of the picture to the bottom */
  tall: number;
  /** height of the picture's middle above the floor */
  middle: number;
  /** tipped upwards by this much, in radians */
  tilt?: number;
  /** wobble of each joint, in metres */
  noise?: number;
}
export const WHOLE: Camera = { aspect: 16 / 9, tall: 2.4, middle: 1.05 };
/** a laptop on a desk: only the head, shoulders and arms are in the picture */
export const DESK: Camera = { aspect: 16 / 9, tall: 1.5, middle: 1.6 };

let seed = 1;
const wobble = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;

export function jointsOf(p: BodyPose, cam: Camera = WHOLE): Float32Array {
  const out = new Float32Array(33 * PER_JOINT);
  const rise = p.heels * HEEL_RISE - p.sink;
  const points: Record<number, V3> = {};
  for (const side of [0, 1] as const) {
    const s = side === 0 ? 1 : -1;
    const wrist = handAt(p, side);
    const elbow = wrist.map((v, i) => v - p.fore[side][i] * ARM.fore) as unknown as V3;
    points[15 + side] = wrist;
    points[13 + side] = elbow;
    points[11 + side] = elbow.map((v, i) => v - p.upper[side][i] * ARM.upper) as unknown as V3;
    points[23 + side] = [s * 0.09, ARM.waist + rise, 0];
    points[25 + side] = [(s * p.stance) / 2, 0.5 + rise / 2, 0.1];
    points[27 + side] = [(s * p.stance) / 2, 0.08, 0];
  }
  const head = headAt(p);
  const yaw = p.headYaw + p.twist;
  const wide = 2 * ARM.shoulder.x * Math.sin(yaw);
  const ears = head[0] + (NOSE_SHOULDERS - NOSE_EARS) * wide;
  points[0] = [head[0] + NOSE_SHOULDERS * wide, head[1], head[2] + 0.1 * Math.cos(yaw)];
  points[7] = [ears + 0.07 * Math.cos(yaw), head[1], head[2] - 0.07 * Math.sin(yaw)];
  points[8] = [ears - 0.07 * Math.cos(yaw), head[1], head[2] + 0.07 * Math.sin(yaw)];
  const [c, s] = [Math.cos(cam.tilt ?? 0), Math.sin(cam.tilt ?? 0)];
  const hipY = ARM.waist + rise;
  for (const [i, v] of Object.entries(points)) {
    const n = (cam.noise ?? 0) * 1;
    const x = v[0] + n * wobble();
    const y0 = v[1] + n * wobble();
    const z0 = v[2] + 2 * n * wobble();
    // the camera is tipped: turn the world about x the other way
    const y = (y0 - hipY) * c + z0 * s;
    const z = z0 * c - (y0 - hipY) * s;
    const px = 0.5 + x / (cam.tall * cam.aspect);
    const py = 0.5 - (y0 - cam.middle) / cam.tall;
    const inside = px > 0 && px < 1 && py > 0 && py < 1;
    out.set([x, -y, -z, px, py, inside ? 0.95 : 0.1], Number(i) * PER_JOINT);
  }
  return out;
}
