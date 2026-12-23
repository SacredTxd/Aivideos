// When the roof of the Chinese medicine hall comes off, worked on plain numbers (tests/unit/tcm-roof.test.ts).
//
// It comes off as soon as the student steps in between the columns of the porch, and stays off all the while they
// are in the hall. It also comes off when the camera swings over the hall while the student stands outside, as it
// is between them then too. In a station's fixed view the camera is itself under the roof, which is then back on:
// the room looks whole, and nothing is hidden.
import { HALL } from './layout';

interface Point {
  x: number;
  y: number;
  z: number;
}

/** once off, the roof stays off until the student or the camera is this much further out, so it never flickers at the edge */
const SLACK = 0.6;
/** below this the camera is under the beams, where the roof hides nothing */
const BEAMS = 2.95;

const under = (p: Point, front: number, more: number): boolean => p.x > HALL.minX - more && p.x < front + more && p.z > HALL.minZ - more && p.z < HALL.maxZ + more;

/** Should the roof be off? `was` is the last answer, and `fixed` is true in a station's fixed view. */
export function underRoof(player: Point, camera: Point, was: boolean, fixed: boolean): boolean {
  const more = was ? SLACK : 0;
  const cameraIn = under(camera, HALL.roofs[0].front, more);
  if (fixed && cameraIn && camera.y < BEAMS) return false;
  return under(player, HALL.porch, more) || (cameraIn && camera.y > BEAMS - more);
}
