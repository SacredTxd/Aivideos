// Optical fibre bench: the working. Two experiments on one bench.
//
// Part one: a ray of light inside a semicircular glass block meets the middle of its flat face. Part of the
// light is refracted out into the air, bending away from the normal, and the rest is reflected. At the
// critical angle the refracted ray runs along the surface (angle of refraction 90°); beyond it there is no
// refracted ray at all: total internal reflection. The angles come from the refraction bench's working
// (light-refraction.model.ts), with the glass first and the air second.
//
// Part two: a thick model of an optical fibre. Its first length is clamped straight; the rest bends as the
// free end is carried round, into an arc of a circle. A ray of the laser is followed along it, bounce by
// bounce: at each wall the angle of incidence is found, and if it is less than the critical angle part of
// the light is refracted out and lost.
//
// Every angle is in degrees and measured from the normal. The fibre is seen from above in its own frame:
// x runs along the clamped length from the lit end, z towards the visitor (the side the fibre bends to), in
// metres, with the middle of the lit end face at the origin.
//
// A model: the fibre is a flat strip of bare glass in air, 10 cm wide, with one ray in it. A real fibre is
// about as thin as a hair and has a cladding of less dense glass round its core, so it carries light round much
// tighter bends than this one does. Reflection at the two end faces is left out.
import { RAD, criticalAngle, reflectance, refraction, tenth, type Vec } from './light-refraction.model';

/** the refractive index of the glass of the block and of the model fibre */
export const GLASS = 1.5;
/** the critical angle of that glass, in degrees: sin c = 1 ÷ n */
export const CRITICAL = criticalAngle(GLASS);
/** 1 ÷ n to three decimal places, as the board writes it */
export const sineOfCritical = (n: number): number => Math.round(1000 / n) / 1000;

/** The semicircular block on its turntable. */
export const BLOCK = {
  /** radius of the protractor ring, of the block, and how far from the centre the ray leaves the ray box, in m */
  ring: 0.5,
  block: 0.25,
  source: 0.47,
  /** the ray box swings this far either side of the normal, in whole degrees; the buttons move it by `step` or `fine` */
  limit: 80,
  step: 5,
  fine: 1,
  /** marked angles of incidence whose readings the board lists; the ray box clicks onto a mark within `snap` degrees */
  marks: [20, 30, 40],
  snap: 1.5,
  /** ...except from here to `fineTo`, where the refracted ray is about to vanish and every degree matters */
  fineFrom: 41,
  fineTo: 44,
  start: 10,
  /** the student's own critical angle counts when it is within `within` degrees of `about` */
  about: 42,
  within: 1,
  /** total internal reflection has been seen once the angle of incidence has been taken this far */
  beyond: 45,
} as const;

/** What the ray does at the flat face for an angle of incidence i inside the glass. */
export interface Inside {
  /** the angle of refraction in the air as it is read from the protractor, or null when there is no refracted ray */
  r: number | null;
  /** the share of the light that is reflected back into the glass, from 0 to 1 */
  reflected: number;
}

export function inside(i: number): Inside {
  const r = refraction(i, GLASS, 1);
  return { r: r === null ? null : tenth(r), reflected: reflectance(i, GLASS, 1) };
}

/** The model fibre. */
export const FIBRE = {
  /** half its width, in m */
  half: 0.05,
  /** the clamped straight length from the lit end, and the length that bends, in m */
  lead: 0.24,
  free: 1.0,
  /** the laser meets the lit end face at this angle of incidence, in air */
  aim: 50,
  /** the most the free length can be turned through, in degrees */
  limit: 200,
  /** how far it is turned at each receiver, and how close (in degrees) the end clicks into one */
  docks: { A: 90, B: 180 },
  snap: 7,
  /** a pulse is read when at least this share of the light arrives; this many pulses finish the task */
  enough: 0.5,
  pulses: 3,
  /** how long one pulse lasts, in seconds */
  pulse: 0.35,
} as const;

export type Dock = keyof typeof FIBRE.docks;
export const DOCKS = Object.keys(FIBRE.docks) as Dock[];

