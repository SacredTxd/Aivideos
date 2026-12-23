// The mangrove itself: the mud flat with its creek, its pool and the bank in front of the hide, the brackish
// water that rises and falls over it, and three kinds of tree, each on roots of its own kind: bakau (Rhizophora)
// on arching prop roots, api-api (Avicennia) with pencil roots standing out of the mud all round it, and tumu
// (Bruguiera) with knee roots. Nothing here is walked on.
//
// How it is drawn: the mud is one mesh, the water's tint another. Every tree is different, and all of them are
// merged into two meshes (bark and leaves); a second pair holds the trees that are left out at low quality.
// The pencil roots are one instanced mesh.
import * as THREE from 'three';
import { tint } from '../../core/geo';
import { clamp, rng, smooth, TAU } from '../../core/math';
import type { Quality } from '../../core/types';
import { Batch, instanced, makeNoise, scaleUV, type Inst } from '../campus/base/kit';
import type { HallCtx } from '../hall';
import { AREA, BANK, BEDS, DECKS, HIDE, POOL, SEA, TANK, TIDE, type Rect } from './layout';

const noise = makeNoise(4417);
/** the creek: from the quay in the north-east, under the boardwalk west of the food web bay, out to the sea */
const CREEK: [number, number][] = [[-57, -88], [-70, -84], [-82, -72], [-90, -62], [-94.5, -53.5], [-101, -47.5], [-113, -43]];

function toCreek(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < CREEK.length - 1; i++) {
    const [ax, az] = CREEK[i];
    const [bx, bz] = CREEK[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** Height of the mud. The sea's surface is at -0.9: lower than that is under water. */
export function mudAt(x: number, z: number): number {
  let h = -0.64 + (noise(x * 0.11 + 9, z * 0.11 + 3, 3) - 0.5) * 0.46;
  h -= 0.8 * smooth(4.2, 0.8, toCreek(x, z));
  h -= 0.5 * smooth(POOL.r + 1.2, POOL.r - 2.2, Math.hypot(x - POOL.x, z - POOL.z));
  // the flat falls away to the open sea in the west and the north, and to the dock's water in the south
  h -= 1.5 * smooth(-101.5, -111.5, x);
  h -= 1.3 * smooth(-97, -105, z);
  h -= 1.3 * smooth(-37.8, -33.2, z);
  // the bank in front of the hide, rising out of the open water
  const d = Math.hypot((x - BANK.x) / BANK.rx, (z - BANK.z) / BANK.rz);
  if (d < 1.4) h = Math.max(h, -0.5 + (noise(x * 0.4 + 5, z * 0.4 + 7, 2) - 0.5) * 0.3 - 1.4 * smooth(0.6, 1.3, d));
  // a channel between the bank and the hide, deep enough for the otters
  h -= 0.4 * Math.exp(-(((x + 104.6) / 0.9) ** 2)) * smooth(-72, -68, z) * smooth(-50, -54, z);
  return h;
}

/** The grid the mud is drawn on: the corners of its triangles lie on mudAt(), and the ground between them is flat. */
const X0 = AREA.minX - 0.6;
const X1 = -57.25;
const Z0 = AREA.minZ - 0.6;
const Z1 = AREA.maxZ + 0.7;
const NX = Math.round((X1 - X0) / 1.35);
const NZ = Math.round((Z1 - Z0) / 1.35);
let corners: Float32Array | null = null;
const heights = (): Float32Array => {
  if (!corners) {
    corners = new Float32Array((NX + 1) * (NZ + 1));
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) corners[j * (NX + 1) + i] = mudAt(X0 + ((X1 - X0) * i) / NX, Z0 + ((Z1 - Z0) * j) / NZ);
  }
  return corners;
};
/** Height of the mud as it is drawn: what a small animal stands on. */
export function groundAt(x: number, z: number): number {
  const H = heights();
  const u = Math.min(NX - 1e-4, Math.max(0, ((x - X0) / (X1 - X0)) * NX));
  const v = Math.min(NZ - 1e-4, Math.max(0, ((z - Z0) / (Z1 - Z0)) * NZ));
  const i = Math.floor(u);
  const j = Math.floor(v);
  const a = H[j * (NX + 1) + i];
  const b = H[(j + 1) * (NX + 1) + i];
  const c = H[j * (NX + 1) + i + 1];
  const d = H[(j + 1) * (NX + 1) + i + 1];
  const fu = u - i;
  const fv = v - j;
  // the cell is cut from its corner b to its corner c
  return fu + fv <= 1 ? a + (c - a) * fu + (b - a) * fv : d + (b - d) * (1 - fu) + (c - d) * (1 - fv);
}

/** Height of the mangrove's own water at a time in seconds: it rises over the lower mud and falls back once in TIDE.period. */
export const tideAt = (t: number): number => SEA + 0.012 + TIDE.rise * (0.5 - 0.5 * Math.cos((t / TIDE.period) * TAU));

const inRect = (r: Rect, x: number, z: number, m: number): boolean => x > r.minX - m && x < r.maxX + m && z > r.minZ - m && z < r.maxZ + m;
/** True where a deck or part of the water works stands (with a margin in metres). */
export const built = (x: number, z: number, m: number): boolean =>
  Object.values(DECKS).some((r) => inRect(r, x, z, m)) || inRect(BEDS, x, z, m) || Math.hypot(x - TANK.x, z - TANK.z) < TANK.r + m || (x > BEDS.maxX - 1.5 && x < TANK.x && z > DECKS.works.minZ - 1 - m && z < DECKS.works.minZ);
/** Distance from a point to the nearest deck edge (0 on a deck). */
export function toDeck(x: number, z: number): number {
  let best = Infinity;
  for (const r of Object.values(DECKS)) best = Math.min(best, Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ)));
  return best;
}

