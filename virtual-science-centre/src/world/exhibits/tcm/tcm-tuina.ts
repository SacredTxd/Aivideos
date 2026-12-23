// The tuina bench: a padded treatment bench with a practice bag of rice on a dial scale, and a lacquered frame
// from which four carved wooden hands hang: a palm, an elbow, a thumb and a rolling hand (the back of a loose fist).
// Below each hand a plate shows the patch that touches the bag, drawn at its true size.
// The hands are carved in code: each is a smooth blend of simple solids, turned into a mesh when the hall is built.
// Built around its own origin: the visitor stands on the +z side, the scale in the middle.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { rng } from '../../../core/math';
import { canvasTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { TUINA } from '../../../stations/data/tcm/tcm-tuina';
import { TOOLS, type Tool } from '../../../stations/sims/tcm/tcm-tuina.model';
import { BODY, FONT } from '../../campus/base/signs';
import { grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';
import { ZH } from '../../tcm/signs';

/* ------------------------------------------------------------------ carving: signed distances, in centimetres */

export type V = [number, number, number];
export interface Solid {
  /** distance from the solid's surface, negative inside */
  d(x: number, y: number, z: number): number;
  /** how softly it melts into what is there already, in centimetres */
  soft: number;
}

/** A finger bone or an arm: a rod with round ends, `ra` thick at one end and `rb` at the other. */
export function rod(a: V, b: V, ra: number, rb: number, soft: number): Solid {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz || 1;
  return {
    soft,
    d(x, y, z) {
      const px = x - a[0];
      const py = y - a[1];
      const pz = z - a[2];
      const t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / l2));
      return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
    },
  };
}

/** A box with rounded edges, turned by an angle about z and then about y. */
export function block(at: V, half: V, round: number, soft: number, rz = 0, ry = 0): Solid {
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  return {
    soft,
    d(x, y, z) {
      const x0 = x - at[0];
      const y0 = y - at[1];
      const z0 = z - at[2];
      const x1 = x0 * cy - z0 * sy;
      const z1 = x0 * sy + z0 * cy;
      const x2 = x1 * cz + y0 * sz;
      const y2 = y0 * cz - x1 * sz;
      const qx = Math.abs(x2) - half[0] + round;
      const qy = Math.abs(y2) - half[1] + round;
      const qz = Math.abs(z1) - half[2] + round;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
    },
  };
}

/** A finger from its joints, thinning towards the tip. */
const finger = (joints: V[], r: number, tip: number, soft = 0.35): Solid[] =>
  joints.slice(1).map((b, i) => {
    const n = joints.length - 1;
    return rod(joints[i], b, r + ((tip - r) * i) / n, r + ((tip - r) * (i + 1)) / n, i ? 0.25 : soft);
  });

