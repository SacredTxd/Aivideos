// The bronze figure and the fair test. On the left a bronze figure about as tall as a person stands on a plinth
// with a basin, its skin under a thin layer of yellow wax. Beside it goes a small stand with a long brass needle,
// a flexible brass strip marked in cun and a bell. On the right is a board with a hopper of 200 beads, a lever and
// two glass trays for each of three groups of patients, and a brass bracket on a rail to set on two columns.
//
// The figure is modelled here, not loaded: its shape is a smooth blend of simple solids (bones, muscles, tendons),
// and nets of points are drawn out from the middle of each limb until they meet that shape.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, place, roundedBox } from '../../../core/geo';
import { clamp, lerp, smooth, TAU } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { EXAM, TRIAL, type PointId } from '../../../stations/data/tcm/tcm-acupuncture';
import { LEAD, TRAY_ROWS, type Bead, type Place } from '../../../stations/sims/tcm/tcm-acupuncture.model';
import { G } from '../../../stations/physics';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { ZH } from '../../tcm/signs';
import { Movers, grip } from '../body/body-enzymes';

type V3 = [number, number, number];
const CUN = EXAM.cun;

/* ================================================================== the shape of the figure */

/** A solid the figure is blended from: its distance function, how softly it joins, and a ball that holds it. */
interface Solid {
  d(x: number, y: number, z: number): number;
  soft: number;
  /** a hollow is cut out of what comes before it */
  hollow: boolean;
  x: number;
  y: number;
  z: number;
  r: number;
}

/** A bone or a muscle: a rod from a to b whose radius goes from ra to rb. */
function rod(a: V3, b: V3, ra: number, rb: number, soft = 0.02, hollow = false): Solid {
  const [ax, ay, az] = a;
  const bx = b[0] - ax;
  const by = b[1] - ay;
  const bz = b[2] - az;
  const len2 = bx * bx + by * by + bz * bz || 1e-9;
  return {
    d(x, y, z) {
      const px = x - ax;
      const py = y - ay;
      const pz = z - az;
      const h = clamp((px * bx + py * by + pz * bz) / len2, 0, 1);
      return Math.sqrt((px - bx * h) ** 2 + (py - by * h) ** 2 + (pz - bz * h) ** 2) - (ra + (rb - ra) * h);
    },
    soft,
    hollow,
    x: ax + bx / 2,
    y: ay + by / 2,
    z: az + bz / 2,
    r: Math.sqrt(len2) / 2 + Math.max(ra, rb),
  };
}

/** An egg shape; `lean` turns it about z (radians). */
function egg(c: V3, r: V3, soft = 0.02, lean = 0, hollow = false): Solid {
  const cs = Math.cos(lean);
  const sn = Math.sin(lean);
  return {
    d(x, y, z) {
      const dx = x - c[0];
      const dy = y - c[1];
      const px = (dx * cs + dy * sn) / r[0];
      const py = (-dx * sn + dy * cs) / r[1];
      const pz = (z - c[2]) / r[2];
      const k0 = Math.sqrt(px * px + py * py + pz * pz);
      const k1 = Math.sqrt((px / r[0]) ** 2 + (py / r[1]) ** 2 + (pz / r[2]) ** 2);
      return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
    },
    soft,
    hollow,
    x: c[0],
    y: c[1],
    z: c[2],
    r: Math.max(...r),
  };
}

/** Distance to the blend of a list of solids: negative inside. */
function blend(list: readonly Solid[], x: number, y: number, z: number): number {
  let d = 1e3;
  for (const s of list) {
    const reach = Math.sqrt((x - s.x) ** 2 + (y - s.y) ** 2 + (z - s.z) ** 2) - s.r;
    if (s.hollow) {
      if (reach > -d + s.soft) continue;
      const e = -s.d(x, y, z);
      const h = Math.max(s.soft - Math.abs(d - e), 0) / s.soft;
      d = Math.max(d, e) + h * h * s.soft * 0.25;
    } else {
      if (reach > d + s.soft) continue;
      const e = s.d(x, y, z);
      const h = Math.max(s.soft - Math.abs(d - e), 0) / s.soft;
      d = Math.min(d, e) - h * h * s.soft * 0.25;
    }
  }
  return d;
}

function slopeOf(list: readonly Solid[], p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const e = 0.0012;
  return out
    .set(
      blend(list, p.x + e, p.y, p.z) - blend(list, p.x - e, p.y, p.z),
      blend(list, p.x, p.y + e, p.z) - blend(list, p.x, p.y - e, p.z),
      blend(list, p.x, p.y, p.z + e) - blend(list, p.x, p.y, p.z - e),
    )
    .normalize();
}

/** From a point inside, along a direction, to the skin; `far` stops it where the limb runs into the body. */
function toSkin(list: readonly Solid[], from: THREE.Vector3, dir: THREE.Vector3, far: number, out: THREE.Vector3): boolean {
  let t = 0;
  for (let i = 0; i < 26; i++) {
    out.copy(from).addScaledVector(dir, t);
    const d = blend(list, out.x, out.y, out.z);
    if (d > -0.0002) return true;
    t += Math.max(-d * 0.92, 0.0003);
    if (t > far) {
      out.copy(from).addScaledVector(dir, far);
      return false;
    }
  }
  return true;
}

/** A ring of a net: where it is drawn out from, and how far its spokes lean along the limb (for rounded ends). */
interface Ring {
  c: THREE.Vector3;
  axis: THREE.Vector3;
  lean: number;
}

/** Rings along a line of points: `gaps` metres apart, with rounded ends where asked. */
function ringsAlong(pts: V3[], gap: number | ((s: number) => number), ends: [boolean, boolean]): Ring[] {
  const p = pts.map((v) => new THREE.Vector3(...v)).filter((v, i, all) => !i || v.distanceTo(all[i - 1]) > 1e-4);
  const rings: Ring[] = [];
  let total = 0;
  const at: number[] = [0];
  for (let i = 1; i < p.length; i++) at.push((total += p[i].distanceTo(p[i - 1])));
  const sample = (s: number): Ring => {
    let i = 1;
    while (i < p.length - 1 && s > at[i]) i++;
    const c = p[i - 1].clone().lerp(p[i], (s - at[i - 1]) / (at[i] - at[i - 1]));
    return { c, axis: p[i].clone().sub(p[i - 1]).normalize(), lean: 0 };
  };
  if (ends[0]) for (const l of [-1.5, -1.05, -0.55]) rings.push({ ...sample(0), lean: l });
  for (let s = 0; s < total; ) {
    rings.push(sample(s));
    s += typeof gap === 'number' ? gap : gap(s);
  }
  rings.push(sample(total));
  if (ends[1]) for (const l of [0.55, 1.05, 1.5]) rings.push({ ...sample(total), lean: l });
  return rings;
}

/** Angles round a limb, closer together near the front (0), where the visitor looks. */
const spread = (n: number, front = 0): number[] => Array.from({ length: n }, (_, i) => {
  const u = (i / n) * TAU - Math.PI;
  return u - front * Math.sin(u);
});

/** Collects the nets of the figure into one mesh. */
class Skin {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly index: number[] = [];
  private readonly c = new THREE.Color();
  private readonly deep = new THREE.Color(0x6b3509);
  private readonly wax = new THREE.Color(0xc98a22);
  private readonly bronze = new THREE.Color(0x8a5524);
  private readonly pale = new THREE.Color(0xe3b04a);

  private vertex(list: readonly Solid[], p: THREE.Vector3, n: THREE.Vector3): number {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    // the wax lies thick and dark in the hollows and thin and pale over the ridges
    const free = (e: number): number => clamp(blend(list, p.x + n.x * e, p.y + n.y * e, p.z + n.z * e) / e, 0, 1);
    const open = smooth(0.2, 1, free(0.012)) * 0.5 + smooth(0.35, 0.98, free(0.045)) * 0.5;
    const mottle = 0.5 + 0.25 * Math.sin(p.x * 61 + p.y * 23) + 0.25 * Math.sin(p.y * 47 - p.z * 53 + 1.7);
    const c = this.c.copy(this.deep).lerp(this.wax, open);
    c.lerp(this.pale, open * open * (0.25 + mottle * 0.45));
    // on fingertips, toes and the tip of the nose it is rubbed thin, and the bronze shows through
    const thin = 1 + blend(list, p.x - n.x * 0.014, p.y - n.y * 0.014, p.z - n.z * 0.014) / 0.014;
    c.lerp(this.bronze, clamp(thin * 1.4, 0, 0.55));
    this.col.push(c.r, c.g, c.b);
    return this.pos.length / 3 - 1;
  }