const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _e = new THREE.Euler();

/** How many vertices each batch has been given so far: the low quality level stops drawing part way through. */
const given = new WeakMap<Batch, number>();
const note = (b: Batch, g: THREE.BufferGeometry): void => void given.set(b, (given.get(b) ?? 0) + (g.index ? g.index.count : g.attributes.position.count));

/** A tapered limb from a to b. It runs on a little at both ends, into the limbs it meets, so that no joint shows a gap. */
function limb(b: Batch, a: THREE.Vector3, c: THREE.Vector3, r0: number, r1: number, colour: THREE.ColorRepresentation, foot: number, sides = 5): void {
  const d = c.clone().sub(a);
  const len = d.length() + 0.6 * (r0 + r1);
  const g = scaleUV(new THREE.CylinderGeometry(r1, r0, len, sides, 1, true), 1.5, len / 1.4);
  g.applyQuaternion(_q.setFromUnitVectors(UP, d.normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2).translate(d.x * 0.3 * (r1 - r0), d.y * 0.3 * (r1 - r0), d.z * 0.3 * (r1 - r0));
  note(b, g);
  // dark and wet where the tide reaches
  b.add(g, colour, 'keep', (p, col) => col.multiplyScalar(0.5 + 0.5 * smooth(foot + 0.05, foot + 0.75, p.y)));
}

/** A lumpy mass of leaves, darker underneath, with leaf cards over it so its outline is leaves and not a ball. */
function blob(leaf: Batch, cards: Inst[], R: () => number, x: number, y: number, z: number, rx: number, ry: number, rz: number, detail: number, tone: number): void {
  const g = new THREE.SphereGeometry(1, [7, 10, 14][detail], [5, 7, 9][detail]);
  const p = g.attributes.position;
  const nr = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    _p.fromBufferAttribute(p, i);
    // lumps come from the direction alone, so the seam and the poles stay closed
    const n = 0.8 + noise(_p.x * 1.7 + x * 0.37 + 20, _p.y * 1.7 + _p.z * 1.9 + z * 0.37 + 20, 2) * 0.4;
    p.setXYZ(i, _p.x * n * rx, _p.y * n * ry, _p.z * n * rz);
    _p.set(_p.x / rx, _p.y / ry, _p.z / rz).normalize();
    nr.setXYZ(i, _p.x, _p.y, _p.z);
  }
  g.translate(x, y, z);
  note(leaf, g);
  leaf.add(g, 0xffffff, 'box', (v, c) => {
    const up = smooth(-0.9, 0.7, (v.y - y) / ry);
    c.setRGB(tone * 0.86, tone, tone * 0.74).multiplyScalar(0.42 + 0.58 * up);
  });
  const count = [7, 12, 20][detail];
  for (let i = 0; i < count; i++) {
    const a = R() * TAU;
    const cy = 1 - R() * 1.5;
    const sr = Math.sqrt(Math.max(0, 1 - cy * cy));
    const dir = new THREE.Vector3(Math.cos(a) * sr, cy, Math.sin(a) * sr);
    const f = 0.92 + R() * 0.2;
    const s = Math.min(rx, rz) * (0.5 + R() * 0.34);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x + dir.x * rx * f, y + dir.y * ry * f, z + dir.z * rz * f), _q.setFromEuler(_e.set(R() * TAU, R() * TAU, R() * TAU)), new THREE.Vector3(s, s, s));
    const shade = (0.6 + 0.4 * smooth(-0.6, 0.8, cy)) * (0.85 + R() * 0.3) * tone * 0.56;
    cards.push({ m, c: new THREE.Color(shade * 0.92, shade, shade * 0.8), n: dir.clone().multiplyScalar(0.75).add(UP).normalize() });
  }
}