/** All of the solids melted together, in order. */
export function blend(solids: Solid[]): (x: number, y: number, z: number) => number {
  return (x, y, z) => {
    let d = 1e3;
    for (const s of solids) {
      const e = s.d(x, y, z);
      const k = s.soft;
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
    return d;
  };
}

/** Turn a solid into a mesh: one point for each cell of a grid that the surface passes through (surface nets), drawn onto the surface. */
export function carve(f: (x: number, y: number, z: number) => number, lo: V, hi: V, h: number, wood: number): THREE.BufferGeometry {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1;
  const ny = Math.ceil((hi[1] - lo[1]) / h) + 1;
  const nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const point = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color(wood);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let n = 0;
        let x = 0;
        let y = 0;
        let z = 0;
        for (let e = 0; e < 12; e++) {
          // the twelve edges of the cell: four along each axis
          const axis = e >> 2;
          const p = e & 1;
          const q = (e >> 1) & 1;
          const [i0, j0, k0] = axis === 0 ? [0, p, q] : axis === 1 ? [p, 0, q] : [p, q, 0];
          const a = d[at(i + i0, j + j0, k + k0)];
          const b = d[at(i + i0 + (axis === 0 ? 1 : 0), j + j0 + (axis === 1 ? 1 : 0), k + k0 + (axis === 2 ? 1 : 0))];
          if (a < 0 === b < 0) continue;
          const t = a / (a - b);
          x += i0 + (axis === 0 ? t : 0);
          y += j0 + (axis === 1 ? t : 0);
          z += k0 + (axis === 2 ? t : 0);
          n++;
        }
        if (!n) continue;
        x = lo[0] + (i + x / n) * h;
        y = lo[1] + (j + y / n) * h;
        z = lo[2] + (k + z / n) * h;
        let gx = 0;
        let gy = 1;
        let gz = 0;
        for (let pass = 0; pass < 3; pass++) {
          const e = 0.12;
          gx = f(x + e, y, z) - f(x - e, y, z);
          gy = f(x, y + e, z) - f(x, y - e, z);
          gz = f(x, y, z + e) - f(x, y, z - e);
          const l = Math.hypot(gx, gy, gz) || 1;
          gx /= l;
          gy /= l;
          gz /= l;
          if (pass === 2) break;
          const s = Math.max(-0.3, Math.min(0.3, f(x, y, z)));
          x -= gx * s;
          y -= gy * s;
          z -= gz * s;
        }
        point[at(i, j, k)] = pos.length / 3;
        pos.push(x / 100, y / 100, z / 100);
        nor.push(gx, gy, gz);
        // creases are darker: how much room there is a little way out from the surface
        const open = Math.min(1, Math.max(0, f(x + gx * 1.1, y + gy * 1.1, z + gz * 1.1) / 1.1));
        const shade = 0.42 + 0.58 * open;
        col.push(c.r * shade, c.g * shade, c.b * shade);
        // the grain runs up the block of wood the hand was carved from
        uv.push(y / 26, (x + z * 0.62) / 26);
      }
  const quad = (a: number, b: number, e: number, g: number, turn: boolean) => {
    if (turn) index.push(a, b, e, a, e, g);
    else index.push(a, e, b, a, g, e);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const a = d[at(i, j, k)] < 0;
        if (a !== d[at(i + 1, j, k)] < 0) quad(point[at(i, j - 1, k - 1)], point[at(i, j, k - 1)], point[at(i, j, k)], point[at(i, j - 1, k)], a);
        if (a !== d[at(i, j + 1, k)] < 0) quad(point[at(i - 1, j, k - 1)], point[at(i - 1, j, k)], point[at(i, j, k)], point[at(i, j, k - 1)], a);
        if (a !== d[at(i, j, k + 1)] < 0) quad(point[at(i - 1, j - 1, k)], point[at(i, j - 1, k)], point[at(i, j, k)], point[at(i - 1, j, k)], a);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

const WOOD = 0xc98f56;
const LACQUER = 0x6e2a1d;
const DARK = 0x3d2015;
const BRASS = 0xd8ab4e;
const CORD = 0xb5282a;

/** The shape of each hand, in centimetres: it touches the bag at y = 0 and its arm goes up to `top`, where the handle begins. */
const HANDS: Record<Tool, { solids: Solid[]; lo: V; hi: V; top: V }> = {
  // flat on the bag, fingers to the left and a little towards the visitor
  palm: {
    solids: [
      block([0.2, 1.75, 0], [4.7, 1.65, 4.3], 1.5, 1),
      rod([3.2, 2.0, -2.2], [4.0, 2.2, 1.9], 1.9, 1.9, 1.4),
      rod([3.6, 3.0, -0.9], [3.1, 13.2, -0.35], 2.35, 2.35, 2.2),
      rod([3.6, 3.0, 0.9], [3.1, 13.2, 0.35], 2.35, 2.35, 1.6),
      ...finger([[-3.6, 1.75, 3.2], [-7.4, 1.9, 3.7], [-10.3, 1.0, 3.9]], 1.0, 0.78),
      ...finger([[-3.8, 1.8, 1.1], [-8.0, 2.05, 1.2], [-11.4, 1.0, 1.2]], 1.02, 0.8),
      ...finger([[-3.8, 1.75, -1.05], [-7.7, 1.95, -1.25], [-10.9, 1.0, -1.4]], 1.0, 0.78),
      ...finger([[-3.5, 1.6, -3.1], [-6.6, 1.7, -3.7], [-9.0, 0.9, -4.1]], 0.88, 0.68),
      ...finger([[2.6, 1.9, 2.6], [-0.6, 1.7, 5.8], [-3.6, 1.1, 7.2]], 1.5, 0.95, 1.6),
    ],
    lo: [-13.2, -0.8, -6.4],
    hi: [7.4, 13.4, 9.2],
    top: [3.1, 12.6, 0],
  },
  // the arm bent double: the point of the elbow is down, and the fist comes back up beside the shoulder
  elbow: {
    solids: [
      rod([0.5, 3.4, 0], [1.8, 9.5, -0.3], 2.6, 3.0, 1),
      rod([1.8, 9.5, -0.3], [2.0, 14.2, -0.4], 3.0, 2.6, 1),
      rod([-0.1, 1.6, 0], [0.1, 3.4, 0], 1.6, 2.2, 1.8),
      rod([-0.7, 3.7, 0.2], [-5.2, 12.6, 1.6], 2.6, 1.95, 1.4),
      rod([0, 4.0, -1.4], [0, 4.0, 1.5], 1.7, 1.7, 1.6),
      block([-6.6, 15.8, 2.0], [2.0, 2.9, 3.1], 1.3, 1, 0.4, 0.2),
      ...[2.4, 0.8, -0.8].flatMap((z) => finger([[-7.9, 17.7, 2 + z], [-9.7, 16.0, 2.1 + z], [-8.2, 13.9, 2 + z]], 0.95, 0.85, 0.5)),
      ...finger([[-5.6, 14.0, 4.4], [-7.4, 16.6, 5.6], [-9.2, 16.2, 4.9]], 1.0, 0.85, 0.8),
    ],
    lo: [-12.4, -0.8, -5],
    hi: [6.4, 20.6, 7.6],
    top: [1.95, 13.8, -0.4],
  },
  // a fist with the thumb straight down
  thumb: {
    solids: [
      block([2.7, 10.7, -3.2], [1.9, 4.3, 4.1], 1.6, 1),
      rod([2.4, 13.0, -4.2], [2.6, 19.4, -3.65], 2.3, 2.35, 2),
      rod([2.4, 13.0, -2.4], [2.6, 19.4, -2.95], 2.3, 2.35, 1.6),
      ...[-0.7, -2.6, -4.5, -6.2].flatMap((z, i) => finger([[3.3, 7.6 + i * 0.2, z], [-0.7, 6.4 + i * 0.3, z], [-2.3, 9.0, z], [0.2, 10.3, z]], 1.08 - i * 0.04, 0.88, 0.4)),
      ...finger([[1.6, 13.0, -0.8], [0.3, 9.0, 0.6], [0.05, 5.0, 0.4]], 2.0, 1.45, 1.1),
      rod([0.05, 5.0, 0.4], [0, 1.4, 0], 1.45, 1.25, 0.6),
      block([0, 1.7, 0.05], [1.45, 1.75, 1.05], 0.9, 0.8),
    ],
    lo: [-4.4, -0.8, -9.2],
    hi: [6.2, 19.6, 3.4],
    top: [2.55, 18.8, -3.3],
  },
  // the back of a loose fist, which is round from side to side: fingers curled up in front, the wrist behind
  fist: {
    solids: [
      ...[-3.0, -1.0, 1.0, 3.0].map((x) => rod([x, 1.9 + (x * x) / 13, -3.6], [x, 1.85 + (x * x) / 13, 2.9], 1.75, 1.65, 1.5)),
      block([0, 3.9, -0.6], [3.9, 1.7, 3.8], 1.4, 1.4),
      rod([-1.0, 4.0, -4.6], [-0.35, 13.2, -4.4], 2.4, 2.35, 2),
      rod([1.0, 4.0, -4.6], [0.35, 13.2, -4.4], 2.4, 2.35, 1.6),
      ...[-3.05, -1.03, 1.03, 3.05].flatMap((x, i) => finger([[x, 2.5 + (x * x) / 16, 3.0], [x * 0.98, 5.6, 5.4], [x * 0.95, 8.0, 3.0], [x * 0.92, 6.4, 0.8]], 1.0 - (i === 0 ? 0.1 : 0), 0.8, 0.4)),
      ...finger([[3.6, 4.6, -2.6], [5.0, 6.8, 0.2], [3.0, 8.7, 2.2]], 1.35, 0.95, 1.2),
    ],
    lo: [-6.6, -0.8, -8.4],
    hi: [7.6, 13.4, 7.4],
    top: [0, 12.6, -4.4],
  },
};

/** the handle turned on a lathe: a brass collar, a waisted grip and a knob (radius and height in centimetres above `top`) */
const COLLAR: [number, number][] = [[2.5, -0.5], [2.95, -0.2], [2.95, 1.3], [2.4, 1.6]];
const HANDLE: [number, number][] = [[2.3, 1.4], [2.5, 2.6], [1.75, 4.4], [1.55, 7.2], [1.95, 9.4], [1.5, 10.2], [1.9, 11.4], [1.2, 12.6], [0, 12.9]];
/** the height of the top of the handle above `top`, and the length of the cord it hangs by, in centimetres */
const HANDLE_TALL = 12.9;
const CORD_TALL = 4.2;
/** the round of the back of the rolling hand, in metres */
export const ROLL_RADIUS = 0.075;

const lathe = (pts: [number, number][], at: V, colour: number): THREE.BufferGeometry => {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r / 100, y / 100)), 14);
  return tint(place(g, at[0] / 100, at[1] / 100, at[2] / 100), colour);
};

