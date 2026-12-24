// The way of the red blood cell coaster: a closed line for each organ, through the heart twice, as in the double
// circulation. Plain numbers (and three's spline): the walls, the cells that drift along and the camera all go by it.
//
// The ride's own space: y is up, the left side of the heart stands at x = 14 and the right side at x = -14. The body's
// loop runs south (+z) of the heart and the lungs' loop north of it. Every bend turns right, so that the capillary
// walls where the cell stops are always on the left.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../../../core/math';
import type { Organ, StopId, VesselId } from '../../../minigames/games/blood-run.model';

/** a point of the line and the radius of the vessel there; a name starts a new vessel */
type Knot = [x: number, y: number, z: number, r: number, name?: VesselId, mark?: Mark];
/** `pump`: the cell waits here for the ventricles to squeeze; `fork`: where the aorta branches; a stop at a capillary */
export type Mark = 'pump-left' | 'pump-right' | 'fork' | StopId;

/** the narrowest a capillary gets: the cell, 1.1 m in radius, only just fits */
export const NARROW = 1.45;

const OUT: Knot[] = [
  [14, 0, 0, 8, 'left-ventricle', 'pump-left'],
  [14, 1, 10, 4.7, 'aorta'],
  [14, 3.8, 19, 5.6],
  [13.7, 5.6, 29, 5.6],
  [13.3, 4.4, 39, 5.4],
  [13, 1.2, 49, 5.4],
  [13, -2, 58, 5.8, undefined, 'fork'],
];
const CAVA: Knot[] = [
  [-14, 0.6, 38, 6, 'vena-cava'],
  [-14, 0.5, 29, 5.6],
];
const BACK: Knot[] = [
  [-14, 0, 16, 7.6, 'right-atrium'],
  [-14, 0, 6, 4.9, 'right-ventricle'],
  [-14, 0, -4, 8, undefined, 'pump-right'],
  [-14, 1, -14, 4.5, 'pulmonary-artery'],
  [-14, 3, -23, 5],
  [-13, 5, -33, 4.4],
  [-9.3, 6, -42.5, 3],
  [-4.4, 6, -48, 1.7, 'lung-capillary'],
  [1.5, 6, -49.6, NARROW, undefined, 'lung'],
  [7.6, 6, -48.6, 1.7],
  [13, 5.4, -44.4, 3.2, 'pulmonary-vein'],
  [15.4, 4, -37, 4.3],
  [14.8, 2, -28.5, 4.8],
  [14, 0.5, -19, 7.6, 'left-atrium'],
  [14, 0, -9.5, 4.9, 'left-ventricle'],
];
const BRANCH: Record<Organ, Knot[]> = {
  kidney: [
    [9, -0.6, 68.5, 3.4, 'renal-artery'],
    [3.6, 0.9, 75.4, 2.8],
    [-1.8, 1.5, 78.8, 1.7, 'kidney-capillary'],
    [-7.5, 1.5, 79.6, NARROW, undefined, 'kidney'],
    [-13.2, 1.5, 78.2, 1.8],
    [-17.8, 1, 73.6, 3.4, 'renal-vein'],
    [-19.4, 0.6, 66, 4],
    [-17.6, 0.4, 56.5, 4.4],
    [-14.8, 0.5, 47, 5.4],
    ...CAVA,
  ],
  intestine: [
    [12.3, -4.4, 69, 3.4, 'mesenteric-artery'],
    [9, -6.4, 78.5, 2.9],
    [3.6, -7.4, 84.4, 1.9, 'villus-capillary'],
    [-2.5, -7.7, 86.6, NARROW, undefined, 'villus'],
    [-8.6, -7.6, 86, 1.9],
    [-15, -7.2, 83, 3.7, 'portal-vein'],
    [-20.8, -6.7, 77.5, 4.3],
    [-24.6, -6.2, 70.5, 3.3],
    [-26, -5.8, 64, 1.7, 'liver-capillary'],
    [-26.2, -5.4, 58, NARROW, undefined, 'liver'],
    [-25.4, -4.8, 52, 1.8],
    [-23, -3.4, 45.4, 3.4, 'hepatic-vein'],
    [-19, -1.4, 38.4, 4.4],
    [-15.2, 0.2, 30.5, 5.6, 'vena-cava'],
  ],
  leg: [
    [17, -6.6, 67, 3.4, 'femoral-artery'],
    [19, -12.2, 76.5, 3],
    [17.4, -17.2, 86, 2.8],
    [12, -20.2, 93.4, 2.4],
    [5.4, -21.3, 97, 1.7, 'muscle-capillary'],
    [-1, -21.5, 98, NARROW, undefined, 'muscle'],
    [-7.4, -21.2, 97, 1.9],
    [-14, -19.8, 92.6, 3.6, 'femoral-vein'],
    [-18.6, -16.6, 85, 4],
    [-20.2, -11.8, 76, 4],
    [-19.6, -7, 66.5, 4.1],
    [-17.4, -2.8, 56.5, 4.5],
    [-14.8, 0, 47, 5.4],
    ...CAVA,
  ],
};

