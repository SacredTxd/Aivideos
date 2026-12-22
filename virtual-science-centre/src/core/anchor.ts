// Where exhibits stand. Plain numbers only, so station data files can use them without loading the 3D code.
import type { Anchor } from './types';

/** How far in front of an exhibit its ring lies, unless the anchor says otherwise. */
export const RING_AHEAD = 2.6;

/** A point in an exhibit's own space (x sideways, z towards the visitor), as a world position. */
export function fromAnchor(a: Anchor, x: number, y: number, z: number): [number, number, number] {
  const c = Math.cos(a.yaw);
  const s = Math.sin(a.yaw);
  return [a.x + x * c + z * s, a.y + y, a.z - x * s + z * c];
}

/** World position of the ring of the station whose exhibit stands at this anchor: use it as the station's `position`. */
export function ringOf(a: Anchor): [number, number, number] {
  const [dx, dz] = a.ring ?? [0, RING_AHEAD];
  const p = fromAnchor(a, dx, 0, dz);
  return [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000, Math.round(p[2] * 1000) / 1000];
}
