// A model arm and a physician's hand, shared by the pulse table and the moxa bench. Nothing is loaded from a file:
// each is a smooth blend of simple solids (bones, muscles, tendons), and a net of points is laid over the blend.
//
// The arm is a right arm with its palm up, in life-size metres: the wrist crease is the origin, +x points to the
// fingertips, +y is out of the palm and +z is the thumb's side. The hand is a left hand with its palm down: the pad
// of its middle finger is the origin, -z is the way its fingers point and +x is the side of its index finger.
import * as THREE from 'three';
import { merge, tint } from '../../core/geo';
import { clamp, lerp, smooth } from '../../core/math';

type V3 = [number, number, number];

/** A solid the shape is blended from: its distance function, how softly it joins, and a ball that holds it. */
interface Solid {
  d(x: number, y: number, z: number): number;
  soft: number;
  hollow: boolean;
  c: V3;
  r: number;
}

/** A bone or a muscle: a rod from a to b whose radius goes from ra to rb. */
function rod(a: V3, b: V3, ra: number, rb: number, soft = 0.012, hollow = false): Solid {
  const [ax, ay, az] = a;
  const [bx, by, bz] = [b[0] - ax, b[1] - ay, b[2] - az];
  const len2 = bx * bx + by * by + bz * bz || 1e-9;
  return {
    d(x, y, z) {
      const [px, py, pz] = [x - ax, y - ay, z - az];
      const h = clamp((px * bx + py * by + pz * bz) / len2, 0, 1);
      return Math.sqrt((px - bx * h) ** 2 + (py - by * h) ** 2 + (pz - bz * h) ** 2) - (ra + (rb - ra) * h);
    },
    soft,
    hollow,
    c: [ax + bx / 2, ay + by / 2, az + bz / 2],
    r: Math.sqrt(len2) / 2 + Math.max(ra, rb),
  };
}

/** An egg shape, turned about the y axis by `lean`. */
function egg(c: V3, r: V3, soft = 0.014, lean = 0): Solid {
  const cs = Math.cos(lean);
  const sn = Math.sin(lean);
  return {
    d(x, y, z) {
      const [dx, dz] = [x - c[0], z - c[2]];
      const px = (dx * cs + dz * sn) / r[0];
      const py = (y - c[1]) / r[1];
      const pz = (-dx * sn + dz * cs) / r[2];
      const k0 = Math.sqrt(px * px + py * py + pz * pz);
      const k1 = Math.sqrt((px / r[0]) ** 2 + (py / r[1]) ** 2 + (pz / r[2]) ** 2);
      return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
    },
    soft,
    hollow: false,
    c,
    r: Math.max(...r),
  };
}