  net(list: readonly Solid[], rings: Ring[], angles: number[], front: V3, far: number): void {
    const u = new THREE.Vector3();
    const v = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const start = this.pos.length / 3;
    const met: boolean[] = [];
    for (const r of rings) {
      u.set(...front).addScaledVector(r.axis, -r.axis.dot(u)).normalize();
      v.copy(r.axis).cross(u);
      for (const a of angles) {
        dir.copy(u).multiplyScalar(Math.cos(a) * Math.cos(r.lean)).addScaledVector(v, Math.sin(a) * Math.cos(r.lean)).addScaledVector(r.axis, Math.sin(r.lean));
        met.push(toSkin(list, r.c, dir, far, p));
        slopeOf(list, p, n);
        this.vertex(list, p, n);
      }
    }
    const m = angles.length;
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < m; j++) {
        const a = i * m + j;
        const b = i * m + ((j + 1) % m);
        const c = a + m;
        const d = b + m;
        for (const tri of [[a, b, c], [b, d, c]]) if (tri.every((k) => met[k])) this.triangle(tri.map((k) => k + start));
      }
  }

  /**
   * A net over a whole block of space, for places where parts branch (shoulders, the web of a hand): one point in
   * every small cube the skin passes through, moved onto the skin, joined to its neighbours. The block starts at
   * `o` and runs `n` cubes of side `h` along each of three square directions; it is left open where it is cut.
   */
  block(list: readonly Solid[], o: THREE.Vector3, axes: [THREE.Vector3, THREE.Vector3, THREE.Vector3], n: [number, number, number], h: number): void {
    const [nx, ny, nz] = n;
    const corner = (i: number, j: number, k: number) => i + (nx + 1) * (j + (ny + 1) * k);
    const p = new THREE.Vector3();
    const g = new THREE.Vector3();
    const point = (i: number, j: number, k: number) => p.copy(o).addScaledVector(axes[0], i * h).addScaledVector(axes[1], j * h).addScaledVector(axes[2], k * h);
    const f = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
    for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) f[corner(i, j, k)] = blend(list, ...point(i, j, k).toArray());
    const cell = new Int32Array(nx * ny * nz).fill(-1);
    const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          // where the skin cuts the cube's edges, on average
          let sx = 0;
          let sy = 0;
          let sz = 0;
          let cuts = 0;
          for (let e = 0; e < 12; e++) {
            const [a, b, c] = [e & 1, (e >> 1) & 1, e >> 2];
            const from = c === 0 ? [0, a, b] : c === 1 ? [a, 0, b] : [a, b, 0];
            const f0 = f[corner(i + from[0], j + from[1], k + from[2])];
            const f1 = f[corner(i + from[0] + (c === 0 ? 1 : 0), j + from[1] + (c === 1 ? 1 : 0), k + from[2] + (c === 2 ? 1 : 0))];
            if (f0 < 0 === f1 < 0) continue;
            const t = f0 / (f0 - f1);
            sx += from[0] + (c === 0 ? t : 0);
            sy += from[1] + (c === 1 ? t : 0);
            sz += from[2] + (c === 2 ? t : 0);
            cuts++;
          }
          if (!cuts) continue;
          point(i + sx / cuts, j + sy / cuts, k + sz / cuts);
          for (let turn = 0; turn < 2; turn++) p.addScaledVector(slopeOf(list, p, g), -clamp(blend(list, p.x, p.y, p.z), -h * 0.6, h * 0.6));
          cell[id(i, j, k)] = this.vertex(list, p, slopeOf(list, p, g));
        }
    // a face across every edge the skin cuts, between the four cubes that share the edge
    const quad = (a: number, b: number, c: number, d: number) => {
      if (Math.min(a, b, c, d) < 0) return;
      this.triangle([a, b, c]);
      this.triangle([a, c, d]);
    };
    for (let k = 1; k < nz; k++)
      for (let j = 1; j < ny; j++)
        for (let i = 1; i < nx; i++) {
          const at0 = f[corner(i, j, k)] < 0;
          if (i < nx && at0 !== f[corner(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)]);
          if (j < ny && at0 !== f[corner(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i - 1, j, k)]);
          if (k < nz && at0 !== f[corner(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)]);
        }
  }

  /** Adds a triangle the right way round for the normals of its corners. */
  private triangle([a, b, c]: number[]): void {
    // flat to the panel behind the figure, where nobody can look
    if (Math.max(this.nor[a * 3 + 2], this.nor[b * 3 + 2], this.nor[c * 3 + 2]) < -0.88) return;
    const P = this.pos;
    const N = this.nor;
    const ux = P[b * 3] - P[a * 3];
    const uy = P[b * 3 + 1] - P[a * 3 + 1];
    const uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3];
    const vy = P[c * 3 + 1] - P[a * 3 + 1];
    const vz = P[c * 3 + 2] - P[a * 3 + 2];
    const s = (uy * vz - uz * vy) * (N[a * 3] + N[b * 3] + N[c * 3]) + (uz * vx - ux * vz) * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + (ux * vy - uy * vx) * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
    if (s >= 0) this.index.push(a, b, c);
    else this.index.push(a, c, b);
  }

  /** A line scored into the wax: a thin dark ribbon that follows the skin. `from` is outside, looking along -`out`. */
  line(list: readonly Solid[], pts: V3[], out: V3, wide: number, lift: number, steps = 6): void {
    const dir = new THREE.Vector3(...out).normalize();
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();
    const side = new THREE.Vector3();
    const start = this.pos.length / 3;
    const c = this.c.set(0x5a2c08);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      curve.getPoint(t, p);
      settle(list, p, dir);
      slopeOf(list, p, n);
      side.copy(curve.getTangent(t)).cross(n).normalize().multiplyScalar(wide * 0.5 * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t, 0.06, 0.94))));
      for (const s of [-1, 1]) {
        this.pos.push(p.x + side.x * s + n.x * lift, p.y + side.y * s + n.y * lift, p.z + side.z * s + n.z * lift);
        this.nor.push(n.x, n.y, n.z);
        this.col.push(c.r, c.g, c.b);
      }
      if (i) {
        const k = start + i * 2;
        this.triangle([k - 2, k - 1, k]);
        this.triangle([k - 1, k + 1, k]);
      }
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.index);
    return g;
  }
}

/** Move a point onto the skin along a direction that points out of the body. */
function settle(list: readonly Solid[], p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  p.addScaledVector(out, 0.06);
  for (let i = 0; i < 30; i++) {
    const d = blend(list, p.x, p.y, p.z);
    if (d < 0.0002) break;
    p.addScaledVector(out, -d * 0.9);
  }
  return p;
}

/* ---- the figure's measures, in metres, with the soles of its feet at y = 0 and facing +z. Its right side is at -x. ---- */
const SHOULDER: V3 = [0.17, 1.325, -0.012];
const ELBOW: V3 = [0.268, 1.075, -0.012];
const WRIST: V3 = [0.33, 0.819, 0.02];
const mirror = (v: V3): V3 => [-v[0], v[1], v[2]];

const TORSO: Solid[] = [
  egg([0, 1.185, -0.008], [0.152, 0.2, 0.104], 0.03),
  egg([0, 1.0, 0.004], [0.13, 0.17, 0.1], 0.05),
  egg([0, 0.875, -0.006], [0.155, 0.13, 0.108], 0.05),
  rod([-0.15, 1.326, -0.016], [0.15, 1.326, -0.016], 0.047, 0.047, 0.05),
  egg([-0.066, 1.258, 0.049], [0.074, 0.05, 0.036], 0.05, 0.16),
  egg([0.066, 1.258, 0.049], [0.074, 0.05, 0.036], 0.05, -0.16),
  rod([-0.02, 1.415, -0.026], [-0.13, 1.35, -0.022], 0.03, 0.03, 0.04),
  rod([0.02, 1.415, -0.026], [0.13, 1.35, -0.022], 0.03, 0.03, 0.04),
  rod([-0.012, 1.352, 0.04], [-0.125, 1.366, 0.012], 0.008, 0.008, 0.025),
  rod([0.012, 1.352, 0.04], [0.125, 1.366, 0.012], 0.008, 0.008, 0.025),
  egg([0, 1.0, 0.108], [0.008, 0.01, 0.014], 0.012, 0, true),
];

const HEAD: Solid[] = [
  rod([0, 1.35, -0.016], [0, 1.47, -0.002], 0.048, 0.047, 0.035),
  egg([0, 1.548, -0.012], [0.074, 0.084, 0.092], 0.03),
  egg([0, 1.5, 0.018], [0.061, 0.078, 0.062], 0.04),
  egg([0, 1.436, 0.05], [0.026, 0.018, 0.02], 0.03),
  egg([-0.036, 1.488, 0.05], [0.022, 0.024, 0.02], 0.025),
  egg([0.036, 1.488, 0.05], [0.022, 0.024, 0.02], 0.025),
  // eye sockets, and the closed lids in them
  egg([-0.03, 1.5285, 0.09], [0.021, 0.0115, 0.015], 0.018, -0.08, true),
  egg([0.03, 1.5285, 0.09], [0.021, 0.0115, 0.015], 0.018, 0.08, true),
  egg([-0.0305, 1.5235, 0.0625], [0.0175, 0.0105, 0.0155], 0.007),
  egg([0.0305, 1.5235, 0.0625], [0.0175, 0.0105, 0.0155], 0.007),
  rod([-0.01, 1.543, 0.078], [-0.052, 1.546, 0.056], 0.006, 0.005, 0.014),
  rod([0.01, 1.543, 0.078], [0.052, 1.546, 0.056], 0.006, 0.005, 0.014),
  // nose and lips
  rod([0, 1.538, 0.076], [0, 1.501, 0.093], 0.0065, 0.0095, 0.012),
  egg([-0.01, 1.497, 0.083], [0.0075, 0.006, 0.008], 0.008),
  egg([0.01, 1.497, 0.083], [0.0075, 0.006, 0.008], 0.008),
  rod([-0.014, 1.4715, 0.0745], [0.014, 1.4715, 0.0745], 0.0052, 0.0052, 0.007),
  rod([-0.011, 1.4625, 0.0735], [0.011, 1.4625, 0.0735], 0.0056, 0.0056, 0.006),
];
/** An ear with a long lobe, on the side `s`. */
const ear = (s: 1 | -1): Solid[] => [
  egg([s * 0.0745, 1.519, -0.012], [0.0105, 0.031, 0.0195], 0.008, -s * 0.16),
  egg([s * 0.0705, 1.489, -0.004], [0.0075, 0.0125, 0.0095], 0.008),
  egg([s * 0.0865, 1.521, -0.009], [0.006, 0.0195, 0.0105], 0.006, -s * 0.16, true),
];

/** An arm's solids; `s` is 1 for the figure's left arm (at +x). */
function arm(s: 1 | -1): Solid[] {
  const m = (v: V3): V3 => (s === 1 ? v : mirror(v));
  return [
    egg(m([0.172, 1.322, -0.012]), [0.052, 0.062, 0.054], 0.03),
    rod(m(SHOULDER), m(ELBOW), 0.043, 0.035, 0.03),
    egg(m([0.212, 1.2, 0.012]), [0.032, 0.075, 0.032], 0.02, s * 0.37),
    rod(m(ELBOW), m([0.302, 0.94, 0.004]), 0.036, 0.03, 0.02),
    rod(m([0.284, 1.045, 0.0]), m([0.305, 0.93, 0.006]), 0.034, 0.024, 0.02),
    rod(m([0.302, 0.94, 0.004]), m(WRIST), 0.03, 0.0185, 0.02),
  ];
}

/**
 * A hand and wrist in its own frame, then placed: u towards the thumb, v towards the fingertips, w out of the back
 * of the hand. Both hands on show have the thumb at the visitor's right; `back` is 1 where the back faces out.
 */
interface HandFrame {
  o: V3;
  /** the way the fingers point, in the plane that faces the visitor, as an angle from straight down */
  turn: number;
  back: 1 | -1;
}
const RIGHT_HAND: HandFrame = { o: mirror(WRIST), turn: -0.215, back: 1 };
const LEFT_HAND: HandFrame = { o: WRIST, turn: 0.236, back: -1 };
const at = (h: HandFrame, u: number, v: number, w: number): V3 => {
  const c = Math.cos(h.turn);
  const s = Math.sin(h.turn);
  return [h.o[0] + u * c + v * s, h.o[1] + u * s - v * c, h.o[2] + w * h.back];
};

/** the same turn with its wrist at the origin, for directions */
const ZERO = (h: HandFrame): HandFrame => ({ ...h, o: [0, 0, 0] });

