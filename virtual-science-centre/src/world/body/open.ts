// When the skin of the back comes off, worked on plain numbers (tests/unit/body.test.ts). It comes off as soon as
// the student steps through the lips or one of the two round doors, and stays off all the while they are inside. It
// also comes off when the camera gets under the skin while the student is outside (outside.ts mostly keeps it out).
import { MIDDLE } from './layout';
import { TRUNK, trunkAt, underSkin } from './rooms';
import { FLANK_DOOR, WAY_OUT } from './ways';

interface Point {
  x: number;
  y: number;
  z: number;
}

/** once off, it stays off until the student or the camera is this much further out, so that it never flickers at the edge */
const SLACK = 0.6;
/** the lips: inside from here on */
export const LIPS = 46.0;

/** Is the student inside the body, or in one of its doorways? */
export function within(p: Point, more = 0): boolean {
  const [b, v] = [p.x - MIDDLE, -p.z];
  if (Math.abs(b) < 5.8 + more && v > LIPS - more && v < 57) return Math.abs(b) < 3.4 + more || v > 53 || underSkin(b, 0.8, v, more);
  if (v > TRUNK.from && v < TRUNK.to && Math.abs(b) < trunkAt(v, 1) + more) return true;
  if (b > 0 && b < FLANK_DOOR.b + 1.9 + more && Math.abs(v - FLANK_DOOR.v) < FLANK_DOOR.r + more) return true;
  return Math.abs(b) < WAY_OUT.r + more && v > 97 && v < WAY_OUT.v + 1.4 + more;
}

/** Should the skin be off? `was` is the last answer, and `fixed` is true in a station's fixed view. */
export function opened(player: Point, camera: Point, was: boolean, fixed: boolean): boolean {
  const more = was ? SLACK : 0;
  if (within(player, more)) return true;
  // the camera of a station outside may stand close to the skin, but looks away from it
  if (fixed) return false;
  return underSkin(camera.x - MIDDLE, camera.y, -camera.z, more);
}