/** One wooden hand with its handle and cord, touching the ground at its origin. */
export function handGeometry(tool: Tool, cell = 0.95): THREE.BufferGeometry {
  const { solids, lo, hi, top } = HANDS[tool];
  // (one more layer of cells below, so that the net closes under the hand; the wrist ends inside its collar)
  const parts = [carve(blend(solids), [lo[0], lo[1] - cell, lo[2]], hi, cell, WOOD), lathe(COLLAR, top, BRASS), lathe(HANDLE, top, LACQUER)];
  const loop = new THREE.TorusGeometry(CORD_TALL / 200, 0.0022, 5, 14);
  if (tool === 'thumb') parts.push(tint(place(new THREE.SphereGeometry(0.01, 8, 6), 0, 0.021, 0.0128, -0.08, 0, 0, [0.95, 1.15, 0.35]), 0xe6bd8c));
  parts.push(tint(place(loop, top[0] / 100, (top[1] + HANDLE_TALL + CORD_TALL / 2 - 0.3) / 100, top[2] / 100, 0, 0, 0, [0.7, 1, 1]), CORD));
  return merge(parts).rotateY(YAW[tool]);
}

/** how each hand is turned towards the visitor */
const YAW: Record<Tool, number> = { palm: 0.3, elbow: 0.25, thumb: 0.5, fist: 0 };

