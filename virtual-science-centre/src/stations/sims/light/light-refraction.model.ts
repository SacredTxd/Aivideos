// Refraction bench: the working. A ray of light meets the middle of the flat face of a semicircular block.
// Part of it is reflected and the rest is refracted. This file works out the angles (Snell's law), how the
// light is shared between the two rays, and which way each ray travels across the bench. The optical fibre
// station uses the same working for light that meets the flat face from inside the glass.
//
// Every angle is in degrees and is measured from the normal, the line at right angles to the flat face.
// The bench is seen from above: x runs to the visitor's right and z towards the visitor, in metres, with the
// middle of the flat face at the origin and the flat face along the x axis.
//
// A model: the ray is a line with no width, the block's refractive index is the same for all of the laser's
// light, the tank's thin wall is left out, and readings are taken to the nearest 0.1°.

export interface Vec {
  x: number;
  z: number;
}

export const RAD = Math.PI / 180;
/** the speed of light in a vacuum (and, to three figures, in air), in m/s */
export const LIGHT = 3.0e8;

/** One decimal place, as the protractor is read. */
export const tenth = (v: number): number => Math.round(v * 10) / 10;
/** Three decimal places, as a sine is written down. */
export const sine3 = (degrees: number): number => Math.round(Math.sin(degrees * RAD) * 1000) / 1000;

/**
 * Snell's law. Light travelling in a medium of refractive index `from` meets the boundary with a medium of
 * refractive index `to` at an angle of incidence i: from × sin i = to × sin r. Returns the angle of
 * refraction, or null when there is no refracted ray (total internal reflection).
 */
export function refraction(i: number, from: number, to: number): number | null {
  const s = (from * Math.sin(Math.abs(i) * RAD)) / to;
  if (s > 1 + 1e-12) return null;
  return Math.asin(Math.min(1, s)) / RAD;
}

/** The refractive index of a medium from a ray that enters it from air: n = sin i ÷ sin r. */
export const refractiveIndex = (i: number, r: number): number => Math.sin(i * RAD) / Math.sin(r * RAD);

/** The same worked the way it is written on the board: each sine to three decimal places, then divided. */
export const indexShown = (i: number, r: number): number => sine3(i) / sine3(r);

/** The speed of light in a medium of refractive index n: n = c ÷ v, so v = c ÷ n. */
export const speedIn = (n: number): number => LIGHT / n;

/** The critical angle of a medium of refractive index n, for light leaving it into air: sin c = 1 ÷ n. */
export const criticalAngle = (n: number): number => Math.asin(1 / n) / RAD;

/**
 * The share of the light that is reflected at the boundary, from 0 to 1 (Fresnel's equations for ordinary,
 * unpolarised light). It is small when the ray meets the surface head on, grows as the ray leans over, and is
 * 1 when there is no refracted ray. Students are not asked for this: it only sets how bright each ray is drawn.
 */
export function reflectance(i: number, from: number, to: number): number {
  const r = refraction(i, from, to);
  if (r === null) return 1;
  const ci = Math.cos(Math.abs(i) * RAD);
  const cr = Math.cos(r * RAD);
  const s = (from * ci - to * cr) / (from * ci + to * cr);
  const p = (from * cr - to * ci) / (from * cr + to * ci);
  return Math.min(1, (s * s + p * p) / 2);
}

export interface Rays {
  /** unit vectors: the way each ray travels. The incident ray ends, and the other two begin, at the origin */
  incident: Vec;
  reflected: Vec;
  refracted: Vec | null;
  /** the angle of refraction, or null when all the light is reflected */
  r: number | null;
  /** the share of the light in the reflected ray; the refracted ray has the rest */
  reflectedShare: number;
}

/**
 * The three rays for light that comes from the visitor's side (z > 0) and meets the flat face at the origin.
 * i is the angle of incidence: positive when the ray comes from the visitor's right. The normal is the z axis.
 * The refracted ray carries on across the normal: it comes out on the other side of the normal from the
 * incident ray, at r from the normal. The reflected ray comes back on the visitor's side at i from the normal.
 */
export function rays(i: number, from: number, to: number): Rays {
  const si = Math.sin(i * RAD);
  const ci = Math.cos(i * RAD);
  const r = refraction(i, from, to);
  const sign = i < 0 ? -1 : 1;
  return {
    incident: { x: -si, z: -ci },
    reflected: { x: -si, z: ci },
    refracted: r === null ? null : { x: -sign * Math.sin(r * RAD), z: -Math.cos(r * RAD) },
    r,
    reflectedShare: reflectance(i, from, to),
  };
}

/** The angle a ray makes with the normal (the z axis), in degrees from 0 to 90. */
export const fromNormal = (d: Vec): number => Math.atan2(Math.abs(d.x), Math.abs(d.z)) / RAD;

