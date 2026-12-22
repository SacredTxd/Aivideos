// Mirrors and a laser: the working. A laser beam crosses a bench, meets plane mirrors that turn on turntables
// and is followed from mirror to mirror until it lands on a target, a wall or the edge of the bench.
//
// The bench is seen from above. x runs to the visitor's right and z towards the visitor, in metres. A direction
// is an angle in degrees, counted anticlockwise as seen from above, with 0° pointing along +x: so 90° points
// away from the visitor. A mirror's angle is the direction of its normal, the line at right angles to its
// shiny face. Everything lies in the plane of the bench top: the incident ray, the reflected ray and the normal.
//
// A model: the beam is a line with no width, each mirror reflects from its front face only (its back is black
// and stops the beam), and the mirrors turn in whole degrees.

export interface Vec {
  x: number;
  z: number;
}

const RAD = Math.PI / 180;

/** The unit vector that points along an angle, in degrees. */
export const dirOf = (angle: number): Vec => ({ x: Math.cos(angle * RAD), z: -Math.sin(angle * RAD) });
/** The angle a vector points along, in degrees from -180 to 180. */
export const angleOf = (d: Vec): number => Math.atan2(-d.z, d.x) / RAD;
/** An angle brought into the range -180 (not included) to 180 degrees. */
export const wrap = (angle: number): number => {
  const a = ((((angle + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
};

const dot = (a: Vec, b: Vec): number => a.x * b.x + a.z * b.z;
const cross = (a: Vec, b: Vec): number => a.x * b.z - a.z * b.x;

/** The reflected direction of a ray travelling along d that meets a mirror whose normal is n (both unit vectors). */
export function reflect(d: Vec, n: Vec): Vec {
  const k = 2 * dot(d, n);
  return { x: d.x - k * n.x, z: d.z - k * n.z };
}

/** The angle between a ray and the normal, in degrees: for the incident ray give the direction it arrives along, reversed. */
export function fromNormal(ray: Vec, n: Vec): number {
  return Math.atan2(Math.abs(cross(ray, n)), dot(ray, n)) / RAD;
}

/** The angle of incidence of a ray that makes `toSurface` degrees with the mirror's surface: both together make the right angle between surface and normal. */
export const incidenceFromSurface = (toSurface: number): number => 90 - toSurface;

/** The bench. */
export const BENCH = {
  /** where the beam leaves the laser, and the way it points: away from the visitor */
  laser: { x: -1.2, z: 0.5, angle: 90 },
  /** the middle of each turntable, half the width of its mirror, and the angle its normal starts at */
  mirrors: [
    { name: 'A', x: -1.2, z: -0.45, half: 0.19, start: -20 },
    { name: 'B', x: 0.45, z: -0.45, half: 0.19, start: -100 },
  ],
  /** the wall the beam has to be sent round */
  walls: [{ x0: -0.55, z0: 0.85, x1: -0.55, z1: -0.22 }],
  /** the two targets, each a round sensor of this radius */
  targets: [
    { x: 0.45, z: 0.5, r: 0.07 },
    { x: 1.0, z: 0.5, r: 0.07 },
  ],
  /** the edge of the bench top */
  minX: -1.5,
  maxX: 1.5,
  minZ: -0.85,
  maxZ: 0.85,
  /** how far a button turns a mirror, in degrees */
  step: 5,
  /** how long the beam must rest on a target, in seconds */
  hold: 0.5,
} as const;

export interface Bounce {
  /** which mirror: an index into BENCH.mirrors */
  mirror: number;
  at: Vec;
  /** unit vectors: the mirror's normal, the way the beam arrived and the way it left */
  normal: Vec;
  arrive: Vec;
  leave: Vec;
  /** both in degrees, measured from the normal */
  incidence: number;
  reflection: number;
}

export interface Trace {
  /** the beam's path: where it starts, each place it is reflected and where it ends */
  points: Vec[];
  bounces: Bounce[];
  /** how the beam ends: on a target (and which), on a wall, on the back of a mirror, or at the edge of the bench */
  end: 'target' | 'wall' | 'back' | 'edge';
  target: number | null;
  /** the mirror whose back stopped the beam, if one did */
  back: number | null;
}

/** Follow the beam from the laser, given the angle of each mirror's normal in degrees. */
export function trace(angles: readonly number[]): Trace {
  let p: Vec = { x: BENCH.laser.x, z: BENCH.laser.z };
  let d = dirOf(BENCH.laser.angle);
  const points: Vec[] = [p];
  const bounces: Bounce[] = [];
  for (let n = 0; n < 8; n++) {
    let best = Infinity;
    let hit: { kind: 'mirror' | 'wall' | 'target'; index: number } | null = null;
    BENCH.mirrors.forEach((m, i) => {
      const normal = dirOf(angles[i]);
      const along: Vec = { x: -normal.z, z: normal.x };
      const den = cross(d, along);
      if (Math.abs(den) < 1e-9) return;
      const to: Vec = { x: m.x - p.x, z: m.z - p.z };
      const s = cross(to, along) / den;
      const u = cross(to, d) / den;
      if (s > 1e-6 && Math.abs(u) <= m.half && s < best) {
        best = s;
        hit = { kind: 'mirror', index: i };
      }
    });
    BENCH.walls.forEach((w, i) => {
      const along: Vec = { x: w.x1 - w.x0, z: w.z1 - w.z0 };
      const den = cross(d, along);
      if (Math.abs(den) < 1e-9) return;
      const to: Vec = { x: w.x0 - p.x, z: w.z0 - p.z };
      const s = cross(to, along) / den;
      const u = cross(to, d) / den;
      if (s > 1e-6 && u >= 0 && u <= 1 && s < best) {
        best = s;
        hit = { kind: 'wall', index: i };
      }
    });
    BENCH.targets.forEach((t, i) => {
      // where the beam first meets the round sensor
      const to: Vec = { x: t.x - p.x, z: t.z - p.z };
      const mid = dot(to, d);
      const off2 = dot(to, to) - mid * mid;
      if (off2 > t.r * t.r) return;
      const s = mid - Math.sqrt(t.r * t.r - off2);
      if (s > 1e-6 && s < best) {
        best = s;
        hit = { kind: 'target', index: i };
      }
    });
    const found = hit as { kind: 'mirror' | 'wall' | 'target'; index: number } | null;
    if (!found) {
      // nothing in the way: the beam runs to the edge of the bench
      const sx = d.x > 0 ? (BENCH.maxX - p.x) / d.x : d.x < 0 ? (BENCH.minX - p.x) / d.x : Infinity;
      const sz = d.z > 0 ? (BENCH.maxZ - p.z) / d.z : d.z < 0 ? (BENCH.minZ - p.z) / d.z : Infinity;
      const s = Math.min(sx, sz);
      points.push({ x: p.x + d.x * s, z: p.z + d.z * s });
      return { points, bounces, end: 'edge', target: null, back: null };
    }
    const at: Vec = { x: p.x + d.x * best, z: p.z + d.z * best };
    points.push(at);
    if (found.kind === 'wall') return { points, bounces, end: 'wall', target: null, back: null };
    if (found.kind === 'target') return { points, bounces, end: 'target', target: found.index, back: null };
    const normal = dirOf(angles[found.index]);
    // the beam must arrive against the normal to meet the shiny face
    if (dot(d, normal) >= 0) return { points, bounces, end: 'back', target: null, back: found.index };
    const leave = reflect(d, normal);
    bounces.push({
      mirror: found.index,
      at,
      normal,
      arrive: d,
      leave,
      incidence: fromNormal({ x: -d.x, z: -d.z }, normal),
      reflection: fromNormal(leave, normal),
    });
    p = at;
    d = leave;
  }
  return { points, bounces, end: 'edge', target: null, back: null };
}

/** The station's state: the mirrors' angles and which targets have been lit. */
export class MirrorsModel {
  /** the angle of each mirror's normal, in whole degrees */
  readonly angles: number[] = BENCH.mirrors.map((m) => m.start);
  /** how many targets have been lit so far: the next one wanted is this index */
  done = 0;
  /** seconds the beam has rested on the wanted target */
  rest = 0;
  path: Trace = trace(this.angles);

  get solved(): boolean {
    return this.done >= BENCH.targets.length;
  }

  /** Turn a mirror to an angle; it settles on the nearest whole degree. */
  set(mirror: number, angle: number): void {
    const next = wrap(Math.round(angle));
    if (next === this.angles[mirror]) return;
    this.angles[mirror] = next;
    this.path = trace(this.angles);
  }

  /** One press of a button: to the next multiple of the step, anticlockwise (1) or clockwise (-1). */
  nudge(mirror: number, way: 1 | -1): void {
    const from = this.angles[mirror];
    const on = Math.round(from / BENCH.step) * BENCH.step;
    this.set(mirror, on === from ? from + way * BENCH.step : way > 0 ? Math.ceil(from / BENCH.step) * BENCH.step : Math.floor(from / BENCH.step) * BENCH.step);
  }

  /** Returns true when a target has just been lit. */
  step(dt: number): boolean {
    if (this.solved) return false;
    if (this.path.end === 'target' && this.path.target === this.done) {
      this.rest += dt;
      if (this.rest >= BENCH.hold) {
        this.done += 1;
        this.rest = 0;
        return true;
      }
    } else this.rest = 0;
    return false;
  }
}
