// Sight lines between the parts of the museum, worked on the map. The museum is one connected place, so
// nothing is ever loaded or unloaded; but a part that cannot be seen need not be drawn. Two cases are cheap
// to decide and save most of the work:
//   - from inside a closed building, only what lies beyond its doorways can be seen;
//   - from outside, a closed building hides whatever stands wholly behind it and below its roof line.
// Everything here is pure geometry with no three.js, so it is tested on its own (tests/unit/sight.test.ts).
import type { Door, Solid } from '../core/types';

export type { Door, Solid };

/** Something that may be hidden: a box on the map and the height of its tallest point. */
export interface Extent {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface Eye {
  x: number;
  y: number;
  z: number;
}

/** How much wider than its opening a doorway is taken to be, each side, so nothing at its edge is cut too soon. */
const DOOR_SLACK = 0.8;
/** How much of a building's walls and roof are not counted on to hide things, so a near miss still draws. */
const WALL_SLACK = 0.4;
/** The same for the line of the roof: the camera behind a student hangs at 3.05 m, and a wall of 3.35 m does hide what is lower. */
const ROOF_SLACK = 0.2;
const SAMPLES = 16;

export const insideSolid = (s: Solid, e: Eye): boolean => e.x > s.minX && e.x < s.maxX && e.z > s.minZ && e.z < s.maxZ && e.y < s.height + 1;

const cross = (ax: number, az: number, bx: number, bz: number): number => ax * bz - az * bx;

/**
 * Where a ray on the map, from (ox, oz) along (dx, dz), is inside a box: the distances at which it enters
 * and leaves, or null if it misses the box or the box is behind it.
 */
export function through(box: { minX: number; maxX: number; minZ: number; maxZ: number }, ox: number, oz: number, dx: number, dz: number): [number, number] | null {
  let t0 = 0;
  let t1 = Infinity;
  for (const [o, d, lo, hi] of [
    [ox, dx, box.minX, box.maxX],
    [oz, dz, box.minZ, box.maxZ],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return null;
      continue;
    }
    const a = (lo - o) / d;
    const b = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return null;
  }
  return [t0, t1];
}

/** True if any of a box on the map lies in the wedge seen from the eye through one doorway. */
function throughDoor(d: Door, e: Eye, box: Extent): boolean {
  // widen the opening along its own line
  const lx = d.bx - d.ax;
  const lz = d.bz - d.az;
  const len = Math.hypot(lx, lz) || 1;
  const ux = (lx / len) * DOOR_SLACK;
  const uz = (lz / len) * DOOR_SLACK;
  let ax = d.ax - ux - e.x;
  let az = d.az - uz - e.z;
  let bx = d.bx + ux - e.x;
  let bz = d.bz + uz - e.z;
  const turn = cross(ax, az, bx, bz);
  // standing in the doorway itself, or in line with it: everything on its far side may be in view
  if (Math.abs(turn) < 0.05) return true;
  if (turn < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
  // inside the box already
  if (e.x >= box.minX && e.x <= box.maxX && e.z >= box.minZ && e.z <= box.maxZ) return true;
  // a corner of the box inside the wedge…
  for (const cx of [box.minX, box.maxX]) {
    for (const cz of [box.minZ, box.maxZ]) {
      const px = cx - e.x;
      const pz = cz - e.z;
      if (cross(ax, az, px, pz) >= 0 && cross(px, pz, bx, bz) >= 0) return true;
    }
  }
  // …or an edge of the wedge crossing the box
  return through(box, e.x, e.z, ax, az) !== null || through(box, e.x, e.z, bx, bz) !== null;
}

/** From inside a closed building: can any of the box be seen through one of its doorways? */
export const seenThroughDoors = (s: Solid, e: Eye, box: Extent): boolean => s.doors.some((d) => throughDoor(d, e, box));

/** The doorways of a closed building that open towards an eye outside it and lie within `reach` metres of it. */
export const opensTo = (s: Solid, e: Eye, reach: number): Door[] =>
  insideSolid(s, e)
    ? []
    : s.doors.filter((d) => {
        const [lx, lz] = [d.bx - d.ax, d.bz - d.az];
        const [mx, mz] = [(d.ax + d.bx) / 2, (d.az + d.bz) / 2];
        // the eye and the middle of the building lie on opposite sides of the doorway's line
        const eye = cross(lx, lz, e.x - mx, e.z - mz);
        const middle = cross(lx, lz, (s.minX + s.maxX) / 2 - mx, (s.minZ + s.maxZ) / 2 - mz);
        if (eye * middle >= 0) return false;
        const k = Math.max(0, Math.min(1, ((e.x - d.ax) * lx + (e.z - d.az) * lz) / (lx * lx + lz * lz || 1)));
        return Math.hypot(e.x - d.ax - lx * k, e.z - d.az - lz * k) <= reach;
      });

/**
 * From outside a closed building: is the whole of the box behind it and below the line of its roof? Sight
 * lines are tried at even steps of bearing across the box; each must enter the building's walls before it
 * reaches the box, and the top of the box must not show over the wall it enters by.
 */
export function hiddenBehind(s: Solid, e: Eye, box: Extent): boolean {
  if (s.doors.length > 1) return false; // a line may go in by one doorway and out by another
  if (e.y >= s.height - ROOF_SLACK) return false; // looking over the roof
  if (e.x >= s.minX && e.x <= s.maxX && e.z >= s.minZ && e.z <= s.maxZ) return false; // inside: the doorways decide
  if (e.x >= box.minX && e.x <= box.maxX && e.z >= box.minZ && e.z <= box.maxZ) return false; // standing in it
  const wall = { minX: s.minX + WALL_SLACK, maxX: s.maxX - WALL_SLACK, minZ: s.minZ + WALL_SLACK, maxZ: s.maxZ - WALL_SLACK };
  if (wall.minX >= wall.maxX || wall.minZ >= wall.maxZ) return false;
  // the spread of bearings the box takes up, measured from the bearing of its middle so that it never straddles ±180°
  const mid = Math.atan2((box.minX + box.maxX) / 2 - e.x, (box.minZ + box.maxZ) / 2 - e.z);
  let lo = Infinity;
  let hi = -Infinity;
  for (const cx of [box.minX, box.maxX]) {
    for (const cz of [box.minZ, box.maxZ]) {
      let a = Math.atan2(cx - e.x, cz - e.z) - mid;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      lo = Math.min(lo, a);
      hi = Math.max(hi, a);
    }
  }
  if (hi - lo >= Math.PI) return false; // it wraps round the eye
  for (let i = 0; i <= SAMPLES; i++) {
    const bearing = mid + lo + ((hi - lo) * i) / SAMPLES;
    const dx = Math.sin(bearing);
    const dz = Math.cos(bearing);
    const far = through(box, e.x, e.z, dx, dz);
    if (!far) continue; // this line only grazes a corner of the box: nothing of it to see here
    const near = through(wall, e.x, e.z, dx, dz);
    if (!near || near[0] <= 0 || near[0] >= far[0]) return false; // the line misses the building, or reaches the box first
    // the highest line to the box here passes over its nearest point at full height: where is it at the wall?
    const rise = box.maxY - e.y;
    const atWall = e.y + (rise > 0 ? rise * (near[0] / far[0]) : 0);
    if (atWall >= s.height - ROOF_SLACK) return false;
  }
  return true;
}

/**
 * Is the box out of sight from the eye, given the closed buildings that stand about? `own` are the
 * buildings of the part the box belongs to, which never hide it.
 */
export function outOfSight(solids: Solid[], own: Solid[], e: Eye, box: Extent): boolean {
  for (const s of solids) {
    if (own.includes(s)) continue;
    if (insideSolid(s, e)) {
      if (!seenThroughDoors(s, e, box)) return true;
    } else if (hiddenBehind(s, e, box)) return true;
  }
  return false;
}

/** How near a building a sign may hang and still belong to it: the name over a doorway, a board on a wall. */
const OWN = 1.2;

/**
 * Does a closed building stand between the eye and a point? Used for the names that float over places: a name is
 * never drawn across a building that its place lies behind. Whatever hangs on the building itself, or within it,
 * is left to be judged by the walls (see `Game.inSight`).
 */
export function shutOff(solids: Solid[], e: Eye, at: Eye): boolean {
  for (const s of solids) {
    if (at.x > s.minX - OWN && at.x < s.maxX + OWN && at.z > s.minZ - OWN && at.z < s.maxZ + OWN) continue;
    if (insideSolid(s, e)) {
      // from within, only through a doorway
      const out = s.doors.some((d) => {
        const [dx, dz, lx, lz] = [at.x - e.x, at.z - e.z, d.bx - d.ax, d.bz - d.az];
        const den = cross(dx, dz, lx, lz);
        if (Math.abs(den) < 1e-9) return false;
        const t = cross(d.ax - e.x, d.az - e.z, lx, lz) / den;
        const u = cross(d.ax - e.x, d.az - e.z, dx, dz) / den;
        return t > 0 && t < 1 && u > 0 && u < 1;
      });
      if (!out) return true;
      continue;
    }
    const span = through(s, e.x, e.z, at.x - e.x, at.z - e.z);
    if (!span || span[0] >= 1) continue;
    // the line passes over the roof if it is above the eaves all the way across
    const h = (t: number): number => e.y + (at.y - e.y) * Math.min(1, t);
    if (Math.min(h(span[0]), h(span[1])) < s.height) return true;
  }
  return false;
}