/* ------------------------------------------------------------------ the exhibit */

/** the top of the bench, and of the board that carries the scale and the frame */
const BENCH = 0.64;
const DECK = BENCH + 0.025;
/** everything that is handled moves in this upright plane, through the middle of the bag */
export const PLANE_Z = -0.36;
/** the practice bag: half its length and width, its height, and where it lies on the scale's platform */
export const BAG = { a: 0.175, b: 0.125, tall: 0.125, seam: 0.042, y: DECK + 0.35 } as const;
/** height of the middle of the bag's top with nothing on it */
export const SURFACE = BAG.y + BAG.tall;
const DIAL = { r: 0.128, y: DECK + 0.166, z: PLANE_Z + 0.157 } as const;
/** the dial's angle, clockwise from straight up, for a push in newtons: 40 N points straight up */
const dialAngle = (force: number): number => ((force - TUINA.full / 2) / TUINA.full) * Math.PI * 1.5;
const HOOK_Y = 1.375;
const BEAM_Y = 1.425;
const HANG_X: Record<Tool, number> = { palm: -0.525, elbow: -0.275, thumb: 0.29, fist: 0.535 };
/** the height of the whole hand with its cord, in metres */
const tallOf = (tool: Tool): number => (HANDS[tool].top[1] + HANDLE_TALL + CORD_TALL - 0.6) / 100;

/** A hollow in the bag: which hand made it, where along the bag, and how deep. */
export interface Hollow {
  tool: Tool;
  x: number;
  depth: number;
}

export interface TuinaRig {
  root: THREE.Object3D;
  grips: Record<Tool, THREE.Object3D>;
  /** where each hand hangs: the point that touches the bag, in the exhibit's own space (z is PLANE_Z) */
  home(tool: Tool): { x: number; y: number };
  /** stand a hand with the point that touches the bag at (x, y), and roll it from side to side, in radians */
  setHand(tool: Tool, x: number, y: number, roll?: number): void;
  /** the dial, and how far the platform has gone down with the push */
  setPush(force: number): void;
  setBag(hollows: Hollow[]): void;
  /** a closer look at the bag and the dial, in the exhibit's own frame */
  nearView: { position: [number, number, number]; target: [number, number, number]; fov: number };
  /** a point beside the push arrow, for its tag */
  tag: THREE.Object3D;
  busy: boolean;
}

/** how far the platform goes down for a push, in metres: a real spring scale does the same */
export const sinkOf = (force: number): number => (force / TUINA.full) * 0.014;

/** The patch of the bag each hand presses, in metres: its middle along x and its half length and width. */
const PATCH: Record<Tool, { x: number; a: number; b: number }> = {
  palm: { x: -0.03, a: 0.06, b: 0.045 },
  elbow: { x: 0, a: 0.012, b: 0.012 },
  thumb: { x: 0, a: 0.008, b: 0.008 },
  fist: { x: 0, a: 0.018, b: 0.045 },
};

/** Rows of a grid across the bag: evenly spaced over the middle, closer together where the sides turn down. */
function rows(even: number, reach: number): number[] {
  const out = [-1, -0.988, -0.95, -0.88];
  for (let i = 0; i <= even; i++) out.push(-reach + (2 * reach * i) / even);
  return [...out, 0.88, 0.95, 0.988, 1];
}