/** Distance to the blend of a list of solids: negative inside. */
function blend(list: readonly Solid[], x: number, y: number, z: number): number {
  let d = 1e3;
  for (const s of list) {
    const reach = Math.sqrt((x - s.c[0]) ** 2 + (y - s.c[1]) ** 2 + (z - s.c[2]) ** 2) - s.r;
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

function slope(list: readonly Solid[], p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  const e = 0.0012;
  return out
    .set(
      blend(list, p.x + e, p.y, p.z) - blend(list, p.x - e, p.y, p.z),
      blend(list, p.x, p.y + e, p.z) - blend(list, p.x, p.y - e, p.z),
      blend(list, p.x, p.y, p.z + e) - blend(list, p.x, p.y, p.z - e),
    )
    .normalize();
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

type Paint = (p: THREE.Vector3, n: THREE.Vector3, open: number, c: THREE.Color) => void;

/** Collects the points and triangles of one skin. */
class Skin {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly col: number[] = [];
  readonly index: number[] = [];
  private readonly c = new THREE.Color();

  constructor(private readonly paint: Paint) {}

  private vertex(list: readonly Solid[], p: THREE.Vector3, n: THREE.Vector3): number {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    // how open the place is: creases and hollows are darker, ridges paler
    const free = (e: number): number => clamp(blend(list, p.x + n.x * e, p.y + n.y * e, p.z + n.z * e) / e, 0, 1);
    this.paint(p, n, smooth(0.2, 1, free(0.01)) * 0.6 + smooth(0.35, 0.98, free(0.03)) * 0.4, this.c);
    this.col.push(this.c.r, this.c.g, this.c.b);
    return this.pos.length / 3 - 1;
  }

  /** One point in every small cube the skin passes through, moved onto the skin, joined to its neighbours. */
  block(list: readonly Solid[], from: V3, to: V3, h: number): void {
    const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((to[i] - from[i]) / h)) as V3;
    const corner = (i: number, j: number, k: number) => i + (nx + 1) * (j + (ny + 1) * k);
    const p = new THREE.Vector3();
    const g = new THREE.Vector3();
    const f = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
    for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) f[corner(i, j, k)] = blend(list, from[0] + i * h, from[1] + j * h, from[2] + k * h);
    const cell = new Int32Array(nx * ny * nz).fill(-1);
    const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          let [sx, sy, sz, cuts] = [0, 0, 0, 0];
          for (let e = 0; e < 12; e++) {
            const [a, b, c] = [e & 1, (e >> 1) & 1, e >> 2];
            const at = c === 0 ? [0, a, b] : c === 1 ? [a, 0, b] : [a, b, 0];
            const f0 = f[corner(i + at[0], j + at[1], k + at[2])];
            const f1 = f[corner(i + at[0] + (c === 0 ? 1 : 0), j + at[1] + (c === 1 ? 1 : 0), k + at[2] + (c === 2 ? 1 : 0))];
            if (f0 < 0 === f1 < 0) continue;
            const t = f0 / (f0 - f1);
            sx += at[0] + (c === 0 ? t : 0);
            sy += at[1] + (c === 1 ? t : 0);
            sz += at[2] + (c === 2 ? t : 0);
            cuts++;
          }
          if (!cuts) continue;
          p.set(from[0] + (i + sx / cuts) * h, from[1] + (j + sy / cuts) * h, from[2] + (k + sz / cuts) * h);
          for (let turn = 0; turn < 2; turn++) p.addScaledVector(slope(list, p, g), -clamp(blend(list, p.x, p.y, p.z), -h * 0.6, h * 0.6));
          cell[id(i, j, k)] = this.vertex(list, p, slope(list, p, g));
        }
    const quad = (a: number, b: number, c: number, d: number) => {
      if (Math.min(a, b, c, d) < 0) return;
      this.triangle(a, b, c);
      this.triangle(a, c, d);
    };
    for (let k = 1; k < nz; k++)
      for (let j = 1; j < ny; j++)
        for (let i = 1; i < nx; i++) {
          const at0 = f[corner(i, j, k)] < 0;
          if (at0 !== f[corner(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)]);
          if (at0 !== f[corner(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i - 1, j, k)]);
          if (at0 !== f[corner(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)]);
        }
  }

  /** Adds a triangle the right way round for the normals of its corners. */
  private triangle(a: number, b: number, c: number): void {
    const [P, N] = [this.pos, this.nor];
    const u = [0, 1, 2].map((i) => P[b * 3 + i] - P[a * 3 + i]);
    const v = [0, 1, 2].map((i) => P[c * 3 + i] - P[a * 3 + i]);
    const n = [0, 1, 2].map((i) => N[a * 3 + i] + N[b * 3 + i] + N[c * 3 + i]);
    const s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    if (s >= 0) this.index.push(a, b, c);
    else this.index.push(a, c, b);
  }

  /** A crease or the edge of a nail: a thin ribbon that follows the skin. `out` points away from the skin there. */
  line(list: readonly Solid[], pts: V3[], out: V3, wide: number, colour: number, steps = 8): void {
    const dir = new THREE.Vector3(...out).normalize();
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const [p, n, side] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const start = this.pos.length / 3;
    const c = this.c.setHex(colour);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      settle(list, curve.getPoint(t, p), dir);
      slope(list, p, n);
      side.copy(curve.getTangent(t)).cross(n).normalize().multiplyScalar(wide * 0.5 * (0.25 + 0.75 * Math.sin(Math.PI * clamp(t, 0.04, 0.96))));
      for (const s of [-1, 1]) {
        this.pos.push(p.x + side.x * s + n.x * 0.0008, p.y + side.y * s + n.y * 0.0008, p.z + side.z * s + n.z * 0.0008);
        this.nor.push(n.x, n.y, n.z);
        this.col.push(c.r, c.g, c.b);
      }
      if (i) {
        const k = start + i * 2;
        this.triangle(k - 2, k - 1, k);
        this.triangle(k - 1, k + 1, k);
      }
    }
  }

  /** The window over the artery: a long rounded patch that follows the skin, dark at its edges as if it were sunk, with a pale rim. */
  window(list: readonly Solid[]): void {
    const flesh = new THREE.Color(0xa8443a);
    const deep = new THREE.Color(0x5e1a18);
    const rim = new THREE.Color(0xf0cbae);
    const half = 0.0082;
    const [p, n] = [new THREE.Vector3(), new THREE.Vector3()];
    // across: the rim outside, then the sunk edge, the floor, and the same on the other side
    const rows: [number, number, THREE.Color][] = [[-1.2, 0.0002, rim], [-1.08, 0.0011, rim], [-1, 0.0009, rim], [-0.99, 0.0009, deep], [-0.7, 0.0009, flesh], [0, 0.001, flesh], [0.72, 0.0009, flesh], [0.9, 0.0009, deep], [0.99, 0.0009, deep], [1, 0.0009, rim], [1.08, 0.0011, rim], [1.2, 0.0002, rim]];
    const steps = 44;
    const start = this.pos.length / 3;
    const [a, b] = [WINDOW.from, WINDOW.to];
    for (let i = 0; i <= steps; i++) {
      // closer together at the round ends
      const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / steps);
      const x = lerp(a, b, t);
      const end = Math.min(x - a, b - x);
      const wide = end >= half ? half : Math.sqrt(Math.max(0, half * half - (half - end) ** 2));
      for (const [k, lift, colour] of rows) {
        const over = Math.max(0, Math.abs(k) - 1) * half;
        settle(list, p.set(x + (end < half ? Math.sign(x - (a + b) / 2) * over * (1 - end / half) : 0), 0, arteryZ(x) + Math.sign(k) * (Math.min(1, Math.abs(k)) * wide + over * Math.min(1, 0.2 + end / half))), OUT);
        slope(list, p, n);
        p.addScaledVector(n, lift);
        this.pos.push(p.x, p.y, p.z);
        this.nor.push(n.x, n.y, n.z);
        this.col.push(colour.r, colour.g, colour.b);
      }
    }
    const w = rows.length;
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < w - 1; j++) {
        const k = start + i * w + j;
        this.triangle(k, k + 1, k + w);
        this.triangle(k + 1, k + w + 1, k + w);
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

/* ================================================================== the arm */

/** how much of the forearm is there, from the wrist crease to the cut end */
export const FOREARM = 0.25;

/** fingers and thumb: knuckle, middle joint, end joint, tip as (along the hand, out of the palm, towards the thumb), and the radius at the knuckle and the tip */
const DIGITS: { at: [V3, V3, V3, V3]; r: [number, number] }[] = [
  { at: [[0.086, -0.002, 0.028], [0.123, 0.004, 0.0375], [0.146, 0.012, 0.0405], [0.16, 0.022, 0.0415]], r: [0.0089, 0.0073] },
  { at: [[0.09, -0.003, 0.0085], [0.132, 0.003, 0.0115], [0.157, 0.012, 0.0115], [0.172, 0.023, 0.0115]], r: [0.0091, 0.0074] },
  { at: [[0.086, -0.002, -0.0105], [0.124, 0.006, -0.0155], [0.147, 0.017, -0.0175], [0.16, 0.029, -0.018]], r: [0.0086, 0.007] },
  { at: [[0.077, 0.001, -0.0275], [0.105, 0.009, -0.038], [0.121, 0.019, -0.0415], [0.131, 0.029, -0.043]], r: [0.0078, 0.0062] },
  { at: [[0.016, 0.009, 0.024], [0.05, 0.013, 0.046], [0.081, 0.013, 0.0555], [0.1, 0.017, 0.0575]], r: [0.012, 0.0092] },
];

const ARM: Solid[] = [
  // two bones side by side at the wrist, and the muscles that swell towards the elbow
  rod([0.012, 0, 0.0105], [-0.09, 0, 0.0115], 0.0165, 0.0185, 0.015),
  rod([0.012, 0, -0.0105], [-0.09, 0, -0.0115], 0.0155, 0.018, 0.015),
  rod([-0.09, 0, 0.0115], [-0.3, 0.002, 0.018], 0.0185, 0.033, 0.018),
  rod([-0.09, 0, -0.0115], [-0.3, 0.002, -0.018], 0.018, 0.033, 0.018),
  rod([-0.11, 0.006, 0.002], [-0.3, 0.012, 0.002], 0.016, 0.03, 0.02),
  // the bump at the end of the radius, on the thumb's side: the "high bone" beside guan
  egg([-0.017, -0.001, 0.0262], [0.0115, 0.0088, 0.0062], 0.009),
  egg([-0.012, -0.008, -0.0245], [0.009, 0.008, 0.006], 0.009),
  // the bones of the hand
  rod([0.018, 0, 0.012], [0.084, 0, 0.026], 0.0125, 0.0112, 0.014),
  rod([0.016, 0, 0.004], [0.088, -0.001, 0.0085], 0.0135, 0.0115, 0.014),
  rod([0.016, 0, -0.005], [0.084, 0, -0.0105], 0.013, 0.0112, 0.014),
  rod([0.018, 0.001, -0.013], [0.074, 0.002, -0.026], 0.0125, 0.0106, 0.014),
  // the ball of the thumb, the heel of the hand, and the soft place between thumb and index finger
  egg([0.036, 0.011, 0.026], [0.028, 0.013, 0.017], 0.014, -0.45),
  egg([0.036, 0.009, -0.019], [0.03, 0.011, 0.013], 0.014, 0.12),
  egg([0.052, 0.002, 0.031], [0.024, 0.0095, 0.0125], 0.012, -0.3),
  rod([0.016, 0.009, 0.024], [0.05, 0.011, 0.046], 0.0125, 0.0112, 0.014),
  // the two tendons in the middle of the wrist
  rod([-0.002, 0.0158, 0.0052], [-0.075, 0.017, 0.004], 0.0027, 0.0026, 0.005),
  rod([-0.002, 0.0155, -0.0042], [-0.075, 0.017, -0.005], 0.0024, 0.0024, 0.005),
  ...DIGITS.flatMap(({ at: [a, b, c, d], r }) => {
    const q = (i: number) => lerp(r[0], r[1], i / 3);
    return [rod(a, b, q(0), q(0.9), 0.006), rod(b, c, q(1.1), q(2), 0.004), rod(c, d, q(2), q(3), 0.004), egg(b, [q(1) * 1.08, q(1) * 1.05, q(1) * 1.05], 0.004)];
  }),
];

/** how far the radial artery runs from the middle of the wrist, towards the thumb, at a distance along the arm */
export const arteryZ = (x: number): number => (x > -0.05 ? 0.0145 : 0.0145 + (-0.05 - x) * 0.028);

const UP = new THREE.Vector3(0, 1, 0);
/** out of the skin over the artery */
const OUT = new THREE.Vector3(0, 1, 0.35).normalize();
const _p = new THREE.Vector3();
const _n = new THREE.Vector3();

/** The top of the arm's skin at a place seen from above: its height, or null beside the arm. The window is not counted. */
export function armTop(x: number, z: number): number | null {
  _p.set(x, 0, z);
  settle(ARM, _p, UP);
  return _p.y < -0.004 || Math.abs(blend(ARM, _p.x, _p.y, _p.z)) > 0.001 ? null : _p.y;
}

/** where the window in the skin begins and ends */
export const WINDOW = { from: -0.23, to: -0.07 } as const;

/** the middle line of the artery: a few millimetres under the skin, and on show in a window in the skin of the forearm */
function arteryPoints(from: number, to: number, n: number): THREE.Vector3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = lerp(from, to, i / n);
    const p = new THREE.Vector3(x, 0, arteryZ(x));
    settle(ARM, p, OUT);
    const shown = smooth(WINDOW.from + 0.002, WINDOW.from + 0.012, x) * (1 - smooth(WINDOW.to - 0.012, WINDOW.to - 0.002, x));
    return p.addScaledVector(slope(ARM, p, _n), lerp(-0.0042, 0.0004, shown));
  });
}