/** bakau (Rhizophora): prop roots; api-api (Avicennia): pencil roots; tumu (Bruguiera): knee roots */
export type Kind = 'bakau' | 'api-api' | 'tumu';

/** Where a tree's trunk stands, for the animals that live on it. */
export interface Trunk {
  kind: Kind;
  foot: number;
  /** the trunk's line: from the height the roots leave it, by its middle, to the crown */
  base: THREE.Vector3;
  mid: THREE.Vector3;
  top: THREE.Vector3;
  /** its radius at the base */
  r: number;
  /** each prop root as a curve: where it leaves the trunk, the bend, and where it enters the mud */
  roots: { a: THREE.Vector3; bend: THREE.Vector3; b: THREE.Vector3; r: number }[];
  /** the ends of the two boughs */
  boughs: THREE.Vector3[];
}

/** One mangrove tree on its roots. `s` is its size, about 1; `fine` gives the trees beside the boardwalk rounder crowns. */
function tree(bark: Batch, leaf: Batch, cards: Inst[], R: () => number, x: number, z: number, s: number, fine: boolean, kind: Kind): Trunk {
  const foot = mudAt(x, z);
  const BARK = new THREE.Color(kind === 'api-api' ? 0xa49f90 : kind === 'tumu' ? 0x7f7164 : 0x9c9082).multiplyScalar(0.85 + R() * 0.3);
  const ROOT = new THREE.Color(0x927c66).multiplyScalar(0.85 + R() * 0.3);
  const lean = new THREE.Vector3((R() - 0.5) * 0.36, 0, (R() - 0.5) * 0.36);
  const fork = foot + (1.25 + R() * 0.7) * s;
  const height = (4.2 + R() * 2.2) * s;
  const base = new THREE.Vector3(x, fork, z);
  const mid = new THREE.Vector3(x + lean.x * height * 0.45 + (R() - 0.5) * 0.3, fork + height * 0.5, z + lean.z * height * 0.45 + (R() - 0.5) * 0.3);
  const top = new THREE.Vector3(x + lean.x * height + (R() - 0.5) * 0.4, fork + height, z + lean.z * height + (R() - 0.5) * 0.4);
  const r = (0.12 + R() * 0.05) * s;
  // a bakau's trunk thins out below its prop roots; the others stand on a foot that spreads
  if (kind === 'bakau') limb(bark, new THREE.Vector3(x, foot - 0.2, z), base, r * 0.7, r * 1.2, ROOT, foot, 6);
  else {
    const knee = new THREE.Vector3(x, foot + 0.35 * s, z);
    limb(bark, new THREE.Vector3(x, foot - 0.2, z), knee, r * (kind === 'tumu' ? 2.6 : 2.1), r * 1.45, BARK, foot, 7);
    limb(bark, knee, base, r * 1.45, r * 1.2, BARK, foot, 7);
  }
  const out: Trunk = { kind, foot, base, mid, top, r: r * 1.2, roots: [], boughs: [] };
  limb(bark, base, mid, r * 1.2, r * 0.85, BARK, foot, 7);
  limb(bark, mid, top, r * 0.85, r * 0.4, BARK, foot, 6);
  // prop roots: each leaves the trunk, arches out and curves down into the mud
  const n = kind === 'bakau' ? 7 + Math.floor(R() * 3) : 0;
  const p0 = new THREE.Vector3();
  const pc = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const at = (t: number, out: THREE.Vector3): THREE.Vector3 => out.set(0, 0, 0).addScaledVector(p0, (1 - t) * (1 - t)).addScaledVector(pc, 2 * t * (1 - t)).addScaledVector(p2, t * t);
  for (let i = 0; i < n; i++) {
    const a = ((i + R() * 0.7) / n) * TAU;
    const reach = (0.9 + R() * 0.95) * s;
    const from = foot + (fork - foot) * (0.5 + R() * 0.7);
    const ex = x + Math.cos(a) * reach;
    const ez = z + Math.sin(a) * reach;
    p0.set(x, from, z);
    pc.set(x + Math.cos(a) * reach * 0.95, from + (0.1 - R() * 0.2) * s, z + Math.sin(a) * reach * 0.95);
    p2.set(ex + Math.cos(a) * 0.06, mudAt(ex, ez) - 0.25, ez + Math.sin(a) * 0.06);
    const thick = (0.05 + R() * 0.02) * s;
    const cuts = [0, 0.3, 0.62, 1];
    for (let k = 0; k < 3; k++) limb(bark, at(cuts[k], new THREE.Vector3()), at(cuts[k + 1], new THREE.Vector3()), thick * (1 - k * 0.14), thick * (0.86 - k * 0.14), ROOT, foot, 4);
    out.roots.push({ a: p0.clone(), bend: pc.clone(), b: p2.clone(), r: thick });
  }
  // knee roots: each comes up out of the mud, bends like a knee and goes down again
  if (kind === 'tumu')
    for (let i = 0; i < 11; i++) {
      const a = R() * TAU;
      const d = (0.5 + R() * 1.1) * s;
      const kx = x + Math.cos(a) * d;
      const kz = z + Math.sin(a) * d;
      const y = groundAt(kx, kz);
      const high = 0.1 + R() * 0.12;
      const dx = Math.cos(a + 0.4) * 0.11;
      const dz = Math.sin(a + 0.4) * 0.11;
      const crest = new THREE.Vector3(kx, y + high, kz);
      limb(bark, new THREE.Vector3(kx - dx, y - 0.06, kz - dz), crest, 0.034, 0.03, ROOT, foot, 5);
      limb(bark, crest, new THREE.Vector3(kx + dx, y - 0.06, kz + dz), 0.03, 0.034, ROOT, foot, 5);
    }
  // two boughs and the crown
  // api-api's leaves are pale and hairy underneath: its crown looks greyer
  const tone = (kind === 'api-api' ? 0.92 : 0.8) + R() * 0.28;
  const spread = (1.75 + R() * 0.75) * s;
  for (let i = 0; i < 2; i++) {
    const a = R() * TAU;
    const end = new THREE.Vector3(mid.x + Math.cos(a) * spread * 0.8, mid.y + height * (0.2 + R() * 0.15), mid.z + Math.sin(a) * spread * 0.8);
    limb(bark, mid.clone().lerp(top, R() * 0.4), end, r * 0.5, r * 0.25, BARK, foot, 4);
    out.boughs.push(end);
    blob(leaf, cards, R, end.x, end.y + 0.3 * s, end.z, spread * (0.72 + R() * 0.2), spread * 0.44, spread * (0.72 + R() * 0.2), fine ? 1 : 0, tone * (0.92 + R() * 0.12));
  }
  blob(leaf, cards, R, top.x, top.y + 0.1 * s, top.z, spread, spread * (0.52 + R() * 0.12), spread * (0.9 + R() * 0.2), fine ? 2 : 1, tone);
  return out;
}