/** The angle the ray makes with the fibre's axis just after it has entered the glass (Snell's law at the end face). */
export const LAUNCH = refraction(FIBRE.aim, 1, GLASS)!;

/** The radius of the bend, measured to the middle of the fibre, when the free length is turned through `turn` degrees. */
export const bendRadius = (turn: number): number => (turn <= 0 ? Infinity : FIBRE.free / (turn * RAD));

export interface Along {
  x: number;
  z: number;
  /** unit vector along the fibre there, pointing away from the lit end */
  dir: Vec;
}

/** The middle line of the fibre: the point a distance s from the lit end when the free length is turned through `turn` degrees. */
export function axis(turn: number, s: number): Along {
  const theta = Math.max(0, Math.min(FIBRE.limit, turn)) * RAD;
  const t = s - FIBRE.lead;
  if (t <= 0 || theta < 1e-4) return { x: s, z: 0, dir: { x: 1, z: 0 } };
  const R = FIBRE.free / theta;
  const a = t / R;
  return { x: FIBRE.lead + R * Math.sin(a), z: R * (1 - Math.cos(a)), dir: { x: Math.cos(a), z: Math.sin(a) } };
}

/** Where the free end is, and which way it faces. */
export const endOf = (turn: number): Along => axis(turn, FIBRE.lead + FIBRE.free);

export interface Segment {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** the share of the laser's light in this stretch of the ray */
  power: number;
}

export interface Bounce {
  x: number;
  z: number;
  /** the angle of incidence at the wall, from the normal */
  i: number;
  /** true when all the light is reflected (the angle of incidence is greater than the critical angle) */
  total: boolean;
  /** true for a bounce in the bent part of the fibre */
  bend: boolean;
}

export interface Leak {
  x: number;
  z: number;
  /** the way the escaping ray travels, its angle of incidence inside and its angle of refraction outside */
  dir: Vec;
  i: number;
  r: number;
  /** the share of the laser's light that is lost here */
  power: number;
}

export interface Trace {
  path: Segment[];
  bounces: Bounce[];
  leaks: Leak[];
  /** the share of the light that reaches the far end, from 0 to 1 */
  arriving: number;
  end: Along;
  /** the way the light leaves the far end into the air when nothing is plugged onto it */
  out: Vec | null;
}

/** The ray refracted out of the glass at a surface whose outward normal is n, for a ray travelling along d. */
function escape(d: Vec, n: Vec): { dir: Vec; i: number; r: number } | null {
  const cos = Math.min(1, d.x * n.x + d.z * n.z);
  const i = Math.acos(cos) / RAD;
  const r = refraction(i, GLASS, 1);
  if (r === null) return null;
  // along the surface the ray keeps its sense; Snell's law gives how far it leans from the normal outside
  const tx = d.x - cos * n.x;
  const tz = d.z - cos * n.z;
  const t = Math.hypot(tx, tz);
  const s = Math.sin(r * RAD);
  const c = Math.cos(r * RAD);
  return { dir: t < 1e-9 ? { x: n.x, z: n.z } : { x: (tx / t) * s + n.x * c, z: (tz / t) * s + n.z * c }, i, r };
}

/**
 * Follow the laser's ray along the fibre when its free length is turned through `turn` degrees.
 * In the straight length the walls are the lines z = ±half. In the bend they are two circles about the same
 * centre: the outer wall is the one away from the visitor's side of the clamp.
 */