const paintSkin = (pink: (p: THREE.Vector3, n: THREE.Vector3) => number): Paint => {
  const deep = new THREE.Color(0xa05a3a);
  const skin = new THREE.Color(0xd79b74);
  const pale = new THREE.Color(0xe6b48f);
  const blush = new THREE.Color(0xdb8a70);
  return (p, n, open, c) => {
    c.copy(deep).lerp(skin, open);
    c.lerp(pale, open * open * (0.3 + 0.18 * Math.sin(p.x * 91 + p.z * 47) * Math.sin(p.y * 83 + p.x * 29)));
    c.lerp(blush, clamp(pink(p, n), 0, 1) * 0.6);
  };
};

export interface ArmModel {
  geometry: THREE.BufferGeometry;
  /** the middle line of the artery from the cut end of the forearm to the wrist */
  artery: THREE.CatmullRomCurve3;
}

/** The arm. `open` leaves a window in the skin of the forearm, for the artery to show in; `long` is how much of the forearm is there. */
export function buildArm(open: boolean, cell = 0.0062, long: number = FOREARM): ArmModel {
  const tips = DIGITS.map((d) => new THREE.Vector3(...d.at[3]));
  const skin = new Skin(
    paintSkin((p, n) => {
      let k = 0;
      for (const t of tips) k = Math.max(k, 1 - p.distanceTo(t) / 0.024);
      // the ball of the thumb and the heel of the hand are a little pinker than the arm
      if (n.y > 0 && p.x > 0.01) k = Math.max(k, 0.45 * smooth(0.01, 0.04, p.x));
      return k;
    }),
  );
  skin.block(ARM, [-long, -0.052, -0.062], [0.19, 0.056, 0.074], cell);
  if (open) skin.window(ARM);
  const ink = 0x9a5a40;
  // creases of the wrist and the lines of the palm
  skin.line(ARM, [[0.0, 0.01, 0.024], [-0.001, 0.02, 0], [0.0, 0.01, -0.024]], [0, 1, 0], 0.0019, ink, 12);
  skin.line(ARM, [[0.0065, 0.01, 0.02], [0.0055, 0.02, 0], [0.0065, 0.01, -0.02]], [0, 1, 0], 0.0012, ink, 10);
  skin.line(ARM, [[0.062, 0.02, 0.036], [0.05, 0.02, 0.014], [0.02, 0.02, 0.007]], [0, 1, 0], 0.0017, ink);
  skin.line(ARM, [[0.064, 0.02, 0.036], [0.06, 0.02, 0.01], [0.05, 0.02, -0.022]], [0, 1, 0], 0.0015, ink);
  skin.line(ARM, [[0.082, 0.02, 0.02], [0.073, 0.02, 0], [0.066, 0.02, -0.032]], [0, 1, 0], 0.0015, ink);
  for (const { at } of DIGITS.slice(0, 4)) for (const j of [1, 2] as const) skin.line(ARM, [-0.006, 0, 0.006].map((w): V3 => [at[j][0] - 0.001, at[j][1] + 0.01, at[j][2] + w]), [-0.2, 1, 0], 0.0011, ink, 4);
  return { geometry: skin.build(), artery: new THREE.CatmullRomCurve3(arteryPoints(-FOREARM + 0.004, 0, 40)) };
}