/** Trees that are always there: close to the boardwalk, for shade over it and roots beside it. The first ones have names, because animals live on them. */
const NEAR_TREES: [x: number, z: number, size: number, kind: Kind][] = [
  // on the bank in front of the hide: at its north end, at its south end, and a small one close by
  [-110.3, -64.4, 0.95, 'bakau'],
  [-110.6, -54.6, 1.0, 'api-api'],
  [-107.6, -56.9, 0.68, 'bakau'],
  // behind the osmosis bench, in the roots bay's view
  [-91.9, -71.4, 1.0, 'bakau'],
  [-92.4, -75.6, 0.9, 'bakau'],
  [-89.6, -73.6, 1.1, 'tumu'],
  // along the first stretch and round the mud bank
  [-76.5, -39.6, 0.95, 'api-api'],
  [-83.3, -39.4, 1.05, 'bakau'],
  [-79.2, -52.6, 1.0, 'tumu'],
  [-76.4, -50.2, 0.9, 'bakau'],
  // either side of the way north
  [-91.6, -37.6, 1.0, 'bakau'],
  [-91.6, -50.0, 0.9, 'api-api'],
  [-87.0, -58.4, 1.0, 'bakau'],
  [-95.8, -68.0, 0.9, 'api-api'],
  [-104.4, -67.4, 0.95, 'bakau'],
  [-104.6, -78.0, 0.85, 'api-api'],
  [-96.3, -79.2, 1.0, 'bakau'],
  [-102.0, -86.6, 0.9, 'bakau'],
];
/** the trees on the bank, by their place in the list of trunks */
export const BANK_TREES = { north: 0, south: 1, small: 2 } as const;