/** The bag of rice: a cushion whose top can be pressed in. */
function makeBag(): { mesh: THREE.Mesh; set(hollows: Hollow[]): void; dispose(): void } {
  const us = rows(25, 0.8);
  const vs = rows(16, 0.78);
  const nu = us.length;
  const nv = vs.length;
  const pos = new Float32Array((nu * nv + 2 * (nu + nv)) * 3);
  const nor = new Float32Array(pos.length);
  const col = new Float32Array(pos.length).fill(1);
  const uv = new Float32Array((pos.length / 3) * 2);
  const index: number[] = [];
  const across = (u: number, v: number): [number, number] => [BAG.a * u * (1 - 0.07 * v ** 4), BAG.b * v * (1 - 0.07 * u ** 4)];
  const puff = (u: number, v: number) => Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 5)) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 5));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const n = j * nu + i;
      const [x, z] = across(us[i], vs[j]);
      pos.set([x, 0, z], n * 3);
      uv.set([us[i] * 0.5 + 0.5, vs[j] * 0.5 + 0.5], n * 2);
      if (i && j) index.push(n, n - nu - 1, n - 1, n, n - nu, n - nu - 1);
    }
  // the lower half: from the seam in under the bag to the platform
  const rim: number[] = [];
  for (let i = 0; i < nu; i++) rim.push(i);
  for (let j = 1; j < nv; j++) rim.push(j * nu + nu - 1);
  for (let i = nu - 2; i >= 0; i--) rim.push((nv - 1) * nu + i);
  for (let j = nv - 2; j >= 0; j--) rim.push(j * nu);
  const under = nu * nv;
  rim.forEach((n, k) => {
    const x = pos[n * 3];
    const z = pos[n * 3 + 2];
    const m = under + k;
    pos.set([x * 0.93, 0.0, z * 0.91], m * 3);
    const l = Math.hypot(x / BAG.a, z / BAG.b) || 1;
    nor.set([(x / BAG.a / l) * 0.85, -0.5, (z / BAG.b / l) * 0.85], m * 3);
    uv.set([uv[n * 2], uv[n * 2 + 1]], m * 2);
    col.set([0.55, 0.52, 0.5], m * 3);
    if (k) index.push(rim[k - 1], n, m, rim[k - 1], m, m - 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.06, 0), 0.26);
  // plain cotton with two indigo stripes at each end
  const map = canvasTex(256, 192, (c, w, h) => {
    c.fillStyle = '#efe4cb';
    c.fillRect(0, 0, w, h);
    const R = rng(77);
    for (let i = 0; i < w; i += 2) {
      c.fillStyle = `rgba(120, 96, 60, ${0.05 + R() * 0.12})`;
      c.fillRect(i, 0, 1, h);
    }
    for (let i = 0; i < h; i += 2) {
      c.fillStyle = `rgba(120, 96, 60, ${0.05 + R() * 0.12})`;
      c.fillRect(0, i, w, 1);
    }
    c.fillStyle = '#34507f';
    for (const x of [0.1, 0.16, 0.81, 0.87]) c.fillRect(w * x, 0, w * 0.032, h);
  });
  const material = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  const top = new Float32Array(nu * nv);
  const deep = new Float32Array(nu * nv);
  /** how much of its depth a hollow has at a point, and how much the rice beside it is pushed up */
  const shape = (h: Hollow, x: number, z: number): number => {
    const p = PATCH[h.tool];
    const c = Math.cos(YAW[h.tool]);
    const s = Math.sin(YAW[h.tool]);
    const dx = x - h.x;
    const lx = dx * c - z * s - p.x;
    const lz = dx * s + z * c;
    const r = Math.hypot(Math.max(0, Math.abs(lx) - p.a), Math.max(0, Math.abs(lz) - p.b));
    const w = 0.013 + 0.44 * h.depth;
    return Math.exp(-((r / w) ** 2)) - 0.16 * Math.exp(-(((r - 2.3 * w) / (0.9 * w)) ** 2));
  };
  return {
    mesh,
    set(hollows) {
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const n = j * nu + i;
          const x = pos[n * 3];
          const z = pos[n * 3 + 2];
          let d = 0;
          for (const h of hollows) {
            const e = h.depth * shape(h, x, z);
            if (Math.abs(e) > Math.abs(d)) d = e;
          }
          const edge = puff(us[i], vs[j]);
          deep[n] = d * Math.min(1, edge * 1.4);
          top[n] = BAG.seam + (BAG.tall - BAG.seam) * edge - deep[n];
          pos[n * 3 + 1] = top[n];
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const n = j * nu + i;
          const l = Math.max(0, i - 1);
          const r = Math.min(nu - 1, i + 1);
          const b = Math.max(0, j - 1);
          const f = Math.min(nv - 1, j + 1);
          const gx = (top[j * nu + r] - top[j * nu + l]) / (pos[(j * nu + r) * 3] - pos[(j * nu + l) * 3]);
          const gz = (top[f * nu + i] - top[b * nu + i]) / (pos[(f * nu + i) * 3 + 2] - pos[(b * nu + i) * 3 + 2]);
          const k = 1 / Math.hypot(gx, 1, gz);
          nor.set([-gx * k, k, -gz * k], n * 3);
          const shade = Math.max(0.3, 1 - Math.max(0, deep[n]) * 14);
          col.set([shade, shade * 0.98, shade * 0.95], n * 3);
        }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      material.dispose();
      map.dispose();
    },
  };
}

const NAMES: Record<Tool, string> = { palm: 'PALM', elbow: 'ELBOW', thumb: 'THUMB', fist: 'ROLLING HAND' };