/* ================================================================== the physician's hand */

/** how far apart the pads of the three fingers are: about one finger's breadth */
export const REACH = 0.0165;

/** each finger: knuckle, middle joint, end joint, tip. The tip's pad rests at y = 0. */
const FEEL: { at: [V3, V3, V3, V3]; r: [number, number] }[] = [
  { at: [[0.024, 0.047, 0.088], [0.0215, 0.056, 0.05], [0.0185, 0.032, 0.02], [REACH, 0.0088, 0.004]], r: [0.0092, 0.0076] },
  { at: [[0.004, 0.051, 0.092], [0.002, 0.064, 0.05], [0.0005, 0.036, 0.019], [0, 0.0088, 0.003]], r: [0.0094, 0.0078] },
  { at: [[-0.0155, 0.047, 0.088], [-0.017, 0.058, 0.049], [-0.017, 0.033, 0.02], [-REACH, 0.0086, 0.004]], r: [0.009, 0.0075] },
  // the little finger is held up out of the way, and the thumb tucked under
  { at: [[-0.034, 0.039, 0.082], [-0.041, 0.05, 0.05], [-0.043, 0.041, 0.028], [-0.0425, 0.028, 0.016]], r: [0.0082, 0.0066] },
  { at: [[0.024, 0.026, 0.142], [0.044, 0.022, 0.112], [0.051, 0.02, 0.084], [0.05, 0.02, 0.066]], r: [0.0128, 0.0095] },
];
const HAND: Solid[] = [
  rod([0.01, 0.034, 0.25], [0.0095, 0.036, 0.17], 0.0185, 0.0165, 0.015),
  rod([-0.01, 0.034, 0.25], [-0.0095, 0.035, 0.17], 0.018, 0.0155, 0.015),
  rod([0.012, 0.036, 0.166], [0.0225, 0.045, 0.09], 0.013, 0.0112, 0.014),
  rod([0.003, 0.038, 0.166], [0.004, 0.049, 0.092], 0.0135, 0.0115, 0.014),
  rod([-0.006, 0.037, 0.166], [-0.0145, 0.045, 0.09], 0.013, 0.011, 0.014),
  rod([-0.014, 0.034, 0.164], [-0.032, 0.038, 0.084], 0.0125, 0.0102, 0.014),
  egg([0.027, 0.027, 0.13], [0.016, 0.012, 0.027], 0.014, 0.35),
  egg([-0.021, 0.027, 0.128], [0.013, 0.011, 0.03], 0.014),
  // the tendons that show on the back of the hand
  rod([0.011, 0.0475, 0.15], [0.0232, 0.0535, 0.092], 0.003, 0.0052, 0.007),
  rod([0.002, 0.0485, 0.15], [0.004, 0.0585, 0.094], 0.003, 0.0054, 0.007),
  rod([-0.006, 0.0465, 0.15], [-0.015, 0.0535, 0.092], 0.003, 0.005, 0.007),
  ...FEEL.flatMap(({ at: [a, b, c, d], r }) => {
    const q = (i: number) => lerp(r[0], r[1], i / 3);
    return [rod(a, b, q(0), q(0.9), 0.006), rod(b, c, q(1.1), q(2), 0.004), rod(c, d, q(2), q(3), 0.004), egg(b, [q(1) * 1.06, q(1) * 1.08, q(1) * 1.08], 0.004)];
  }),
];