export function trace(turn: number): Trace {
  const a = FIBRE.half;
  const theta = Math.max(0, Math.min(FIBRE.limit, turn)) * RAD;
  const straight = theta < 1e-4;
  const R = straight ? Infinity : FIBRE.free / theta;
  const cx = FIBRE.lead;
  const cz = R;
  const whole = FIBRE.lead + FIBRE.free;
  const end = endOf(turn);
  const path: Segment[] = [];
  const bounces: Bounce[] = [];
  const leaks: Leak[] = [];
  // the ray starts at the middle of the lit end, heading for the far wall first
  let px = 0;
  let pz = 0;
  let dx = Math.cos(LAUNCH * RAD);
  let dz = -Math.sin(LAUNCH * RAD);
  let power = 1;
  let bent = false;
  let arriving = 0;
  let out: Vec | null = null;
  for (let n = 0; n < 120 && power > 0.001; n++) {
    let t = Infinity;
    let hit: 'near' | 'far' | 'join' | 'outer' | 'inner' | 'end' = 'end';
    if (!bent) {
      if (dz > 1e-12) {
        t = (a - pz) / dz;
        hit = 'near';
      } else if (dz < -1e-12) {
        t = (-a - pz) / dz;
        hit = 'far';
      }
      const tj = ((straight ? whole : FIBRE.lead) - px) / dx;
      if (tj <= t) {
        t = tj;
        hit = straight ? 'end' : 'join';
      }
    } else {
      const rx = px - cx;
      const rz = pz - cz;
      const b = rx * dx + rz * dz;
      const rr = rx * rx + rz * rz;
      t = -b + Math.sqrt(Math.max(0, b * b - (rr - (R + a) * (R + a))));
      hit = 'outer';
      const disc = b * b - (rr - (R - a) * (R - a));
      if (b < 0 && disc > 0) {
        const ti = -b - Math.sqrt(disc);
        if (ti > 1e-9 && ti < t) {
          t = ti;
          hit = 'inner';
        }
      }
      // the end face lies along the radius at the far end of the bend
      const ex = Math.sin(theta);
      const ez = -Math.cos(theta);
      const den = dx * ez - dz * ex;
      if (Math.abs(den) > 1e-12) {
        const te = -(rx * ez - rz * ex) / den;
        if (te > 1e-9 && te < t) {
          const along = (rx + te * dx) * ex + (rz + te * dz) * ez;
          if (along > R - a - 1e-7 && along < R + a + 1e-7) {
            t = te;
            hit = 'end';
          }
        }
      }
    }
    const qx = px + dx * t;
    const qz = pz + dz * t;
    path.push({ x0: px, z0: pz, x1: qx, z1: qz, power });
    px = qx;
    pz = qz;
    if (hit === 'join') {
      bent = true;
      continue;
    }
    if (hit === 'end') {
      arriving = power;
      out = escape({ x: dx, z: dz }, end.dir)?.dir ?? null;
      break;
    }
    // a wall: its normal, pointing out of the glass
    let nx = 0;
    let nz = hit === 'near' ? 1 : -1;
    if (hit === 'outer' || hit === 'inner') {
      const len = Math.hypot(px - cx, pz - cz);
      const sign = hit === 'outer' ? 1 : -1;
      nx = (sign * (px - cx)) / len;
      nz = (sign * (pz - cz)) / len;
    }
    const cos = Math.min(1, dx * nx + dz * nz);
    const i = Math.acos(cos) / RAD;
    const share = reflectance(i, GLASS, 1);
    const gone = escape({ x: dx, z: dz }, { x: nx, z: nz });
    if (gone) leaks.push({ x: px, z: pz, dir: gone.dir, i, r: gone.r, power: power * (1 - share) });
    bounces.push({ x: px, z: pz, i, total: gone === null, bend: bent });
    power *= share;
    // the reflected ray: the angle of reflection equals the angle of incidence
    dx -= 2 * cos * nx;
    dz -= 2 * cos * nz;
  }
  return { path, bounces, leaks, arriving, end, out };
}

/**
 * The tightest bend that still loses no light, as a radius to the middle of the fibre, for a ray that enters
 * the bend a distance `offset` towards the inside from the middle, at `launch` degrees to the axis.
 * In a bend the ray meets the outer wall at an angle of incidence i with sin i = (R − offset) cos(launch) ÷ (R + half):
 * setting that equal to sin c = 1 ÷ n gives R.
 */
export function tightest(offset: number, launch = LAUNCH): number {
  const k = GLASS * Math.cos(launch * RAD);
  return (FIBRE.half + offset * k) / (k - 1);
}