/** One vessel of a line, from metre to metre along it. */
export interface Stretch {
  id: VesselId;
  from: number;
  to: number;
}

export interface Frame {
  /** a point of the line */
  p: THREE.Vector3;
  /** ahead, up (as near to upright as it can be) and left */
  f: THREE.Vector3;
  u: THREE.Vector3;
  l: THREE.Vector3;
}
export const makeFrame = (): Frame => ({ p: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3(), l: new THREE.Vector3() });

/** metres between the points kept of a line */
const STEP = 0.5;
/** how the wall of a capillary opens out on the left where the cell stops: metres along the line either side of the stop */
export const BAY = { half: 3.4, ease: 4, out: 2.7 } as const;

/** The closed line for one organ. */
export class Track {
  readonly length: number;
  readonly stretches: Stretch[] = [];
  readonly marks: { id: Mark; s: number }[] = [];
  private readonly pos: Float64Array;
  private readonly rad: Float64Array;
  private readonly n: number;

  constructor(readonly organ: Organ) {
    const knots = [...OUT, ...BRANCH[organ], ...BACK];
    const curve = new THREE.CatmullRomCurve3(knots.map((k) => new THREE.Vector3(k[0], k[1], k[2])), true, 'centripetal');
    // fine points first, with their metres and radii, then even steps along them
    const FINE = 40;
    const fine: { p: THREE.Vector3; r: number; s: number }[] = [];
    let s = 0;
    knots.forEach((k, i) => {
      const next = knots[(i + 1) % knots.length];
      if (k[4]) {
        const before = this.stretches.at(-1);
        if (before) before.to = s;
        this.stretches.push({ id: k[4], from: s, to: s });
      }
      if (k[5]) this.marks.push({ id: k[5], s });
      for (let j = 0; j < FINE; j++) {
        const p = curve.getPoint((i + j / FINE) / knots.length);
        const last = fine.at(-1);
        if (last) s += p.distanceTo(last.p);
        if (j === 0) {
          // the metres of a knot are only known once its first point is
          const st = this.stretches.at(-1)!;
          if (k[4]) {
            st.from = s;
            const before = this.stretches.at(-2);
            if (before) before.to = s;
          }
          const mark = this.marks.at(-1);
          if (k[5] && mark) mark.s = s;
        }
        fine.push({ p, r: lerp(k[3], next[3], smooth(0, 1, j / FINE)), s });
      }
    });
    this.length = s + fine[0].p.distanceTo(fine.at(-1)!.p);
    this.stretches.at(-1)!.to = this.length;
    fine.push({ p: fine[0].p, r: fine[0].r, s: this.length });
    this.n = Math.round(this.length / STEP);
    this.pos = new Float64Array(this.n * 3);
    this.rad = new Float64Array(this.n);
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      const at = (i / this.n) * this.length;
      while (fine[j + 1].s < at) j++;
      const k = (at - fine[j].s) / Math.max(1e-9, fine[j + 1].s - fine[j].s);
      this.pos.set([lerp(fine[j].p.x, fine[j + 1].p.x, k), lerp(fine[j].p.y, fine[j + 1].p.y, k), lerp(fine[j].p.z, fine[j + 1].p.z, k)], i * 3);
      this.rad[i] = lerp(fine[j].r, fine[j + 1].r, k);
    }
  }

  wrap(s: number): number {
    return ((s % this.length) + this.length) % this.length;
  }

  /** the point s metres along */
  point(s: number, out: THREE.Vector3): THREE.Vector3 {
    const x = (this.wrap(s) / this.length) * this.n;
    const i = Math.floor(x) % this.n;
    const j = (i + 1) % this.n;
    const k = x - Math.floor(x);
    const P = this.pos;
    return out.set(lerp(P[i * 3], P[j * 3], k), lerp(P[i * 3 + 1], P[j * 3 + 1], k), lerp(P[i * 3 + 2], P[j * 3 + 2], k));
  }

  /** the radius of the vessel there, the opened bay of a stop left out */
  radius(s: number): number {
    const x = (this.wrap(s) / this.length) * this.n;
    const i = Math.floor(x) % this.n;
    return lerp(this.rad[i], this.rad[(i + 1) % this.n], x - Math.floor(x));
  }

  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  frame(s: number, out: Frame): Frame {
    this.point(s, out.p);
    this.point(s - 0.7, this.a);
    this.point(s + 0.7, this.b);
    out.f.subVectors(this.b, this.a).normalize();
    out.u.set(0, 1, 0).addScaledVector(out.f, -out.f.y).normalize();
    out.l.crossVectors(out.u, out.f);
    return out;
  }

  mark(id: Mark): number {
    return this.marks.find((m) => m.id === id)?.s ?? -1;
  }

  stretch(s: number): Stretch {
    const w = this.wrap(s);
    return this.stretches.find((x) => w >= x.from && w < x.to) ?? this.stretches[0];
  }

  /** the stops at capillaries, in order */
  get stops(): { id: StopId; s: number }[] {
    return this.marks.filter((m): m is { id: StopId; s: number } => !/^(pump|fork)/.test(m.id));
  }

  /** how far the wall stands open for a stop here: 1 beside the stop, 0 away from it */
  bay(s: number): number {
    let k = 0;
    for (const m of this.stops) k = Math.max(k, 1 - smooth(BAY.half, BAY.half + BAY.ease, Math.abs(this.wrap(s) - m.s)));
    return k;
  }

  /** the distance of the wall from the line, towards an angle counted from the left, up */
  wall(s: number, angle: number): number {
    return this.radius(s) + BAY.out * this.bay(s) * clamp(Math.cos(angle), 0, 1) ** 0.6;
  }
}

/* ----------------------------------------------------------------------------------------- how fast it goes */

/** Metres a second in each sort of vessel: fast in arteries, slowest in capillaries, steady in between in veins. */
export const SPEED = { artery: 9.5, vein: 7, capillary: 3.4, chamber: 6 } as const;
/** of the ride at its slower pace, for less movement */
export const GENTLE = 0.72;
/** the pulse in the arteries: so much faster and slower than their mean, with each beat */
export const SURGE = 0.4;

/** The push of a beat, −1 to 1, `phase` 0 to 1 through it: a quick rise and a long fall, nothing on the whole. */
export function pulse(phase: number): number {
  const x = phase - Math.floor(phase);
  // a rise in the first fifth and a slow fall, with its mean taken away
  return (x < 0.2 ? smooth(0, 0.2, x) : 1 - smooth(0.2, 1, x)) * 2 - 1;
}