export function build(kit: ExhibitKit): Exhibit<TuinaRig> {
  const object = new THREE.Group();
  const { timber, paint, steel, plates } = kit;

  /* ---- the treatment bench ---- */
  const bz = -0.42;
  paint.add(place(roundedBox(2.16, 0.085, 0.68, 0.036, 3), 0, BENCH - 0.0425, bz), 0x2f4a66);
  timber.box(2.08, 0.075, 0.6, 0, BENCH - 0.12, bz, LACQUER, 0, 'turn');
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      timber.box(0.075, BENCH - 0.1, 0.075, sx * 0.97, (BENCH - 0.1) / 2, bz + sz * 0.25, LACQUER);
      steel.box(0.08, 0.03, 0.08, sx * 0.97, 0.015, bz + sz * 0.25, BRASS);
    }
    timber.box(0.05, 0.05, 0.45, sx * 0.97, 0.16, bz, DARK);
  }
  timber.box(1.9, 0.025, 0.46, 0, 0.19, bz, DARK, 0, 'turn');
  for (let i = 0; i < 26; i++) steel.add(place(new THREE.OctahedronGeometry(0.009), -1.0 + i * 0.08, BENCH - 0.098, bz + 0.302), BRASS);
  // on the shelf: rolled towels and two lidded boxes
  for (const [x, y, colour] of [[-0.62, 0.262, 0xf2ede0], [-0.49, 0.262, 0x8fb39a], [-0.555, 0.375, 0xf2ede0]] as const) {
    paint.add(place(new THREE.CylinderGeometry(0.062, 0.062, 0.36, 12), x, y, bz, Math.PI / 2), colour);
  }
  for (const [x, w] of [[0.36, 0.34], [0.72, 0.26]] as const) {
    timber.box(w, 0.17, 0.3, x, 0.29, bz, 0xa8743f, 0, 'turn');
    timber.box(w + 0.015, 0.03, 0.315, x, 0.385, bz, LACQUER, 0, 'turn');
    steel.box(0.05, 0.02, 0.012, x, 0.33, bz + 0.155, BRASS);
  }
  // on the bench: a bolster for the neck at one end, folded towels and a jar at the other
  paint.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 16), -0.93, BENCH + 0.07, bz, Math.PI / 2), 0x8fb39a);
  for (const s of [-1, 1]) paint.add(place(new THREE.SphereGeometry(0.074, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), -0.93, BENCH + 0.07, bz + s * 0.219, (s * Math.PI) / 2, 0, 0, [1, 0.3, 1]), 0x6d9480);
  [0xf2ede0, 0xd9e4ee, 0xf2ede0].forEach((colour, i) => paint.add(place(roundedBox(0.24, 0.04, 0.3, 0.018, 2), 0.93, BENCH + 0.02 + i * 0.039, bz - 0.06, 0, (i - 1) * 0.05), colour));
  const jar = [[0.028, 0], [0.045, 0.02], [0.048, 0.055], [0.03, 0.08], [0.033, 0.088]].map(([r, y]) => new THREE.Vector2(r, y));
  paint.add(place(new THREE.LatheGeometry(jar, 12), 0.88, BENCH, bz + 0.2), 0xf1efe8);
  paint.cyl(0.05, 0.05, 0.012, 0.88, BENCH + 0.036, bz + 0.2, 0x2f5487, 12);
  paint.add(place(new THREE.SphereGeometry(0.03, 10, 5, 0, 6.3, 0, 1.5), 0.88, BENCH + 0.086, bz + 0.2), 0x2f5487);
  kit.colliders.push(boxCollider(0, 0.7, bz, 2.16, 1.4, 0.68));

  /* ---- the frame: a stand like the ones calligraphers hang their brushes on ---- */
  const FZ = PLANE_Z - 0.09;
  timber.box(1.5, 0.025, 0.46, 0, DECK - 0.0125, PLANE_Z - 0.02, WOOD, 0, 'turn');
  for (const s of [-1, 1]) {
    timber.box(0.042, BEAM_Y - DECK + 0.05, 0.042, s * 0.7, DECK + (BEAM_Y - DECK + 0.05) / 2, FZ, LACQUER);
    timber.box(0.07, 0.03, 0.24, s * 0.7, DECK + 0.015, FZ, LACQUER);
    // the beam's ends sweep up
    timber.add(place(roundedBox(0.13, 0.036, 0.05, 0.014, 2), s * 0.775, BEAM_Y + 0.012, FZ, 0, 0, s * 0.3), LACQUER);
    timber.add(place(new THREE.BoxGeometry(0.16, 0.022, 0.024), s * 0.635, BEAM_Y - 0.07, FZ, 0, 0, s * 0.75), LACQUER);
    // the board that carries the plates
    timber.box(0.51, 0.245, 0.02, s * 0.424, DECK + 0.14, FZ + 0.005, LACQUER, 0, 'turn');
  }
  timber.box(1.46, 0.042, 0.05, 0, BEAM_Y, FZ, LACQUER, 0, 'turn');
  for (const tool of TOOLS) {
    const x = HANG_X[tool] + handleOffset(tool).x;
    steel.beam([x, BEAM_Y - 0.02, FZ], [x, HOOK_Y + 0.02, PLANE_Z + handleOffset(tool).z], 0.008, BRASS);
    steel.box(0.026, 0.008, 0.008, x, HOOK_Y, PLANE_Z + handleOffset(tool).z, BRASS);
    steel.box(0.008, 0.026, 0.008, x, HOOK_Y + 0.012, PLANE_Z + handleOffset(tool).z, BRASS);
  }
  plates.add(0.36, 0.1, [0, BEAM_Y, FZ + 0.03], (c, w, h) => {
    c.fillStyle = '#c89a3c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#241713';
    c.fillRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
    c.fillStyle = '#f1c860';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = `700 ${h * 0.62}px ${ZH}`;
    c.fillText('推拿', w * 0.27, h * 0.5);
    c.font = `800 ${h * 0.5}px ${FONT}`;
    c.fillText('Tuina', w * 0.7, h * 0.52);
  }, { px: 700 });

  /* ---- a plate below each hand: the patch that touches the bag, at its true size, on squares of one centimetre ---- */
  const PW = 0.215;
  const PH = 0.215;
  for (const tool of TOOLS) {
    const x = (tool === 'palm' || tool === 'elbow' ? -1 : 1) * (tool === 'palm' || tool === 'fist' ? 0.548 : 0.304);
    plates.add(PW, PH, [x, DECK + 0.14, FZ + 0.018], (c, w, h) => {
      const cm = w / (PW * 100);
      c.fillStyle = '#f7f0de';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#7d2f22';
      c.fillRect(0, 0, w, h * 0.2);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * (tool === 'fist' ? 0.118 : 0.15)}px ${FONT}`;
      c.fillText(NAMES[tool], w / 2, h * 0.108);
      if (tool === 'fist') {
        // it rolls from side to side
        c.strokeStyle = c.fillStyle = '#7d2f22';
        c.lineWidth = h * 0.035;
        c.beginPath();
        c.arc(w / 2, h * 1.08, h * 0.6, -Math.PI * 0.78, -Math.PI * 0.22);
        c.stroke();
        for (const s of [-1, 1]) {
          c.save();
          c.translate(w / 2 + s * h * 0.6 * Math.cos(Math.PI * 0.22), h * 1.08 - h * 0.6 * Math.sin(Math.PI * 0.22));
          c.rotate(s * Math.PI * 0.28);
          c.beginPath();
          c.moveTo(s * h * 0.11, 0);
          c.lineTo(-s * h * 0.02, -h * 0.07);
          c.lineTo(-s * h * 0.02, h * 0.07);
          c.fill();
          c.restore();
        }
        c.fillStyle = '#2a1a12';
        c.font = `700 ${h * 0.1}px ${BODY}`;
        c.fillText('side to side', w / 2, h * 0.86);
        return;
      }
      const area = TUINA.area[tool];
      const across = tool === 'palm' ? 10 : tool === 'elbow' ? 5 : 2;
      const down = area / across;
      const y0 = tool === 'palm' ? h * 0.235 : h * 0.36;
      const x0 = (w - across * cm) / 2;
      c.fillStyle = '#d9694b';
      c.fillRect(x0, y0, across * cm, down * cm);
      c.strokeStyle = '#7d2f22';
      c.lineWidth = Math.max(1, cm * 0.1);
      c.beginPath();
      for (let i = 0; i <= across; i++) {
        c.moveTo(x0 + i * cm, y0);
        c.lineTo(x0 + i * cm, y0 + down * cm);
      }
      for (let i = 0; i <= down; i++) {
        c.moveTo(x0, y0 + i * cm);
        c.lineTo(x0 + across * cm, y0 + i * cm);
      }
      c.stroke();
      c.fillStyle = '#2a1a12';
      c.font = `800 ${h * 0.17}px ${FONT}`;
      c.fillText(`${area} cm²`, w / 2, h * 0.86);
    }, { px: 900 });
  }

  /* ---- the scale: an enamelled spring scale with its dial below the platform ---- */
  steel.box(0.33, 0.022, 0.31, 0, DECK + 0.011, PLANE_Z + 0.01, DARK);
  paint.add(place(roundedBox(0.3, 0.3, 0.29, 0.05, 4), 0, DECK + 0.165, PLANE_Z + 0.01), 0x9dbfa8);
  steel.cyl(0.03, 0.03, 0.04, 0, DECK + 0.3, PLANE_Z, 0xb9bfc4, 12);
  paint.add(place(new THREE.TorusGeometry(DIAL.r + 0.006, 0.0095, 8, 36), 0, DIAL.y, DIAL.z), BRASS);
  plates.add(DIAL.r * 2, DIAL.r * 2, [0, DIAL.y, DIAL.z], (c, w, h) => {
    const R = w / 2;
    c.translate(R, h / 2);
    c.fillStyle = '#fbf7ec';
    c.beginPath();
    c.arc(0, 0, R, 0, 7);
    c.fill();
    const a = (force: number) => dialAngle(force) - Math.PI / 2;
    // the green band is where a push counts; the figures stand outside the scale, where the needle never covers them
    c.strokeStyle = '#2f9e62';
    c.lineWidth = R * 0.17;
    c.beginPath();
    c.arc(0, 0, R * 0.58, a(TUINA.target - TUINA.band), a(TUINA.target + TUINA.band));
    c.stroke();
    c.strokeStyle = '#1d2733';
    for (let f = 0; f <= TUINA.full; f += 5) {
      const big = f % 20 === 0;
      c.lineWidth = R * (big ? 0.035 : 0.018);
      c.beginPath();
      c.moveTo(Math.cos(a(f)) * R * 0.67, Math.sin(a(f)) * R * 0.67);
      c.lineTo(Math.cos(a(f)) * R * (big ? 0.5 : 0.58), Math.sin(a(f)) * R * (big ? 0.5 : 0.58));
      c.stroke();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let f = 0; f <= TUINA.full; f += 20) {
      c.fillStyle = f === TUINA.target ? '#1f7a4a' : '#1d2733';
      c.font = `800 ${R * (f === TUINA.target ? 0.27 : 0.22)}px ${FONT}`;
      c.fillText(String(f), Math.cos(a(f)) * R * 0.82, Math.sin(a(f)) * R * 0.82);
    }
    c.fillStyle = '#1d2733';
    c.font = `800 ${R * 0.26}px ${FONT}`;
    c.fillText('N', 0, R * 0.42);
  }, { px: 1500 });

  /* ---- what moves: the hands, the platform with the bag, and the needle ---- */
  const wood = kit.mats.timber;
  const hands = {} as Record<Tool, THREE.Mesh>;
  const grips = {} as Record<Tool, THREE.Mesh>;
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  for (const tool of TOOLS) {
    hands[tool] = new THREE.Mesh(handGeometry(tool), wood);
    const tall = tallOf(tool);
    const g = grip(unseen, tool === 'palm' || tool === 'elbow' ? 0.17 : 0.13, tall, 0.12, tool === 'palm' || tool === 'elbow' ? -0.005 : 0, tall / 2, 0);
    hands[tool].add(g);
    grips[tool] = g;
  }
  const tray = new THREE.Group();
  tray.position.set(0, BAG.y, PLANE_Z);
  const platform = new THREE.Mesh(merge([tint(place(roundedBox(0.4, 0.016, 0.29, 0.007, 2), 0, -0.008, 0), 0x6a3a22)]), wood);
  const bag = makeBag();
  bag.set([]);
  tray.add(platform, bag.mesh);
  const needleMat = new THREE.MeshStandardMaterial({ color: 0xc0261f, roughness: 0.4 });
  const tip = new THREE.Shape();
  tip.moveTo(-0.0055, -0.028);
  tip.lineTo(0.0055, -0.028);
  tip.lineTo(0.0018, DIAL.r * 0.58);
  tip.lineTo(-0.0018, DIAL.r * 0.58);
  const needle = new THREE.Mesh(merge([new THREE.ShapeGeometry(tip).toNonIndexed(), place(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 14), 0, 0, 0, Math.PI / 2).toNonIndexed()]), needleMat);
  needle.position.set(0, DIAL.y, DIAL.z + 0.007);
  const tag = new THREE.Object3D();
  object.add(...TOOLS.map((t) => hands[t]), tray, needle, tag);

  const rig: TuinaRig = {
    root: object,
    grips,
    busy: false,
    nearView: { position: [0, 2.06, 1.32], target: [0, 1.085, PLANE_Z], fov: 35 },
    home: (tool) => ({ x: HANG_X[tool], y: HOOK_Y - tallOf(tool) }),
    setHand(tool, x, y, roll = 0) {
      const o = hands[tool];
      // the back of the hand is round: it rolls along the bag instead of sliding
      o.position.set(x + (roll - Math.sin(roll)) * ROLL_RADIUS, y + ROLL_RADIUS * (1 - Math.cos(roll)), PLANE_Z);
      o.rotation.z = -roll;
    },
    setPush(force) {
      needle.rotation.z = -dialAngle(Math.max(0, Math.min(TUINA.full, force)));
      tray.position.y = BAG.y - sinkOf(force);
    },
    setBag: (hollows) => bag.set(hollows),
    tag,
  };
  for (const tool of TOOLS) rig.setHand(tool, rig.home(tool).x, rig.home(tool).y);
  rig.setPush(0);

  return {
    object,
    rig,
    shot: { position: [0, 2.12, 1.56], target: [0, 1.12, PLANE_Z], fov: 42 },
    dispose() {
      for (const tool of TOOLS) {
        hands[tool].geometry.dispose();
        grips[tool].geometry.dispose();
      }
      unseen.dispose();
      platform.geometry.dispose();
      bag.dispose();
      needle.geometry.dispose();
      needleMat.dispose();
    },
  };
}

/** Where a hand's handle stands, sideways and towards the visitor, from the point that touches the bag. */
function handleOffset(tool: Tool): { x: number; z: number } {
  const [x, , z] = HANDS[tool].top;
  const c = Math.cos(YAW[tool]);
  const s = Math.sin(YAW[tool]);
  return { x: (x * c + z * s) / 100, z: (z * c - x * s) / 100 };
}