export type Marked = 'found' | 'below' | 'beyond' | 'again';
export type Sent = 'read' | 'weak' | 'loose';

/** The state of the station. */
export class FibreModel {
  /** where the ray box is: the angle of incidence inside the glass in whole degrees, positive on the visitor's right */
  angle: number = BLOCK.start;
  /** the marked angles whose readings have been seen */
  seen: number[] = [];
  /** the critical angle the student found by hand */
  critical: number | null = null;
  /** total internal reflection has been watched well beyond the critical angle */
  beyond = false;
  /** how far the free length of the fibre is turned, in degrees */
  turn = 0;
  /** pulses tapped out, and pulses the receiver read */
  sent = 0;
  read = 0;
  /** a bend that loses light has been tried */
  leaked = false;
  private cache: { turn: number; trace: Trace } | null = null;

  /** the angle of incidence, without its side */
  get i(): number {
    return Math.abs(this.angle);
  }

  get face(): Inside {
    return inside(this.i);
  }

  /**
   * Swing the ray box: it settles on a whole degree, and clicks onto a mark that is close (unless `click` is
   * false: a button moves it by exact steps).
   */
  set(angle: number, click = true): void {
    const side = angle < 0 ? -1 : 1;
    let a = Math.round(Math.min(BLOCK.limit, Math.abs(angle)));
    if (click && (a < BLOCK.fineFrom || a > BLOCK.fineTo)) for (const m of BLOCK.marks) if (Math.abs(Math.abs(angle) - m) <= BLOCK.snap) a = m;
    this.angle = a === 0 ? 0 : side * a;
    if ((BLOCK.marks as readonly number[]).includes(a) && !this.seen.includes(a)) {
      this.seen.push(a);
      this.seen.sort((p, q) => p - q);
    }
    if (a >= BLOCK.beyond) this.beyond = true;
  }

  /** A button: the angle of incidence goes up or down by a number of degrees, on the side the ray box is on. */
  nudge(by: number): void {
    const side = this.angle < 0 ? -1 : 1;
    this.set(side * Math.max(0, this.i + by), false);
  }

  /** The student says the ray box is at the critical angle. */
  mark(): Marked {
    if (this.critical !== null) return 'again';
    if (Math.abs(this.i - BLOCK.about) <= BLOCK.within) {
      this.critical = this.i;
      return 'found';
    }
    return this.i < BLOCK.about ? 'below' : 'beyond';
  }

  /** both findings of part one are in */
  get blockDone(): boolean {
    return this.critical !== null && this.beyond;
  }

  /**
   * Carry the free end round: the free length is turned through this many degrees. It clicks into a receiver
   * that is close (unless `click` is false: a button is still carrying it past).
   */
  bend(turn: number, click = true): void {
    let t = Math.max(0, Math.min(FIBRE.limit, turn));
    if (click) for (const d of DOCKS) if (Math.abs(t - FIBRE.docks[d]) <= FIBRE.snap) t = FIBRE.docks[d];
    this.turn = t;
    if (this.light.leaks.length > 0 && this.light.arriving < FIBRE.enough) this.leaked = true;
  }

  /** the receiver the free end is plugged into */
  get dock(): Dock | null {
    return DOCKS.find((d) => FIBRE.docks[d] === this.turn) ?? null;
  }

  /** the ray in the fibre as it lies now */
  get light(): Trace {
    if (!this.cache || this.cache.turn !== this.turn) this.cache = { turn: this.turn, trace: trace(this.turn) };
    return this.cache.trace;
  }

  /** the share of the light arriving at the far end, as a whole percentage */
  get percent(): number {
    return Math.round(this.light.arriving * 100);
  }

  /** Tap the laser's key: one pulse of light goes down the fibre. */
  pulse(): Sent {
    this.sent++;
    if (!this.dock) return 'loose';
    if (this.light.arriving < FIBRE.enough) return 'weak';
    this.read++;
    return 'read';
  }

  get solved(): boolean {
    return this.blockDone && this.read >= FIBRE.pulses;
  }
}