interface Finger {
  joints: [number, number, number][];
  r: [number, number];
}
/** fingers and thumb: knuckle, middle joint, end joint, tip (u, v, w), and the radius at the knuckle and the tip */
const FINGERS: Finger[] = [
  { joints: [[0.028, 0.086, 0.002], [0.0375, 0.123, -0.001], [0.0405, 0.146, -0.006], [0.0415, 0.161, -0.012]], r: [0.0089, 0.0073] },
  { joints: [[0.0085, 0.09, 0.003], [0.0115, 0.132, 0.0], [0.0115, 0.158, -0.006], [0.0115, 0.174, -0.013]], r: [0.0091, 0.0074] },
  { joints: [[-0.0105, 0.086, 0.002], [-0.0155, 0.124, -0.002], [-0.0175, 0.149, -0.009], [-0.018, 0.164, -0.016]], r: [0.0086, 0.007] },
  { joints: [[-0.0275, 0.077, -0.001], [-0.038, 0.105, -0.004], [-0.0415, 0.123, -0.01], [-0.043, 0.136, -0.016]], r: [0.0078, 0.0062] },
];
/** its end joint is 2.2 cm across: one cun */
const THUMB: Finger = { joints: [[0.024, 0.016, -0.009], [0.046, 0.05, -0.011], [0.0555, 0.081, -0.01], [0.0575, 0.1, -0.012]], r: [0.012, 0.0092] };
/** the index finger's hand bone (the second metacarpal), from base to knuckle */
const BONE: [V3, V3] = [[0.013, 0.02, 0.0078], [0.028, 0.086, 0.0056]];

function palm(h: HandFrame): Solid[] {
  const p = (u: number, v: number, w: number) => at(h, u, v, w);
  const lean = h.turn;
  return [
    // the wrist: two bones side by side
    rod(p(0.0095, -0.05, 0), p(0.0105, 0.012, 0), 0.0175, 0.0165, 0.015),
    rod(p(-0.0095, -0.05, 0), p(-0.0105, 0.012, 0), 0.0175, 0.0155, 0.015),
    // the bones of the hand
    rod(p(0.012, 0.018, 0), p(0.026, 0.084, 0), 0.0125, 0.0112, 0.014),
    rod(p(0.004, 0.016, 0), p(0.0085, 0.088, 0.001), 0.0135, 0.0115, 0.014),
    rod(p(-0.005, 0.016, 0), p(-0.0105, 0.084, 0), 0.013, 0.0112, 0.014),
    rod(p(-0.013, 0.018, -0.001), p(-0.026, 0.074, -0.002), 0.0125, 0.0106, 0.014),
    // their ridges and knuckles on the back
    rod(p(...BONE[0]), p(...BONE[1]), 0.0066, 0.0082, 0.006),
    rod(p(0.003, 0.03, 0.0112), p(0.0085, 0.09, 0.0078), 0.0036, 0.0062, 0.006),
    rod(p(-0.0055, 0.03, 0.0102), p(-0.0105, 0.085, 0.0064), 0.0034, 0.006, 0.006),
    rod(p(-0.013, 0.03, 0.0082), p(-0.026, 0.076, 0.0034), 0.0032, 0.0054, 0.006),
    // the ball of the thumb, the heel of the hand, and the soft place between thumb and index finger
    egg(p(0.026, 0.036, -0.012), [0.017, 0.028, 0.013], 0.014, lean + 0.45),
    egg(p(-0.019, 0.036, -0.01), [0.013, 0.03, 0.011], 0.014, lean - 0.12),
    egg(p(0.031, 0.052, -0.002), [0.0125, 0.024, 0.0095], 0.012, lean + 0.3),
    rod(p(0.024, 0.016, -0.009), p(0.046, 0.05, -0.011), 0.0125, 0.0112, 0.014),
  ];
}
const digit = (h: HandFrame, f: Finger): Solid[] => {
  const r = (i: number) => lerp(f.r[0], f.r[1], i / 3);
  const [a, b, c, d] = f.joints.map((j) => at(h, ...j));
  return [rod(a, b, r(0), r(0.9), 0.006), rod(b, c, r(1.1), r(2), 0.004), rod(c, d, r(2), r(3), 0.004), egg(b, [r(1) * 1.06, r(1) * 1.1, r(1) * 1.06], 0.004)];
};

/** The two tendons at the inside of the wrist, which stand out when a fist is made: the point lies between them. */
const TENDONS = (h: HandFrame): Solid[] => [
  rod(at(h, -0.006, -0.005, -0.0184), at(h, -0.0068, -0.05, -0.0182), 0.0032, 0.0034, 0.004),
  rod(at(h, 0.0064, -0.005, -0.0184), at(h, 0.0072, -0.05, -0.0182), 0.0032, 0.0034, 0.004),
  rod(at(h, -0.0068, -0.05, -0.0182), at(h, -0.0078, -0.1, -0.0152), 0.0034, 0.0026, 0.004),
  rod(at(h, 0.0072, -0.05, -0.0182), at(h, 0.0082, -0.1, -0.0152), 0.0034, 0.0026, 0.004),
];

/** The figure's right leg, at -x; the other is its mirror. The knee-eyes are the hollows beside the kneecap. */
const LEG: Solid[] = [
  rod([-0.088, 0.82, -0.002], [-0.09, 0.49, 0.002], 0.078, 0.052, 0.03),
  rod([-0.09, 0.5, 0.002], [-0.091, 0.4, -0.004], 0.05, 0.046, 0.03),
  rod([-0.091, 0.42, -0.004], [-0.095, 0.1, -0.012], 0.044, 0.0265, 0.03),
  egg([-0.094, 0.32, -0.036], [0.047, 0.1, 0.04], 0.03),
  // the kneecap, its ligament and the bump it is fixed to
  egg([-0.09, 0.46, 0.046], [0.024, 0.027, 0.0165], 0.012),
  rod([-0.09, 0.435, 0.0465], [-0.0895, 0.39, 0.0415], 0.0085, 0.0085, 0.01),
  egg([-0.1125, 0.425, 0.0475], [0.0095, 0.0105, 0.0085], 0.016, 0, true),
  egg([-0.0675, 0.425, 0.0475], [0.0095, 0.0105, 0.0085], 0.016, 0, true),
  // the front edge of the shin bone, and the muscle on its outer side
  rod([-0.0885, 0.39, 0.0385], [-0.0905, 0.13, 0.0135], 0.0065, 0.0055, 0.009),
  rod([-0.112, 0.375, 0.02], [-0.102, 0.2, 0.008], 0.0215, 0.013, 0.02),
  rod([-0.07, 0.36, 0.016], [-0.083, 0.2, 0.002], 0.019, 0.014, 0.02),
  egg([-0.1245, 0.088, -0.018], [0.011, 0.014, 0.013], 0.012),
  egg([-0.0675, 0.096, -0.008], [0.011, 0.014, 0.013], 0.012),
];
const TOES: { from: V3; to: V3; r: number }[] = [
  { from: [-0.084, 0.022, 0.1], to: [-0.085, 0.014, 0.146], r: 0.0135 },
  { from: [-0.106, 0.02, 0.1], to: [-0.109, 0.011, 0.145], r: 0.0098 },
  { from: [-0.122, 0.019, 0.095], to: [-0.127, 0.0105, 0.137], r: 0.0092 },
  { from: [-0.136, 0.018, 0.087], to: [-0.143, 0.01, 0.126], r: 0.0086 },
  { from: [-0.148, 0.017, 0.076], to: [-0.157, 0.0095, 0.111], r: 0.0084 },
];
const FOOT: Solid[] = [
  rod([-0.094, 0.13, -0.012], [-0.094, 0.055, -0.014], 0.028, 0.032, 0.03),
  egg([-0.094, 0.032, -0.035], [0.029, 0.034, 0.036], 0.03),
  rod([-0.094, 0.05, 0.0], [-0.104, 0.024, 0.085], 0.032, 0.02, 0.03),
  egg([-0.104, 0.02, 0.082], [0.044, 0.021, 0.036], 0.02, 0.05),
  egg([-0.1245, 0.088, -0.018], [0.011, 0.014, 0.013], 0.012),
  egg([-0.0675, 0.096, -0.008], [0.011, 0.014, 0.013], 0.012),
  ...TOES.map((t) => rod(t.from, t.to, t.r, t.r * 0.95, 0.008)),
];
const mirrored = (list: Solid[]): Solid[] => list.map((s) => ({ ...s, x: -s.x, d: (x, y, z) => s.d(-x, y, z) }));

/** how far the scored lines stand off the skin, so that the net's flat faces do not hide them */
const LIFT = 0.0009;

