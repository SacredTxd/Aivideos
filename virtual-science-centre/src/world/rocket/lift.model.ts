// The gates of the gantry's lift as plain rules: whom they hold back, and where to. Numbers only, tested on their own.
//
// The collision mesh never moves, so a gate cannot be a wall: instead a student who steps where they must not is put
// back a step. Such a rule must say where it ends on every side. The shaft's once had no limit to the west, and the
// oceanarium's tunnel, 56 m away on the same line, runs lower than the ground: whoever walked down it was put into the
// launch pad's floor.
import { GANTRY as G, ROCKET } from './layout';

const L = G.lift;
/** the shaft: the lift's bay in the west half of the tower */
export const SHAFT = { minX: L.x - L.half - 0.1, maxX: L.x + L.half, minZ: L.z - L.half - 0.1, maxZ: L.z + L.half + 0.1 } as const;
/** where the car's floor is at each end of its travel */
export const LOW = 0.05;
export const HIGH: number = G.level;

/** a body's breadth outside the shaft's doorway: where someone who steps into the empty shaft is put back to */
const DOOR = SHAFT.maxX + 0.32;
/** the last step on the access arm while the rocket is away */
const LAST = G.arm.maxX - 0.6;

/** The x a student is put back to by a gate, or null while no gate holds them. */
export function heldAt(p: { x: number; y: number; z: number }, car: { y: number; moving: boolean }, rocketHome: boolean): number | null {
  // the gates at the landings: nobody steps into the shaft while the car is away or moving
  // (whoever jumps in the standing car is still in it)
  const over = p.y - car.y;
  const here = over > -0.6 && over < 1.5 && !car.moving;
  const inShaft = p.x > SHAFT.minX && p.x < DOOR && p.z > SHAFT.minZ && p.z < SHAFT.maxZ;
  const atLanding = (p.y > -0.6 && p.y < 3) || Math.abs(p.y - HIGH) < 3;
  if (!here && inShaft && atLanding) return DOOR;
  // and nobody walks off the end of the arm while the rocket is away
  const onArm = p.x > LAST && p.x < G.arm.maxX + 1.5 && Math.abs(p.z - ROCKET.z) < G.arm.halfWidth + 0.5 && Math.abs(p.y - HIGH) < 2;
  return !rocketHome && onArm ? LAST : null;
}
