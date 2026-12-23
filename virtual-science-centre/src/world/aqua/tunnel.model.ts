// The line of the glass tunnel, in plain numbers: where its middle runs, how deep its floor is, and how far a point is
// from its glass. The building, the swim paths and the tests all read it from here, so none can drift from the others.
import { TUNNEL as T, WHALE } from './layout';

const Q = (Math.PI / 2) * T.radius;
/** lengths of the five pieces: west, a bend to the north, north, a bend to the west, west */
const A = T.startX - (T.midX + T.radius);
const B = Q;
const C = T.startZ - T.radius - (T.endZ + T.radius);
const D = Q;
const E = T.midX - T.radius - T.endX;
/** the whole length of the middle line, in metres */
export const TUNNEL_LENGTH = A + B + C + D + E;
/** the floor drops evenly between a level landing at each end */
export const TUNNEL_SLOPE = -WHALE.floor / (TUNNEL_LENGTH - 2 * T.level);

export interface TunnelPoint {
  x: number;
  y: number;
  z: number;
  /** the way the tunnel runs here, as a unit vector on the map (downhill) */
  dx: number;
  dz: number;
}

const floorAt = (s: number): number => Math.max(WHALE.floor, 0 - Math.max(0, s - T.level) * TUNNEL_SLOPE);

/** The middle of the tunnel's floor, s metres from the gallery. */
export function tunnelAt(s: number, out: TunnelPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0 }): TunnelPoint {
  out.y = floorAt(s);
  if (s <= A) {
    out.x = T.startX - s;
    out.z = T.startZ;
    out.dx = -1;
    out.dz = 0;
    return out;
  }
  s -= A;
  if (s <= B) {
    // round a centre due north of the end of the first piece
    const a = s / T.radius;
    out.x = T.midX + T.radius - Math.sin(a) * T.radius;
    out.z = T.startZ - T.radius + Math.cos(a) * T.radius;
    out.dx = -Math.cos(a);
    out.dz = -Math.sin(a);
    return out;
  }
  s -= B;
  if (s <= C) {
    out.x = T.midX;
    out.z = T.startZ - T.radius - s;
    out.dx = 0;
    out.dz = -1;
    return out;
  }
  s -= C;
  if (s <= D) {
    // round a centre due west of the end of the straight
    const a = s / T.radius;
    out.x = T.midX - T.radius + Math.cos(a) * T.radius;
    out.z = T.endZ + T.radius - Math.sin(a) * T.radius;
    out.dx = -Math.sin(a);
    out.dz = -Math.cos(a);
    return out;
  }
  s -= D;
  out.x = T.midX - T.radius - s;
  out.z = T.endZ;
  out.dx = -1;
  out.dz = 0;
  return out;
}

/** the arch: straight sides up to here above the floor, then a half circle. Its outside is this much further out than its inside. */
export const SPRING = T.crown - T.half;
export const GLASS = 0.12;

const p: TunnelPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
/** The nearest point of the middle line to (x, z): its distance along the line and how far away it is on the map. */
export function nearestOnTunnel(x: number, z: number): { s: number; off: number } {
  let best = Infinity;
  let at = 0;
  for (let s = 0; s <= TUNNEL_LENGTH; s += 0.4) {
    tunnelAt(s, p);
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) {
      best = d;
      at = s;
    }
  }
  return { s: at, off: Math.sqrt(best) };
}

/** How far a point is from the outside of the tunnel's glass, in metres; negative inside it. (Below the arch's spring line the tunnel is taken to stand on a solid foot down to the tank's floor.) */
export function outsideTunnel(x: number, y: number, z: number): number {
  const { s, off } = nearestOnTunnel(x, z);
  tunnelAt(s, p);
  const r = T.half + GLASS;
  const spring = p.y + SPRING;
  return y <= spring ? off - r : Math.hypot(off, y - spring) - r;
}

/** Is the point on the map in the tunnel, and how deep is the floor there? Null outside it. */
export function tunnelFloor(x: number, z: number): number | null {
  const { s, off } = nearestOnTunnel(x, z);
  if (off > T.half + 0.3) return null;
  return tunnelAt(s, p).y;
}