export interface Forest {
  /** seen from the concourse */
  far: THREE.Group;
  /** small things, drawn from near by */
  near: THREE.Group;
  /** the trees beside the boardwalk, in the order they are listed */
  trunks: Trunk[];
  /** where every tree stands, for whatever has to walk round them */
  stems: [x: number, z: number][];
  /** let the water rise and fall */
  setTide(level: number): void;
  setQuality(q: Quality): void;
}

export function buildForest(h: HallCtx): Forest {
  const far = new THREE.Group();
  far.name = 'mangrove-forest';
  const near = new THREE.Group();
  near.name = 'mangrove-forest-detail';
  const R = rng(7741);
  const A = AREA;

  /* ---- the mud ---- */
  const x0 = X0;
  const x1 = X1;
  const z0 = Z0;
  const z1 = Z1;
  const nx = NX;
  const nz = NZ;
  const H = heights();
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  const wet = new THREE.Color(0x1d1813);
  const dry = new THREE.Color(0x4f3b27);
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx;
      const z = z0 + ((z1 - z0) * j) / nz;
      const y = H[j * (nx + 1) + i];
      pos.push(x, y, z);
      uv.push(x / 2.6, z / 2.6);
      c.copy(wet).lerp(dry, smooth(SEA - 0.02, SEA + 0.4, y)).multiplyScalar(0.8 + noise(x * 0.5, z * 0.5, 2) * 0.4);
      col.push(c.r, c.g, c.b);
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  mg.setIndex(idx);
  mg.computeVertexNormals();
  const mud = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, normalMap: h.mats.stone.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 0.22 }));
  mud.name = 'mangrove-mud';
  mud.receiveShadow = true;
  far.add(mud);

  /* ---- the brackish water: a green-brown tint over the sea, fading out to the open water ---- */
  const wg = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 14, 18);
  wg.rotateX(-Math.PI / 2);
  wg.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const wp = wg.attributes.position;
  const wc = new Float32Array(wp.count * 4);
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i);
    const z = wp.getZ(i);
    const k = smooth(-112.5, -100, x) * smooth(-104.5, -95, z) * smooth(-32.4, -37, z);
    wc.set([0.13, 0.17, 0.09, 0.7 * k], i * 4);
  }
  wg.setAttribute('color', new THREE.BufferAttribute(wc, 4));
  const tintMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.3, metalness: 0, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const water = new THREE.Mesh(wg, tintMat);
  water.name = 'mangrove-water';
  water.position.y = tideAt(0);
  water.renderOrder = 1;
  far.add(water);

  /* ---- the trees ---- */
  const spots: [number, number, number, Kind][] = [...NEAR_TREES];
  const fits = (x: number, z: number, gap: number): boolean => {
    if (built(x, z, 1.9)) return false;
    if (mudAt(x, z) < SEA - 0.12) return false;
    // clear views: west from the food web bay, and the pool on the mud bank
    if (x > -101 && x < -93.5 && z > -48 && z < -41) return false;
    // …over the bank from the hide, up the creek from the salt bench and over the mud from the mudskipper bench
    if (x < HIDE.x + 1 && z > -69 && z < -49) return false;
    if (x > -94 && x < -88 && z > -68 && z < -60) return false;
    if (x > -81.5 && x < -77 && z > -53 && z < -48) return false;
    if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 0.6) return false;
    return spots.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > gap);
  };
  for (let tries = 0; tries < 2600 && spots.length < 74; tries++) {
    const x = A.minX + 2 + R() * (A.maxX - A.minX - 3.5);
    const z = A.minZ + 1.5 + R() * (A.maxZ - A.minZ - 3);
    if (fits(x, z, 4.1)) spots.push([x, z, 0.8 + R() * 0.45, (['bakau', 'api-api', 'bakau', 'tumu', 'bakau'] as const)[spots.length % 5]]);
  }
  const sets = [0, 1].map((i) => ({ bark: new Batch(`mangrove-bark-${i}`, h.mats.bark, { uvScale: 1.4, cast: i === 0 }), leaf: new Batch(`mangrove-leaves-${i}`, h.mats.leafSolid, { uvScale: 1.3, cast: i === 0 }), cards: [] as Inst[] }));
  // Three tiers. The trees by the boardwalk and one in five of the others are drawn at every quality level;
  // two more in five are drawn from medium up, in the same meshes (and only these meshes cast shadows);
  // the last two in five are a second pair of meshes, drawn from medium up, that cast none.
  const tier = (i: number): number => (i < NEAR_TREES.length || i % 5 === 0 ? 0 : i % 5 < 3 ? 1 : 2);
  const core = { bark: 0, leaf: 0, cards: 0 };
  const trunks: Trunk[] = [];
  for (const t of [0, 1, 2]) {
    spots.forEach(([x, z, s, kind], i) => {
      if (tier(i) !== t) return;
      const set = t < 2 ? sets[0] : sets[1];
      const trunk = tree(set.bark, set.leaf, set.cards, R, x, z, s, i < NEAR_TREES.length, kind);
      if (i < NEAR_TREES.length) trunks.push(trunk);
    });
    if (t === 0) {
      core.bark = given.get(sets[0].bark) ?? 0;
      core.leaf = given.get(sets[0].leaf) ?? 0;
      core.cards = sets[0].cards.length;
    }
  }
  const extra: THREE.Object3D[] = [];
  const cardMeshes: THREE.InstancedMesh[] = [];
  /** the always-drawn meshes, with how many of their vertices belong to the first tier */
  const ranged: [THREE.Mesh, number][] = [];
  sets.forEach((set, i) => {
    for (const b of [set.bark, set.leaf]) {
      const mesh = b.build();
      if (!mesh) continue;
      far.add(mesh);
      if (i === 1) extra.push(mesh);
      else ranged.push([mesh, b === set.bark ? core.bark : core.leaf]);
    }
  });
  // every crown's leaf cards in one mesh; the first are those of the trees that are always drawn
  const all = [...sets[0].cards, ...sets[1].cards];
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), h.mats.cards, Math.max(1, all.length));
  leaves.name = 'mangrove-leaf-cards';
  const an = new Float32Array(Math.max(1, all.length) * 3);
  all.forEach((it, i) => {
    leaves.setMatrixAt(i, it.m);
    leaves.setColorAt(i, it.c);
    an.set([it.n!.x, it.n!.y, it.n!.z], i * 3);
  });
  leaves.geometry.setAttribute('aN', new THREE.InstancedBufferAttribute(an, 3));
  leaves.count = all.length;
  leaves.castShadow = false;
  leaves.receiveShadow = true;
  leaves.frustumCulled = false;
  far.add(leaves);
  cardMeshes.push(leaves);

  /* ---- pencil roots: thin spikes standing out of the mud all round each api-api, thickest close to its trunk ---- */
  const list: Inst[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  spots.forEach(([tx, tz, ts, kind], i) => {
    if (kind !== 'api-api' || toDeck(tx, tz) > 14) return;
    const count = i < NEAR_TREES.length ? 95 : 42;
    for (let k = 0; k < count; k++) {
      const a = R() * TAU;
      const rr = (0.35 + Math.pow(R(), 0.7) * 2.5) * ts;
      const x = tx + Math.cos(a) * rr;
      const z = tz + Math.sin(a) * rr;
      const y = groundAt(x, z);
      if (built(x, z, 0.25) || y < SEA - 0.04) continue;
      // up to about 20 cm of each stands clear of the mud
      const s = 0.12 + R() * 0.13;
      m.compose(new THREE.Vector3(x, y - 0.03, z), q.setFromEuler(e.set((R() - 0.5) * 0.24, R() * TAU, (R() - 0.5) * 0.24)), new THREE.Vector3(0.62, s, 0.62));
      const g = 0.34 + R() * 0.2;
      list.push({ m: m.clone(), c: new THREE.Color(g * 1.08, g, g * 0.86) });
    }
  });
  const spike = tint(scaleUV(new THREE.ConeGeometry(0.028, 1, 4, 1, true).translate(0, 0.5, 0), 0.4, 0.5), 0xffffff);
  const pencil = instanced('mangrove-pencil-roots', spike, h.mats.bark, list, R, { cast: false, receive: true });
  pencil.frustumCulled = false;
  near.add(pencil);

  return {
    far,
    near,
    trunks,
    stems: spots.map(([x, z]) => [x, z]),
    setTide(level) {
      water.position.y = level;
    },
    setQuality(quality) {
      const low = quality.name === 'low';
      for (const o of extra) o.visible = !low;
      for (const [mesh, n] of ranged) mesh.geometry.setDrawRange(0, low ? n : Infinity);
      for (const m of cardMeshes) m.count = low ? core.cards : all.length;
      pencil.count = Math.round((pencil.userData.full as number) * (low ? 0.5 : 1));
    },
  };
}