/** The hand that feels the pulse, to the cuff of a white coat. */
export function buildHand(cell = 0.0064): THREE.BufferGeometry {
  const knuckles = FEEL.flatMap((f) => [new THREE.Vector3(...f.at[1]), new THREE.Vector3(...f.at[3])]);
  const skin = new Skin(
    paintSkin((p) => {
      let k = 0;
      for (const t of knuckles) k = Math.max(k, 1 - p.distanceTo(t) / 0.018);
      return k * 0.9;
    }),
  );
  skin.block(HAND, [-0.06, -0.006, -0.012], [0.066, 0.09, 0.222], cell);
  // the nails, on the upper side of the fingertips
  for (const f of FEEL.slice(0, 4)) {
    const [c, d] = [new THREE.Vector3(...f.at[2]), new THREE.Vector3(...f.at[3])];
    const way = d.clone().sub(c).normalize();
    const out = new THREE.Vector3(1, 0, 0).cross(way).normalize();
    if (out.y < 0) out.negate();
    const w = f.r[1] * 0.62;
    const at = (x: number, along: number): V3 => d.clone().addScaledVector(way, along).add(new THREE.Vector3(x, 0, 0)).toArray() as V3;
    for (const [a, wide] of [[0.0035, 0.0044], [0.0002, 0.0046], [-0.0032, 0.0044]] as const) skin.line(HAND, [at(-w, a), at(0, a), at(w, a)], out.toArray() as V3, wide, 0xf0c4ae, 5);
    skin.line(HAND, [at(-w, -0.0055), at(0, -0.0064), at(w, -0.0055)], out.toArray() as V3, 0.0011, 0xa8644a, 5);
  }
  // the cuff: a sleeve with a turned-back hem
  const cuff = new THREE.LatheGeometry([[0.0305, 0.012], [0.0345, 0], [0.0372, 0.002], [0.0372, 0.028], [0.0352, 0.031], [0.0395, 0.13], [0.0365, 0.136], [0, 0.136]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  cuff.rotateX(Math.PI / 2).translate(0, 0.034, 0.196);
  cuff.deleteAttribute('uv');
  return merge([skin.build(), tint(cuff, 0xeef1f3)]);
}