function sculpt(): THREE.BufferGeometry {
  const k = new Skin();
  const front: V3 = [0, 0, 1];
  const [armR, armL] = [arm(-1), arm(1)];
  // the trunk with both arms to below the elbow, then the neck and head from the same solids
  const body = [...TORSO.slice(0, -1), ...armR, ...armL, TORSO[TORSO.length - 1]];
  const AXES: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  k.block([...HEAD, ...body], new THREE.Vector3(-0.364, 0.945, -0.145), AXES, [24, 16, 10], 0.0305);
  k.net([...HEAD, ...body], ringsAlong([[0, 1.405, -0.01], [0, 1.45, 0], [0, 1.56, 0.0]], (s) => (s < 0.03 ? 0.014 : 0.0104), [false, true]), spread(32, 0.52), front, 0.15);
  for (const s of [-1, 1] as const) {
    const upper = s === 1 ? armL : armR;
    const m = (v: V3): V3 => (s === 1 ? v : mirror(v));
    const h = s === 1 ? LEFT_HAND : RIGHT_HAND;
    const wrist = palm(h);
    k.net([...HEAD, ...ear(s)], ringsAlong([[s * 0.0715, 1.487, -0.004], [s * 0.0745, 1.51, -0.01], [s * 0.0775, 1.542, -0.014]], 0.011, [true, true]), spread(12), [s, 0, 0], 0.022);
    // the lower arm with its tendons, close-knit where it is looked at
    const lower = [...upper, ...wrist, ...(s === 1 ? TENDONS(h) : [])];
    k.net(lower, ringsAlong([m([0.292, 0.975, 0.002]), at(h, 0, 0.008, 0)], s === 1 ? (d) => (d > 0.135 ? 0.0075 : 0.016) : 0.024, [false, false]), spread(s === 1 ? 30 : 15, s === 1 ? 0.62 : 0.2), front, 0.06);
    // the whole hand in one piece
    const fine = s === -1;
    const cell = fine ? 0.0068 : 0.0078;
    const [u, v, w] = [at(ZERO(h), 1, 0, 0), at(ZERO(h), 0, 1, 0), at(ZERO(h), 0, 0, 1)].map((x) => new THREE.Vector3(...x)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const count = (long: number) => Math.ceil(long / cell);
    k.block([...lower, ...[...FINGERS, THUMB].flatMap((f) => digit(h, f))], new THREE.Vector3(...at(h, -0.054, -0.002, -0.0365)), [u, v, w], [count(0.13), count(0.19), count(0.066)], cell);
    // the leg below the skirt, and the foot
    const leg = s === -1 ? LEG : mirrored(LEG);
    const foot = s === -1 ? FOOT : mirrored(FOOT);
    const g = (v: V3): V3 => (s === -1 ? v : mirror(v));
    k.net(leg, ringsAlong([g([-0.088, 0.655, 0]), g([-0.0905, 0.45, 0]), g([-0.0945, 0.11, -0.012])], fine ? (d) => (d > 0.15 && d < 0.27 ? 0.0085 : d < 0.33 ? 0.018 : 0.036) : 0.036, [false, false]), spread(fine ? 24 : 16, fine ? 0.45 : 0.2), front, 0.12);
    k.net(foot, ringsAlong([g([-0.094, 0.125, -0.012]), g([-0.094, 0.05, -0.014])], 0.025, [false, true]), spread(12), front, 0.07);
    k.net(foot, ringsAlong([g([-0.094, 0.036, -0.03]), g([-0.104, 0.021, 0.095])], 0.026, [true, true]), spread(12), [0, 1, 0], 0.06);
    for (const t of TOES) k.net(foot, ringsAlong([g(t.from), g(t.to)], 0.03, [false, true]), spread(7), [0, 1, 0], 0.02);
  }
  // lines scored in the wax: brows, closed eyes, lips
  for (const s of [-1, 1]) {
    k.line(HEAD, [[s * 0.012, 1.5475, 0.08], [s * 0.032, 1.5555, 0.07], [s * 0.054, 1.5485, 0.052]], front, 0.0052, LIFT);
    k.line(HEAD, [[s * 0.0145, 1.5205, 0.08], [s * 0.03, 1.516, 0.08], [s * 0.0465, 1.5215, 0.07]], front, 0.0036, 0.0016, 8);
    k.line(HEAD, [[s * 0.004, 1.4945, 0.09], [s * 0.0115, 1.4925, 0.085]], [0, -0.5, 1], 0.003, LIFT, 2);
  }
  k.line(HEAD, [[-0.018, 1.4685, 0.075], [0, 1.4665, 0.08], [0.018, 1.4685, 0.075]], front, 0.003, LIFT);
  // the creases of the wrist, the line the 0 of the strip goes on
  const wristSkin = [...arm(1), ...palm(LEFT_HAND), ...TENDONS(LEFT_HAND)];
  k.line(wristSkin, [at(LEFT_HAND, -0.024, 0.001, -0.02), at(LEFT_HAND, 0, 0.0, -0.02), at(LEFT_HAND, 0.024, 0.001, -0.02)], front, 0.0021, LIFT, 12);
  k.line(wristSkin, [at(LEFT_HAND, -0.02, 0.0065, -0.02), at(LEFT_HAND, 0, 0.006, -0.02), at(LEFT_HAND, 0.021, 0.0065, -0.02)], front, 0.0013, LIFT, 10);
  // the nails on the back of the other hand
  for (const f of [...FINGERS, THUMB]) {
    const d = f.joints[3];
    const wide = f.r[1] * 0.62;
    k.line(digit(RIGHT_HAND, f), [-1, -0.75, 0, 0.75, 1].map((x) => at(RIGHT_HAND, d[0] + x * wide, d[1] + 0.001 - 0.0072 * Math.sqrt(1 - x * x), d[2] + 0.005)), front, 0.0011, LIFT, 8);
  }
  // the lines of the palm
  const p = palm(LEFT_HAND);
  k.line(p, [at(LEFT_HAND, 0.036, 0.062, -0.02), at(LEFT_HAND, 0.014, 0.05, -0.02), at(LEFT_HAND, 0.007, 0.02, -0.02)], front, 0.0018, LIFT, 8);
  k.line(p, [at(LEFT_HAND, 0.036, 0.064, -0.02), at(LEFT_HAND, 0.01, 0.06, -0.02), at(LEFT_HAND, -0.022, 0.05, -0.02)], front, 0.0016, LIFT, 8);
  k.line(p, [at(LEFT_HAND, 0.02, 0.082, -0.02), at(LEFT_HAND, 0.0, 0.073, -0.02), at(LEFT_HAND, -0.032, 0.066, -0.02)], front, 0.0016, LIFT, 8);
  return k.build();
}

/* ================================================================== where things stand */

/** the figure's own origin, on top of its plinth */
const FIGURE = { x: -0.95, y: 0.255, z: -0.42 } as const;

/** The board of the fair test. Heights: levers, trays, chutes, rail, hoppers, names. */
const TEST = { x: 0.66, w: 1.54, bay: 0.5, tray: 0.087, z: -0.548, trayY: 0.79, back: -0.655 } as const;
const D = TRIAL.bead;
const TRAY_TOP = TEST.trayY + TRAY_ROWS * D;
const HOPPER_Y = TRAY_TOP + 0.13;
const HOPPER = { across: 11, deep: 4, tall: 0.14 } as const;
const RAIL = { y: TRAY_TOP + 0.045, z: -0.468 } as const;
const LEVER = { y: 0.69, z: -0.49, long: 0.115, up: 0.75, down: -0.6 } as const;
const bayX = (group: number): number => TEST.x + (group - 1) * TEST.bay;
/** the middle of a group's tray for patients helped (left) or not (right) */
const trayX = (group: number, helped: boolean): number => bayX(group) + (helped ? -TEST.tray : TEST.tray);
/** where the jaws of the bracket are parked: between the bays */
const PARKED = { left: TEST.x - 0.5 * TEST.bay, right: TEST.x + 0.5 * TEST.bay } as const;

const LACQUER = 0x6e2a1f;
const DARK = 0x47251a;
const TIMBER = 0x7a4327;
const BRASS = 0xd8ab4e;
const BRONZE = 0x6f5233;
const PATINA = 0x5c5138;
const TEAL = 0x1f6f82;
const GOLD = 0xf2a900;

export interface PointSpot {
  /** the place on the skin, the way out of the skin there, and the landmark the cun are counted from */
  spot: THREE.Vector3;
  out: THREE.Vector3;
  from: THREE.Vector3;
  /** where the landmark's tag hangs, clear of the place itself */
  tag: THREE.Vector3;
  /** unit directions of the two measures: along the limb and across it */
  along: THREE.Vector3;
  across: THREE.Vector3;
  /** the camera for this point; the needle, the strip and the stand are laid out in the picture's own directions */
  view: { position: V3; target: V3; fov: number };
  right: THREE.Vector3;
  up: THREE.Vector3;
  toEye: THREE.Vector3;
  /** where the needle's tip and the strip's 0 are while they wait on the stand */
  needleRest: THREE.Vector3;
  stripRest: THREE.Vector3;
}

export interface AcupunctureRig {
  root: THREE.Object3D;
  /** the waxed skin, for finding where a pointer meets it */
  skin: THREE.Mesh;
  points: Record<PointId, PointSpot>;
  /** the whole figure, to find the part of the body on */
  figureView: { position: V3; target: V3; fov: number };
  boardView: { position: V3; target: V3; fov: number };
  /** `figure` lies over the whole figure and `limb` over the part looked at (see `setLimb`) */
  grips: { figure: THREE.Object3D; limb: THREE.Object3D; strip: THREE.Object3D; levers: THREE.Object3D[]; jaws: { left: THREE.Object3D; right: THREE.Object3D } };
  /** A place on the skin in cun from a point's landmark. */
  measure(id: PointId, at: THREE.Vector3): Place;
  /** A place in the exhibit's space as the figure's own measures: metres from the middle of its feet. */
  onFigure(at: THREE.Vector3): { x: number; y: number };
  setLimb(id: PointId): void;
  /** The other way round: where on the skin a place in cun is. */
  placeAt(id: PointId, at: Place): THREE.Vector3;
  /** The needle: where its tip is and which way its handle points. */
  setNeedle(tip: THREE.Vector3, towards: THREE.Vector3): void;
  /** the strip laid on the limb for a point, or held straight with its 0 at a place */
  layStrip(id: PointId): void;
  holdStrip(id: PointId, zero: THREE.Vector3): void;
  /** slide the stand between two points' places: 0 at `a`, 1 at `b`; null is its resting place beside the figure */
  setStand(a: PointId | null, b: PointId | null, k: number): void;
  setBell(swing: number): void;
  /** the stream from a point: how much of it is out (0 to 1); null for none */
  setWater(id: PointId | null, grown: number, width: number): void;
  /** a point found: the wax has come away from its bronze rim */
  setFound(index: number, on: boolean): void;
  /** a dent where a wrong needle went in (the oldest gives way to the newest) */
  dent(at: THREE.Vector3): void;
  clearDents(): void;
  setLever(group: number, pulled: number): void;
  /** stand every bead of a group where it is a number of seconds after its lever was pulled; null is before */
  setBeads(group: number, beads: Bead[], seconds: number | null): void;
  /** colour the beads of a group's left column from one row up; null puts the colour back */
  gild(group: number, beads: Bead[], fromBead: number | null): void;
  /** the jaws: where each is along the rail, and how high its pointer rests */
  setJaws(leftX: number, leftY: number, rightX: number, rightY: number, joined: number): void;
  jawHome(jaw: 'left' | 'right'): number;
  columnX(group: number): number;
  columnTop(beads: number): number;
  leverTag(group: number, out: THREE.Vector3): THREE.Vector3;
  reset(): void;
  busy: boolean;
}

/** The waist cloth of the figure: a belt and a short pleated skirt. */
function cloth(): THREE.BufferGeometry {
  const rows: [number, number, number, number][] = [
    // height, half-width, half-depth, depth of the pleats
    [0.992, 0.139, 0.108, 0],
    [0.985, 0.15, 0.119, 0],
    [0.955, 0.152, 0.121, 0],
    [0.948, 0.146, 0.115, 0.002],
    [0.9, 0.17, 0.132, 0.005],
    [0.8, 0.189, 0.142, 0.008],
    [0.7, 0.2, 0.15, 0.012],
    [0.63, 0.206, 0.155, 0.015],
    [0.627, 0.19, 0.14, 0.015],
  ];
  const n = 60;
  const pos: number[] = [];
  const index: number[] = [];
  rows.forEach(([y, a, b, f], i) => {
    for (let j = 0; j < n; j++) {
      const t = (j / n) * TAU;
      const pleat = f * Math.cos(t * 12);
      const droop = i > 5 ? -0.007 * Math.cos(t * 12) : 0;
      pos.push(Math.sin(t) * (a + pleat), y + droop, Math.cos(t) * (b + pleat) - 0.004);
      if (i) {
        const [p, q] = [(i - 1) * n + j, (i - 1) * n + ((j + 1) % n)];
        index.push(p, p + n, q, q, p + n, q + n);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A round bead for next to nothing: two triangles that always face the camera and are lit as a ball. */
function beadMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0, alphaTest: 0.5, alphaToCoverage: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBall;')
      .replace(
        '#include <project_vertex>',
        `vBall = position.xy * 2.0;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvPosition.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * mvPosition;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBall;')
      .replace('#include <map_fragment>', 'float ballR = length(vBall) * 1.08;\ndiffuseColor.a = 1.5 - ballR;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vec3(vBall * 1.08, sqrt(max(0.02, 1.0 - ballR * ballR))));');
  };
  m.customProgramCacheKey = () => 'tcm-bead';
  return m;
}

const Y = new THREE.Vector3(0, 1, 0);
const ORDER: PointId[] = ['hegu', 'neiguan', 'zusanli'];

export function build(kit: ExhibitKit): Exhibit<AcupunctureRig> {
  const object = new THREE.Group();

  /* ------------------------------------------------------------ the figure */
  const waxed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.04, emissive: 0x2a1500, emissiveIntensity: 0.6 });
  const skin = new THREE.Mesh(sculpt(), waxed);
  skin.position.set(FIGURE.x, FIGURE.y, FIGURE.z);
  skin.receiveShadow = true;
  object.add(skin);
  const bronze = (g: THREE.BufferGeometry, colour: number) => kit.steel.add(g.translate(FIGURE.x, FIGURE.y, FIGURE.z), colour);
  bronze(cloth(), BRONZE);
  // the knot of the belt and its two hanging ends
  bronze(place(roundedBox(0.05, 0.034, 0.03, 0.012, 2), 0, 0.966, 0.126), PATINA);
  for (const s of [-1, 1]) bronze(place(roundedBox(0.026, 0.235, 0.008, 0.004, 1), s * 0.02, 0.835, 0.147, -0.1, 0, s * 0.05), PATINA);
  // hair drawn up into a knot, with its band and a pin
  bronze(place(new THREE.SphereGeometry(1, 26, 12, 0, TAU, 0, 1.78), 0, 1.551, -0.015, -0.72, 0, 0, [0.0785, 0.0885, 0.0975]), PATINA);
  bronze(place(new THREE.SphereGeometry(1, 14, 10), 0, 1.664, -0.034, 0, 0, 0, [0.034, 0.03, 0.034]), PATINA);
  bronze(place(new THREE.CylinderGeometry(0.026, 0.03, 0.016, 14), 0, 1.642, -0.032), BRASS);
  bronze(place(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 6), 0, 1.664, -0.034, 0, 0, Math.PI / 2 - 0.12), BRASS);

  /* ---- its plinth, with the basin the water runs into, and the lacquered frame behind ---- */
  const px = FIGURE.x;
  kit.timber.box(0.94, 0.05, 0.62, px, 0.025, FIGURE.z, DARK, 0, 'turn');
  kit.timber.box(0.84, 0.11, 0.54, px, 0.1, FIGURE.z, LACQUER, 0, 'turn');
  kit.timber.box(0.94, 0.045, 0.62, px, 0.175, FIGURE.z, TIMBER, 0, 'turn');
  const dish = [[0.99, 0.0], [1.02, 0.06], [1, 0.062], [0.96, 0.036], [0.9, 0.03], [0, 0.03]].map(([r, y]) => new THREE.Vector2(r, y));
  kit.steel.add(place(new THREE.LatheGeometry(dish, 20), px, 0.197, FIGURE.z + 0.02, 0, 0, 0, [0.34, 1, 0.235]), BRASS);
  kit.steel.add(place(new THREE.CylinderGeometry(1, 1.04, 0.026, 20), px, 0.24, FIGURE.z + 0.02, 0, 0, 0, [0.21, 1, 0.16]), BRONZE);
  const panel = { w: 0.96, h: 1.74, y: 1.12, z: -0.79 };
  for (const s of [-1, 1]) kit.timber.box(0.06, 2.1, 0.07, px + s * (panel.w / 2 + 0.03), 1.05, panel.z, LACQUER);
  for (const y of [panel.y - panel.h / 2 - 0.03, panel.y + panel.h / 2 + 0.03]) kit.timber.box(panel.w + 0.12, 0.06, 0.066, px, y, panel.z, LACQUER, 0, 'turn');
  kit.timber.box(panel.w + 0.3, 0.05, 0.1, px, 2.12, panel.z, DARK, 0, 'turn');
  kit.paint.box(panel.w, panel.h, 0.03, px, panel.y, panel.z - 0.01, 0xefe4cb);
  kit.plates.add(
    panel.w,
    panel.h,
    [px, panel.y, panel.z + 0.007],
    (c, w, h) => {
      const m = w / panel.w;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f1e7cf');
      g.addColorStop(1, '#e0cfa9');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#a8763a';
      c.lineWidth = 0.004 * m;
      c.strokeRect(0.025 * m, 0.025 * m, w - 0.05 * m, h - 0.05 * m);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#4a1f14';
      c.font = `700 ${0.088 * m}px ${ZH}`;
      [...'针灸铜人'].forEach((t, i) => c.fillText(t, 0.115 * m, (0.1 + i * 0.1) * m));
      c.fillStyle = '#7d2f22';
      c.font = `800 ${0.05 * m}px ${FONT}`;
      ['The bronze', 'examiner'].forEach((t, i) => c.fillText(t, w - 0.17 * m, (0.09 + i * 0.056) * m));
      c.fillStyle = '#4a3524';
      c.font = `700 ${0.034 * m}px ${BODY}`;
      ['after Wang Weiyi,', 'cast in 1027'].forEach((t, i) => c.fillText(t, w - 0.17 * m, (0.215 + i * 0.042) * m));
    },
    { px: 330 },
  );
  kit.colliders.push(boxCollider(px, 1, -0.55, 1.05, 2, 0.75));

  /* ------------------------------------------------------------ the three points and their views */
  const solids: Record<PointId, Solid[]> = {
    hegu: [...arm(-1), ...palm(RIGHT_HAND), ...digit(RIGHT_HAND, THUMB)],
    neiguan: [...arm(1), ...palm(LEFT_HAND), ...TENDONS(LEFT_HAND)],
    zusanli: LEG,
  };
  const toRoom = (v: THREE.Vector3): THREE.Vector3 => v.set(v.x + FIGURE.x, v.y + FIGURE.y, v.z + FIGURE.z);
  const makePoint = (id: PointId, from: V3, alongTo: V3, acrossTo: V3, middle: V3, eye: V3, tag: V3): PointSpot => {
    const p = EXAM.points.find((x) => x.id === id)!;
    const o = new THREE.Vector3(...from);
    const along = new THREE.Vector3(...alongTo).normalize();
    const across = new THREE.Vector3(...acrossTo).normalize();
    const face = across.clone().cross(along).normalize();
    if (face.z < 0) face.negate();
    const spot = settle(solids[id], o.clone().addScaledVector(along, p.along * CUN).addScaledVector(across, p.across * CUN), face);
    const out = slopeOf(solids[id], spot, new THREE.Vector3());
    const target = toRoom(new THREE.Vector3(...middle));
    const toEye = new THREE.Vector3(...eye).normalize();
    const right = Y.clone().cross(toEye).normalize();
    const up = toEye.clone().cross(right);
    const fov = 26;
    const position = target.clone().addScaledVector(toEye, 0.97);
    const lay = (r: number, u: number, e: number) => target.clone().addScaledVector(right, r).addScaledVector(up, u).addScaledVector(toEye, e);
    return {
      spot: toRoom(spot),
      out,
      from: toRoom(o),
      tag: toRoom(new THREE.Vector3(...tag)),
      along,
      across,
      view: { position: position.toArray(), target: target.toArray(), fov },
      right,
      up,
      toEye,
      needleRest: lay(0.036, -0.022, 0.06),
      // it hangs from the hook of the stand; on the arm its 0 is at the bottom, on the leg at the top
      stripRest: lay(0.086, alongTo[1] > 0 ? -0.03 : 0.068, 0.035),
    };
  };
  const boneMid = at(RIGHT_HAND, (BONE[0][0] + BONE[1][0]) / 2, (BONE[0][1] + BONE[1][1]) / 2, 0.01);
  const [b0, b1] = BONE.map((b) => at(RIGHT_HAND, ...b));
  const boneWay: V3 = [b1[0] - b0[0], b1[1] - b0[1], 0];
  const crest: V3 = [-0.089, 0.425, 0.05];
  const points: Record<PointId, PointSpot> = {
    hegu: makePoint('hegu', boneMid, boneWay, [-boneWay[1], boneWay[0], 0], at(RIGHT_HAND, 0.028, 0.066, 0), [0.12, 0.16, 1], at(RIGHT_HAND, 0.056, 0.182, 0)),
    neiguan: makePoint('neiguan', at(LEFT_HAND, 0, 0, -0.02), at(ZERO(LEFT_HAND), 0, -1, 0), at(ZERO(LEFT_HAND), 1, 0, 0), at(LEFT_HAND, 0.02, -0.026, -0.02), [0.04, 0.14, 1], at(LEFT_HAND, -0.05, 0, 0)),
    zusanli: makePoint('zusanli', crest, [-0.006, -1, -0.09], [-0.82, 0, -0.45], [-0.082, 0.386, 0.035], [-0.42, 0.16, 1], [-0.14, 0.42, 0.04]),
  };

  /* ------------------------------------------------------------ the board of the fair test */
  const T = TEST;
  const top = HOPPER_Y + HOPPER.tall;
  const boardTop = 2.06;
  for (const s of [-1, 1]) {
    kit.timber.box(0.06, boardTop, 0.12, T.x + s * (T.w / 2), boardTop / 2, T.back + 0.05, LACQUER);
    kit.timber.box(0.09, 0.05, 0.42, T.x + s * (T.w / 2), 0.025, -0.5, DARK, 0, 'turn');
  }
  kit.timber.box(T.w + 0.16, 0.05, 0.16, T.x, boardTop + 0.02, T.back + 0.05, DARK, 0, 'turn');
  kit.timber.box(T.w, 0.055, 0.2, T.x, T.trayY - 0.0275, T.back + 0.1, TIMBER, 0, 'turn');
  kit.timber.box(T.w, 0.05, 0.12, T.x, 0.585, T.back + 0.05, LACQUER, 0, 'turn');
  kit.paint.box(T.w, boardTop - 0.6, 0.03, T.x, (boardTop + 0.6) / 2, T.back, 0xe9dcc0);
  kit.colliders.push(boxCollider(T.x, 1, -0.56, T.w + 0.1, 2, 0.3));
  // what is printed on the board: the question, the names, the trays with their channels, and yes and no under them
  const face = { from: 0.62, to: boardTop };
  kit.plates.add(
    T.w - 0.06,
    face.to - face.from,
    [T.x, (face.from + face.to) / 2, T.back + 0.0165],
    (c, w, h) => {
      const m = w / (T.w - 0.06);
      const X = (x: number) => (x - T.x) * m + w / 2;
      const Yy = (y: number) => (face.to - y) * m;
      c.fillStyle = '#efe4cb';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#5a2418';
      c.fillRect(0, 0, w, Yy(1.942));
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${0.052 * m}px ${FONT}`;
      c.fillText('A fair test: is the pain at least halved?', w / 2, Yy(2.022), w * 0.95);
      c.font = `600 ${0.033 * m}px ${BODY}`;
      c.fillText('200 patients in each group, worked out from the average of 29 trials', w / 2, Yy(1.968), w * 0.96);
      // the question again, between the levers, for a visitor whose view of the header is covered
      c.fillStyle = '#4a1f14';
      c.font = `700 ${0.04 * m}px ${BODY}`;
      for (const s of [-1, 1]) c.fillText('Pain at least halved?', X(T.x + s * 0.25), Yy(0.672), 0.4 * m);
      TRIAL.groups.forEach((g, k) => {
        c.fillStyle = '#4a1f14';
        c.font = `800 ${0.064 * m}px ${FONT}`;
        c.textAlign = 'center';
        c.fillText(g.board, X(bayX(k)), Yy(1.9), 0.44 * m);
        for (const helped of [true, false]) {
          const x = trayX(k, helped) - (D * TRIAL.perRow) / 2;
          const wide = D * TRIAL.perRow;
          c.fillStyle = helped ? '#8fbd9d' : '#cdb79d';
          c.fillRect(X(x), Yy(TRAY_TOP), wide * m, (TRAY_TOP - T.trayY) * m);
          c.fillStyle = 'rgba(60, 40, 25, 0.16)';
          for (let i = 1; i < TRIAL.perRow; i++) c.fillRect(X(x + i * D) - 0.001 * m, Yy(TRAY_TOP), 0.002 * m, (TRAY_TOP - T.trayY) * m);
          c.fillStyle = 'rgba(255, 255, 255, 0.55)';
          for (let r = 4; r < TRAY_ROWS; r += 4) c.fillRect(X(x), Yy(T.trayY + r * D) - 0.0012 * m, wide * m, 0.0024 * m);
        }
        // the chutes from the hopper to the trays
        c.strokeStyle = '#a8763a';
        c.lineWidth = 0.007 * m;
        c.lineJoin = 'round';
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(X(bayX(k) + s * 0.028), Yy(HOPPER_Y));
          c.lineTo(X(bayX(k) + s * (T.tray + 0.068)), Yy(TRAY_TOP + 0.035));
          c.lineTo(X(bayX(k) + s * (T.tray + 0.068)), Yy(TRAY_TOP));
          c.stroke();
        }
        c.beginPath();
        c.moveTo(X(bayX(k) - 0.02), Yy(TRAY_TOP));
        c.lineTo(X(bayX(k)), Yy(HOPPER_Y - 0.045));
        c.lineTo(X(bayX(k) + 0.02), Yy(TRAY_TOP));
        c.stroke();
      });
    },
    { px: 620 },
  );
  // the glass fronts: clear, with two slanting gleams on each, so that the beads behind them stay easy to see
  const clear = { pos: [] as number[], col: [] as number[], index: [] as number[] };
  const pane = (x: number, y: number, w: number, h: number) => {
    const quad = (bl: number, br: number, tr: number, tl: number, bottom: number, topAt: number, a: number, dz: number) => {
      const n = clear.pos.length / 3;
      [[bl, bottom], [br, bottom], [tr, topAt], [tl, topAt]].forEach(([u, v]) => {
        clear.pos.push(x + u * w, y + v * h, T.z + 0.021 + dz);
        clear.col.push(1, 1, 1, a);
      });
      clear.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const lean = (0.36 * h) / w > 0.6 ? 0.6 : 0.3;
    quad(-0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.07, 0);
    quad(-0.5, -0.5 + 0.1, -0.4 + lean, -0.5 + lean, 0.1, 0.5, 0.16, 0.0005);
    quad(-0.32, -0.26, -0.26 + lean, -0.32 + lean, 0.1, 0.5, 0.12, 0.0005);
  };
  TRIAL.groups.forEach((_, k) => {
    for (const helped of [true, false]) {
      const x = trayX(k, helped);
      const half = (D * TRIAL.perRow) / 2 + 0.004;
      for (const s of [-1, 1]) kit.timber.box(0.008, TRAY_TOP - T.trayY, 0.05, x + s * half, (TRAY_TOP + T.trayY) / 2, T.z - 0.012, TIMBER);
      pane(x, (TRAY_TOP + T.trayY) / 2, half * 2, TRAY_TOP - T.trayY);
      kit.plates.add(0.13, 0.05, [x, T.trayY - 0.0275, T.back + 0.2005], (c, w, h) => {
        c.fillStyle = helped ? '#2f6b46' : '#7a5232';
        c.beginPath();
        c.roundRect(0, 0, w, h, h * 0.2);
        c.fill();
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${h * 0.78}px ${FONT}`;
        c.fillText(helped ? 'YES' : 'NO', w / 2, h * 0.55);
      }, { px: 520 });
    }
    // the hopper: a glass box with a brass rim and a brass throat
    const wide = HOPPER.across * D + 0.012;
    const cx = bayX(k);
    const deep = HOPPER.deep * D + 0.004;
    const cz = T.z + 0.02 - deep / 2;
    pane(cx, HOPPER_Y + HOPPER.tall / 2, wide, HOPPER.tall);
    for (const s of [-1, 1]) kit.steel.box(0.008, HOPPER.tall, deep, cx + s * (wide / 2 + 0.002), HOPPER_Y + HOPPER.tall / 2, cz, BRASS);
    kit.steel.box(wide + 0.016, 0.01, deep, cx, top + 0.004, cz, BRASS);
    for (const s of [-1, 1]) kit.steel.box(wide / 2 - 0.028, 0.01, deep, cx + s * (wide / 4 + 0.016), HOPPER_Y - 0.006, cz, BRASS);
    // the rod that joins the lever to the gate
    kit.steel.box(0.008, HOPPER_Y - 0.05 - LEVER.y, 0.008, cx, (HOPPER_Y - 0.05 + LEVER.y) / 2, T.z + 0.028, 0xb98f3f);
    kit.steel.box(0.07, 0.05, 0.05, cx, LEVER.y, LEVER.z - 0.04, DARK);
    kit.steel.box(0.03, 0.03, 0.14, cx, LEVER.y, LEVER.z - 0.09, 0xb98f3f);
  });
  const paneGeo = new THREE.BufferGeometry();
  paneGeo.setAttribute('position', new THREE.Float32BufferAttribute(clear.pos, 3));
  paneGeo.setAttribute('color', new THREE.Float32BufferAttribute(clear.col, 4));
  paneGeo.setIndex(clear.index);
  const paneMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  object.add(new THREE.Mesh(paneGeo, paneMaterial));
  // the rail of the bracket
  kit.steel.add(place(new THREE.CylinderGeometry(0.007, 0.007, T.w - 0.06, 10), T.x, RAIL.y, RAIL.z, 0, 0, Math.PI / 2), BRASS);
  for (const s of [-1, 1]) kit.steel.box(0.024, 0.036, RAIL.z - T.back, T.x + s * (T.w / 2 - 0.035), RAIL.y, (RAIL.z + T.back) / 2, BRASS);

  /* ------------------------------------------------------------ what moves: one mesh */
  const mv = new Movers();
  // the stand: its foot, its pole, and the tray with a cushion, an upright and a hook
  const foot = mv.add([[new THREE.CylinderGeometry(0.09, 0.1, 0.018, 20).translate(0, 0.009, 0), 0x9a7430], [new THREE.CylinderGeometry(0.02, 0.03, 0.03, 12).translate(0, 0.03, 0), 0x9a7430]]);
  const pole = mv.add([[new THREE.CylinderGeometry(0.006, 0.006, 1, 8).translate(0, 0.5, 0), BRASS]]);
  const tray = mv.add([
    [roundedBox(0.078, 0.009, 0.056, 0.004, 1), DARK],
    [roundedBox(0.066, 0.01, 0.044, 0.005, 1).translate(0, 0.006, 0), 0xa8322b],
    [new THREE.CylinderGeometry(0.0022, 0.0022, 0.135, 6).translate(0.034, 0.0675, -0.024), BRASS],
    [new THREE.BoxGeometry(0.046, 0.003, 0.003).translate(0.018, 0.135, -0.024), BRASS],
  ]);
  // the bell hangs from its loop
  const bellShape = [[0.0015, 0], [0.0075, -0.002], [0.0088, -0.009], [0.0115, -0.0165], [0.0105, -0.017], [0.007, -0.009]].map(([r, y]) => new THREE.Vector2(r, y));
  const bell = mv.add([[new THREE.LatheGeometry(bellShape, 14), 0xe8bf55], [new THREE.SphereGeometry(0.0026, 6, 4).translate(0, -0.0165, 0), 0x6b4a1c]]);
  // the needle: its tip at the origin, its handle up the y axis
  const wound = Array.from({ length: 9 }, (_, i): [THREE.BufferGeometry, number] => [new THREE.CylinderGeometry(0.00235, 0.00235, 0.0021, 7).translate(0, 0.0585 + i * 0.0042, 0), 0xf0cd74]);
  const needle = mv.add([
    [new THREE.CylinderGeometry(0.00085, 0.00005, 0.007, 6).translate(0, 0.0035, 0), 0xf3dc9a],
    [new THREE.CylinderGeometry(0.00085, 0.00085, 0.052, 6).translate(0, 0.033, 0), 0xf3dc9a],
    [new THREE.CylinderGeometry(0.0017, 0.0017, 0.038, 7).translate(0, 0.0755, 0), 0xa87a2c],
    ...wound,
    [new THREE.TorusGeometry(0.0034, 0.0009, 5, 12).translate(0, 0.0975, 0), 0xf0cd74],
  ]);
  const levers = TRIAL.groups.map(() =>
    mv.add([
      [new THREE.CylinderGeometry(0.0065, 0.008, LEVER.long, 8).translate(0, LEVER.long / 2, 0), BRASS],
      [new THREE.SphereGeometry(0.026, 12, 8).translate(0, LEVER.long, 0), 0xb0342a],
      [new THREE.CylinderGeometry(0.014, 0.014, 0.05, 10).rotateZ(Math.PI / 2), 0x9a7430],
    ]),
  );
  // the bracket: two sliders, two rods, two pointers, and the bar that joins them once both stand on a column
  const slider = [0, 1].map(() => mv.add([[roundedBox(0.05, 0.05, 0.034, 0.01, 1), 0xe3b352], [new THREE.SphereGeometry(0.026, 12, 8).translate(0, 0, 0.034), 0x1c6ea4]]));
  const drop = [0, 1].map(() => mv.add([[new THREE.BoxGeometry(0.012, 1, 0.006).translate(0, -0.5, 0), 0x9a6a1e]]));
  const pointer = [0, 1].map(() => mv.add([[new THREE.BoxGeometry(0.15, 0.01, 0.012), 0x9a6a1e]]));
  const bar = mv.add([[new THREE.BoxGeometry(1, 0.011, 0.008), 0x1c6ea4]]);
  const moving = mv.build();
  object.add(moving);

  /* ---- the brass strip, marked in cun ---- */
  const SEG = 20;
  const STRIP = { wide: 0.0145, over: 0.35 };
  // two strips side by side on one picture: with the 0 at the top, and with the 0 at the bottom, so that the
  // numbers stand upright both down the leg and up the arm
  const stripTex = document.createElement('canvas');
  const wide = 96;
  stripTex.width = wide * 2;
  stripTex.height = Math.round((wide * (EXAM.strip + STRIP.over * 2) * CUN) / STRIP.wide);
  {
    const c = stripTex.getContext('2d')!;
    const h = stripTex.height;
    const per = h / (EXAM.strip + STRIP.over * 2);
    for (const x of [0, wide]) {
      const g = c.createLinearGradient(x, 0, x + wide, 0);
      g.addColorStop(0, '#c9973a');
      g.addColorStop(0.45, '#f4d484');
      g.addColorStop(1, '#c08c31');
      c.fillStyle = g;
      c.fillRect(x, 0, wide, h);
      c.fillStyle = '#2b1708';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 68px ${FONT}`;
      for (let i = 0; i <= EXAM.strip * 2; i++) {
        const y = (STRIP.over + i / 2) * per;
        const whole = i % 2 === 0;
        // a whole cun has a line at each edge with its number between them
        for (const edge of [0, 1]) c.fillRect(x + (edge ? wide * (whole ? 0.76 : 0.86) : 0), y - 3, wide * (whole ? 0.24 : 0.14), 6);
        if (whole) c.fillText(String(x ? EXAM.strip - i / 2 : i / 2), x + wide / 2, y + 4);
      }
    }
  }
  const stripMap = new THREE.CanvasTexture(stripTex);
  stripMap.colorSpace = THREE.SRGBColorSpace;
  stripMap.anisotropy = 8;
  const stripMaterial = new THREE.MeshStandardMaterial({ map: stripMap, roughness: 0.38, metalness: 0.35, side: THREE.DoubleSide });
  const stripGeo = new THREE.PlaneGeometry(1, 1, 1, SEG);
  const strip = new THREE.Mesh(stripGeo, stripMaterial);
  strip.frustumCulled = false;
  object.add(strip);
  /** Put the two edges of the strip where `edge` says: s is in cun from its 0, side is -1 (left in the picture) or 1. */
  const shapeStrip = (edge: (s: number, side: number, out: THREE.Vector3) => void) => {
    const p = stripGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i <= SEG; i++) {
      const s = -STRIP.over + (i / SEG) * (EXAM.strip + STRIP.over * 2);
      for (const side of [-1, 1]) {
        edge(s, side, v);
        p.setXYZ(i * 2 + (side + 1) / 2, v.x, v.y, v.z);
      }
    }
    p.needsUpdate = true;
    stripGeo.computeVertexNormals();
  };
  /** which way up the numbers are: `up` for a strip that runs from its 0 upwards */
  const numbers = (up: boolean) => {
    const uv = stripGeo.attributes.uv;
    for (let i = 0; i <= SEG; i++)
      for (const j of [0, 1]) uv.setXY(i * 2 + j, up ? 0.5 + (1 - j) / 2 : j / 2, up ? i / SEG : 1 - i / SEG);
    uv.needsUpdate = true;
  };
  /** the strip on the limb: worked out once for each point, following the skin */
  const laid = {} as Record<PointId, Float32Array>;
  for (const id of ['neiguan', 'zusanli'] as const) {
    const q = points[id];
    // beside the tendons on the little-finger side, or down the shin's front edge
    const beside = id === 'neiguan' ? -0.0184 : 0;
    // on the arm the 0 is at the wrist and the numbers run up it, so the strip's left edge is at the picture's right
    const flip = id === 'neiguan' ? -1 : 1;
    const wayOut: V3 = id === 'neiguan' ? [-0.35, 0, 1] : [-0.12, 0, 1];
    const hand = new THREE.Vector3(id === 'neiguan' ? q.across.x : 1, id === 'neiguan' ? q.across.y : 0, 0);
    const n = new THREE.Vector3();
    const width = new THREE.Vector3();
    shapeStrip((s, side, out) => {
      out.copy(q.from).addScaledVector(q.along, s * CUN).addScaledVector(hand, beside);
      out.set(out.x - FIGURE.x, out.y - FIGURE.y, out.z - FIGURE.z);
      settle(solids[id], out, n.set(...wayOut).normalize());
      slopeOf(solids[id], out, n);
      // it bends along the limb but stays flat across, resting on its middle line
      width.copy(hand).addScaledVector(n, -hand.dot(n)).normalize();
      out.addScaledVector(n, 0.0022).addScaledVector(width, (side * flip * STRIP.wide) / 2);
      toRoom(out);
    });
    laid[id] = new Float32Array(stripGeo.attributes.position.array);
  }

  /* ---- the water ---- */
  const RINGS = 18;
  const SIDES = 6;
  const waterGeo = new THREE.CylinderGeometry(1, 1, 1, SIDES, RINGS, true);
  const waterMaterial = new THREE.MeshStandardMaterial({ color: 0xc9ecf6, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.78, emissive: 0x2a6a80, emissiveIntensity: 0.25, depthWrite: false });
  const water = new THREE.Mesh(waterGeo, waterMaterial);
  water.frustumCulled = false;
  water.visible = false;
  object.add(water);

  /* ---- the marks: a bronze rim at each point found, and dents in the wax where a needle went in wrong ---- */
  const DENTS = 4;
  const markShape = [[0, -0.5], [0.3, -0.42], [0.62, 0.1], [0.84, 0.16], [1, -0.02]].map(([r, y]) => new THREE.Vector2(r, y));
  const markGeo = new THREE.LatheGeometry(markShape, 10);
  const markMaterial = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide });
  const marks = new THREE.InstancedMesh(markGeo, markMaterial, 3 + DENTS);
  marks.frustumCulled = false;
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const v3 = new THREE.Vector3();
  const w3 = new THREE.Vector3();
  for (let i = 0; i < 3 + DENTS; i++) {
    marks.setMatrixAt(i, none);
    marks.setColorAt(i, new THREE.Color(i < 3 ? 0x8a6236 : 0xb9781f));
  }
  object.add(marks);
  let nextDent = 0;
  const mark = (i: number, p: THREE.Vector3, out: THREE.Vector3, size: number) => {
    marks.setMatrixAt(i, m4.compose(v3.copy(p).addScaledVector(out, size * 0.1), q4.setFromUnitVectors(Y, out), w3.set(size, size, size)));
    marks.instanceMatrix.needsUpdate = true;
  };

  /* ---- the beads ---- */
  const N = TRIAL.patients;
  const beadGeo = new THREE.PlaneGeometry(1, 1);
  const beadStuff = beadMaterial();
  const beads = new THREE.InstancedMesh(beadGeo, beadStuff, N * TRIAL.groups.length);
  beads.boundingSphere = new THREE.Sphere(new THREE.Vector3(T.x, 1.3, T.z), 1.2);
  const plain = new THREE.Color(TEAL);
  const gold = new THREE.Color(GOLD);
  for (let i = 0; i < beads.count; i++) beads.setColorAt(i, plain);
  object.add(beads);
  const PER_ROW = HOPPER.across * HOPPER.deep;

  /* ---- what a hand takes hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const box = (w: number, h: number, d: number) => {
    const g = grip(unseen, w, h, d);
    object.add(g);
    return g;
  };
  const figureGrip = box(1.06, 1.84, 0.02);
  figureGrip.position.set(FIGURE.x, FIGURE.y + 0.86, FIGURE.z);
  const limbGrip = box(0.4, 0.4, 0.004);
  const stripGrip = box(0.022, (EXAM.strip + 0.7) * CUN, 0.01);
  const leverGrips = TRIAL.groups.map((_, k) => {
    const g = box(0.24, 0.2, 0.1);
    g.position.set(bayX(k), LEVER.y + 0.01, LEVER.z + 0.08);
    return g;
  });
  const jawGrips = { left: box(0.15, 0.2, 0.06), right: box(0.15, 0.2, 0.06) };

  const place4 = (part: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0) => mv.matrix(part, m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(w3.set(1, 0, 0), rx), one.set(sx, sy, sz)));
  const trayAt = new THREE.Vector3();
  const trayTurn = new THREE.Quaternion();
  let swing = 0;
  /** the stand's place for a point: under the waiting needle, turned to the camera; at rest it is beside the figure */
  const standFor = (id: PointId | null, p: THREE.Vector3, turn: THREE.Quaternion) => {
    if (!id) {
      p.set(-0.33, 0.98, -0.16);
      turn.identity();
      return;
    }
    const q = points[id];
    p.set(...q.view.target).addScaledVector(q.right, 0.066).addScaledVector(q.up, -0.066).addScaledVector(q.toEye, 0.028);
    turn.setFromAxisAngle(Y, Math.atan2(q.toEye.x, q.toEye.z));
  };
  const drawStand = () => {
    mv.matrix(tray, m4.compose(trayAt, trayTurn, one.set(1, 1, 1)));
    place4(pole, trayAt.x, 0.03, trayAt.z, 1, Math.max(0.05, trayAt.y - 0.034), 1);
    place4(foot, trayAt.x, 0, trayAt.z);
    const hook = v3.set(-0.0035, 0.1335, -0.024).applyQuaternion(trayTurn).add(trayAt);
    mv.matrix(bell, new THREE.Matrix4().compose(hook, trayTurn.clone().multiply(q4.setFromAxisAngle(new THREE.Vector3(0, 0, 1), swing)), new THREE.Vector3(1, 1, 1)));
  };
  /** the needle and the strip as they wait on the stand at its resting place */
  const REST = { needle: new THREE.Vector3(-0.36, 1.01, -0.135), way: new THREE.Vector3(0.7, -0.12, 0.45).normalize(), strip: new THREE.Vector3(-0.31, 1.118, -0.18) };

  const rig: AcupunctureRig = {
    root: object,
    skin,
    points,
    figureView: { position: [FIGURE.x, 1.62, 3.92], target: [FIGURE.x, 1.36, FIGURE.z], fov: 46 },
    boardView: { position: [T.x, 1.54, 3.2], target: [T.x, 1.394, T.z], fov: 46 },
    grips: { figure: figureGrip, limb: limbGrip, strip: stripGrip, levers: leverGrips, jaws: jawGrips },
    busy: false,
    measure(id, p) {
      const q = points[id];
      v3.copy(p).sub(q.from);
      // somewhere else on the body altogether
      const away = Math.abs(w3.copy(q.across).cross(q.along).dot(v3));
      return { along: v3.dot(q.along) / CUN, across: away > 0.05 ? 9 : v3.dot(q.across) / CUN };
    },
    onFigure: (p) => ({ x: p.x - FIGURE.x, y: p.y - FIGURE.y }),
    setLimb(id) {
      limbGrip.position.set(...points[id].view.target);
    },
    placeAt(id, at) {
      const q = points[id];
      const out = new THREE.Vector3().copy(q.from).addScaledVector(q.along, at.along * CUN).addScaledVector(q.across, at.across * CUN);
      out.set(out.x - FIGURE.x, out.y - FIGURE.y, out.z - FIGURE.z);
      const face = q.across.clone().cross(q.along).normalize();
      return toRoom(settle(solids[id], out, face.z < 0 ? face.negate() : face));
    },
    setNeedle(tip, towards) {
      mv.matrix(needle, m4.compose(tip, q4.setFromUnitVectors(Y, towards), one.set(1, 1, 1)));
    },
    layStrip(id) {
      const src = laid[id];
      if (!src) return;
      numbers(id === 'neiguan');
      (stripGeo.attributes.position.array as Float32Array).set(src);
      stripGeo.attributes.position.needsUpdate = true;
      stripGeo.computeVertexNormals();
      const q = points[id];
      stripGrip.position.copy(q.from).addScaledVector(q.along, (EXAM.strip / 2) * CUN);
    },
    holdStrip(id, zero) {
      numbers(id === 'neiguan');
      const q = points[id];
      const flip = id === 'neiguan' ? -1 : 1;
      const way = w3.copy(q.along).addScaledVector(q.toEye, -q.along.dot(q.toEye)).normalize().clone();
      const side = way.clone().cross(q.toEye).normalize();
      if (side.dot(q.right) * flip < 0) side.negate();
      shapeStrip((s, k, out) => out.copy(zero).addScaledVector(way, s * CUN).addScaledVector(side, (k * STRIP.wide) / 2));
      stripGrip.position.copy(zero).addScaledVector(way, (EXAM.strip / 2) * CUN);
    },
    setStand(a, b, k) {
      const p = new THREE.Vector3();
      const turn = new THREE.Quaternion();
      standFor(a, trayAt, trayTurn);
      standFor(b, p, turn);
      trayAt.lerp(p, k);
      trayTurn.slerp(turn, k);
      drawStand();
    },
    setBell(angle) {
      swing = angle;
      drawStand();
    },
    setWater(id, grown, width) {
      water.visible = id !== null && grown > 0.01 && width > 0.02;
      if (!water.visible || !id) return;
      const q = points[id];
      // out of the point at about 0.4 m/s, then falling freely into the basin
      const v = w3.copy(q.out).multiplyScalar(0.42);
      const floor = FIGURE.y + 0.004;
      const drop = q.spot.y - floor;
      const end = (v.y + Math.sqrt(v.y * v.y + 2 * G * drop)) / G;
      const p = waterGeo.attributes.position;
      const c = new THREE.Vector3();
      const way = new THREE.Vector3();
      const side = new THREE.Vector3();
      const other = new THREE.Vector3();
      for (let i = 0; i <= RINGS; i++) {
        const t = end * Math.min(i / RINGS, grown);
        c.copy(q.spot).addScaledVector(v, t);
        c.y -= 0.5 * G * t * t;
        way.copy(v);
        way.y -= G * t;
        way.normalize();
        side.set(1, 0, 0).addScaledVector(way, -way.x).normalize();
        other.copy(way).cross(side);
        // falling water speeds up, so the stream gets thinner
        const r = 0.0021 * width * Math.max(0.6, 1 - 0.4 * (t / end));
        for (let j = 0; j <= SIDES; j++) {
          const a = (j / SIDES) * TAU;
          p.setXYZ(i * (SIDES + 1) + j, c.x + (side.x * Math.cos(a) + other.x * Math.sin(a)) * r, c.y + (side.y * Math.cos(a) + other.y * Math.sin(a)) * r, c.z + (side.z * Math.cos(a) + other.z * Math.sin(a)) * r);
        }
      }
      p.needsUpdate = true;
      waterGeo.computeVertexNormals();
    },
    setFound(index, on) {
      if (on) mark(index, points[ORDER[index]].spot, points[ORDER[index]].out, 0.0062);
      else {
        marks.setMatrixAt(index, none);
        marks.instanceMatrix.needsUpdate = true;
      }
    },
    dent(p) {
      const local = new THREE.Vector3(p.x - FIGURE.x, p.y - FIGURE.y, p.z - FIGURE.z);
      const all = [...solids.hegu, ...solids.neiguan, ...solids.zusanli];
      mark(3 + (nextDent++ % DENTS), p, slopeOf(all, local, new THREE.Vector3()), 0.0032);
    },
    clearDents() {
      for (let i = 0; i < DENTS; i++) marks.setMatrixAt(3 + i, none);
      marks.instanceMatrix.needsUpdate = true;
      nextDent = 0;
    },
    setLever(group, pulled) {
      place4(levers[group], bayX(group), LEVER.y, LEVER.z, 1, 1, 1, lerp(LEVER.up, Math.PI + LEVER.down, pulled));
    },
    setBeads(group, list, seconds) {
      const cx = bayX(group);
      const gone = seconds === null ? 0 : Math.min(N, seconds / TRIAL.gap);
      const e = m4.elements;
      m4.makeScale(D * 1.06, D * 1.06, D * 1.06);
      for (let i = 0; i < N; i++) {
        const b = list[i];
        const row = Math.floor(i / PER_ROW);
        const x0 = cx + ((i % HOPPER.across) - (HOPPER.across - 1) / 2) * D;
        const z0 = T.z - (Math.floor(i / HOPPER.across) % HOPPER.deep) * D * 0.98;
        const y0 = HOPPER_Y + D * (0.5 + Math.max(0, row - gone / PER_ROW));
        let x = x0;
        let y = y0;
        let z = z0;
        if (seconds !== null && seconds > b.leaves) {
          const tx = trayX(group, b.helped) + (b.channel - (TRIAL.perRow - 1) / 2) * D;
          if (seconds < b.enters) {
            // out of the throat, then down a chute
            const u = (seconds - b.leaves) / LEAD;
            const a = clamp(u / 0.4, 0, 1);
            const c = clamp((u - 0.4) / 0.6, 0, 1);
            x = lerp(lerp(x0, cx, smooth(0, 1, a)), tx, c);
            y = lerp(lerp(y0, HOPPER_Y - D, a), TRAY_TOP, c * c);
            z = lerp(z0, T.z, a);
          } else {
            const t = seconds - b.enters;
            x = tx;
            y = Math.max(T.trayY + (b.row + 0.5) * D, TRAY_TOP - 0.5 * G * t * t);
            z = T.z;
          }
        }
        e[12] = x;
        e[13] = y;
        e[14] = z;
        beads.setMatrixAt(group * N + i, m4);
      }
      beads.instanceMatrix.needsUpdate = true;
    },
    gild(group, list, fromBead) {
      for (let i = 0; i < N; i++) {
        const b = list[i];
        beads.setColorAt(group * N + i, fromBead !== null && b.helped && b.row * TRIAL.perRow >= fromBead ? gold : plain);
      }
      if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    },
    setJaws(lx, ly, rx, ry, joined) {
      [[lx, ly], [rx, ry]].forEach(([x, y], i) => {
        place4(slider[i], x, RAIL.y, RAIL.z + 0.006);
        place4(drop[i], x, RAIL.y - 0.02, RAIL.z + 0.002, 1, Math.max(0.02, RAIL.y - 0.02 - y), 1);
        place4(pointer[i], x, y + 0.004, RAIL.z - 0.002);
        jawGrips[i ? 'right' : 'left'].position.set(x, RAIL.y - 0.03, RAIL.z + 0.02);
      });
      // the lower pointer's level, carried across to the other column
      const low = Math.min(ly, ry);
      const len = Math.abs(rx - lx) + 0.15;
      place4(bar, (lx + rx) / 2, joined > 0.02 ? low + 0.004 : -1, RAIL.z + 0.004, Math.max(0.001, len * joined), 1, 1);
    },
    jawHome: (jaw) => PARKED[jaw],
    columnX: (group) => trayX(group, true),
    columnTop: (count) => T.trayY + (count / TRIAL.perRow) * D,
    leverTag: (group, out) => out.set(bayX(group), LEVER.y + 0.06, LEVER.z + 0.1),
    reset() {
      rig.setStand(null, null, 0);
      rig.setNeedle(REST.needle, REST.way);
      numbers(false);
      shapeStrip((s, k, out) => out.set(REST.strip.x + (k * STRIP.wide) / 2, REST.strip.y - s * CUN, REST.strip.z));
      rig.setWater(null, 0, 0);
      for (let i = 0; i < 3; i++) rig.setFound(i, false);
      rig.clearDents();
      TRIAL.groups.forEach((_, k) => rig.setLever(k, 0));
      rig.setJaws(PARKED.left, TRAY_TOP - 0.06, PARKED.right, TRAY_TOP - 0.06, 0);
      rig.busy = false;
    },
  };
  rig.reset();
  // every hopper full: which bead ends where does not matter yet
  const waiting: Bead[] = Array.from({ length: N }, () => ({ helped: false, row: 0, channel: 0, leaves: 1e9, enters: 1e9, lands: 1e9 }));
  TRIAL.groups.forEach((_, k) => rig.setBeads(k, waiting, null));

  return {
    object,
    rig,
    shot: { position: [0.02, 1.62, 3.95], target: [0.02, 1.0, -0.45], fov: 46 },
    dispose() {
      skin.geometry.dispose();
      waxed.dispose();
      mv.dispose();
      stripGeo.dispose();
      stripMaterial.dispose();
      stripMap.dispose();
      waterGeo.dispose();
      waterMaterial.dispose();
      markGeo.dispose();
      markMaterial.dispose();
      marks.dispose();
      paneGeo.dispose();
      paneMaterial.dispose();
      beadGeo.dispose();
      beadStuff.dispose();
      beads.dispose();
      unseen.dispose();
      for (const g of [figureGrip, limbGrip, stripGrip, ...leverGrips, jawGrips.left, jawGrips.right]) g.geometry.dispose();
    },
  };
}