/** The bench. */
export const BENCH = {
  /** radius of the protractor ring, of the block, and how far from the centre the ray leaves the ray box, in m */
  ring: 0.5,
  block: 0.25,
  source: 0.47,
  /** the ray box swings this far either side of the normal, in whole degrees; a button moves it by `step` */
  limit: 80,
  step: 5,
  /** the marked angles of incidence at which a reading is noted; the ray box clicks onto a mark within `snap` degrees */
  marks: [30, 45, 60],
  snap: 1.5,
  start: 15,
  /** seconds to lift one block off and put the other on */
  swap: 0.9,
  /** refractive indices: the glass block, and the liquid in the tank (it is water) */
  glass: 1.5,
  liquid: 1.33,
} as const;

/** The table on the board. */
export const TABLE = [
  { id: 'air', name: 'Air', n: 1.0 },
  { id: 'water', name: 'Water', n: 1.33 },
  { id: 'oil', name: 'Olive oil', n: 1.47 },
  { id: 'glass', name: 'Glass (this block)', n: 1.5 },
  { id: 'diamond', name: 'Diamond', n: 2.42 },
] as const;
/** the two liquids the tank might hold: the student names one */
export const LIQUIDS = ['water', 'oil'] as const;
export type Liquid = (typeof LIQUIDS)[number];
export const nameOf = (id: string): string => TABLE.find((t) => t.id === id)?.name ?? id;

export type Block = 'glass' | 'liquid';

export interface Reading {
  /** angle of incidence, a marked angle, and the angle of refraction to 0.1° */
  i: number;
  r: number;
}

/** One line of working, as the board shows it: sin i ÷ sin r with each sine to three decimal places. */
export function working(x: Reading): string {
  return `sin ${x.i}° ÷ sin ${x.r.toFixed(1)}° = ${sine3(x.i).toFixed(3)} ÷ ${sine3(x.r).toFixed(3)} = ${indexShown(x.i, x.r).toFixed(2)}`;
}

export type Noted = 'glass' | 'liquid' | 'again' | 'off-mark' | 'moving';
export type Named = 'right' | 'wrong' | 'early';

/** The state of the station. */
export class RefractionModel {
  /** where the ray box is: the angle of incidence in whole degrees, positive on the visitor's right */
  angle: number = BENCH.start;
  /** the block on the turntable */
  block: Block = 'glass';
  /** seconds left of a swap: there is no ray while a block is in the air */
  moving = 0;
  /** readings on the glass block, in the order of the marks, and the latest reading on the liquid */
  glass: Reading[] = [];
  liquid: Reading | null = null;
  /** the liquid the student has named, and how many wrong names came first */
  named: Liquid | null = null;
  wrong = 0;

  /** the refractive index of what is on the turntable */
  get index(): number {
    return this.block === 'glass' ? BENCH.glass : BENCH.liquid;
  }

  /** the angle of incidence, without its side */
  get i(): number {
    return Math.abs(this.angle);
  }

  /** the angle of refraction as it is read from the protractor */
  get r(): number {
    return tenth(refraction(this.i, 1, this.index) ?? 90);
  }

  get onMark(): boolean {
    return (BENCH.marks as readonly number[]).includes(this.i);
  }

  /** Swing the ray box to an angle: it settles on a whole degree and clicks onto a mark that is close. */
  set(angle: number): void {
    let a = Math.round(Math.max(-BENCH.limit, Math.min(BENCH.limit, angle)));
    for (const m of BENCH.marks) if (Math.abs(Math.abs(angle) - m) <= BENCH.snap) a = (angle < 0 ? -1 : 1) * m;
    this.angle = a === 0 ? 0 : a;
  }

  /** A button: one step round the ring. */
  nudge(way: 1 | -1): void {
    this.set(Math.round(this.angle / BENCH.step) * BENCH.step + way * BENCH.step);
  }

  /** Note the reading the ray box is showing. */
  note(): Noted {
    if (this.moving > 0) return 'moving';
    if (!this.onMark) return 'off-mark';
    const reading = { i: this.i, r: this.r };
    if (this.block === 'glass') {
      if (this.glass.some((g) => g.i === reading.i)) return 'again';
      this.glass.push(reading);
      this.glass.sort((a, b) => a.i - b.i);
      return 'glass';
    }
    if (this.liquid && this.liquid.i === reading.i) return 'again';
    this.liquid = reading;
    return 'liquid';
  }

  /** Lift the block off the turntable and put the other one on. */
  swap(): boolean {
    if (this.moving > 0) return false;
    this.block = this.block === 'glass' ? 'liquid' : 'glass';
    this.moving = BENCH.swap;
    return true;
  }

  step(dt: number): void {
    this.moving = Math.max(0, this.moving - dt);
  }

  /** Name the liquid in the tank from the table. It can be named once a reading has been taken on it. */
  name(id: Liquid): Named {
    if (!this.liquid) return 'early';
    if (TABLE.find((t) => t.id === id)!.n === BENCH.liquid) {
      this.named = id;
      return 'right';
    }
    this.wrong++;
    return 'wrong';
  }

  get glassDone(): boolean {
    return this.glass.length === BENCH.marks.length;
  }

  get solved(): boolean {
    return this.glassDone && this.liquid !== null && this.named !== null;
  }
}
