// The lower molar as it is seen and worked on, between its two neighbours in the gum. What happens to it is worked out
// in cavity.ts; this file draws the net of points and finds where the pointer is on it.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { merge, place } from '../../../core/geo';
import { clamp, smooth } from '../../../core/math';
import { ENAMEL, FIRST, Molar, NET, netOf, PREMOLAR, rim, SECOND, SIZE, toGroove, type Crown, type Work } from './cavity';
import { DeepMolar } from './deep';
import type { Look } from './look';
import { CrownMolar, SHOULDER, SIDE, TINTS } from './stump';

const NEIGHBOURS: { t: Crown; x: number; z: number; ry: number }[] = [
  { t: PREMOLAR, x: -SIZE.a - PREMOLAR.a - 0.01, z: -0.04, ry: 0.05 },
  { t: SECOND, x: SIZE.a + SECOND.a + 0.01, z: -0.03, ry: -0.04 },
  { t: { ...PREMOLAR, a: 0.68, b: 0.74 }, x: -SIZE.a - PREMOLAR.a * 2 - 0.7, z: -0.12, ry: 0.12 },
];

/** where the pointer is on the picture */
export interface Place {
  on: 'tooth' | 'gum' | 'air';
  x: number;
  z: number;
  point: THREE.Vector3;
}

const C = (hex: number): [number, number, number] => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
const HUE = {
  enamel: C(0xe9dfc8),
  groove: C(0xc9a678),
  dentine: C(0xe6c07c),
  rot: C(0x2b1509),
  soft: C(0x85501f),
  shadow: C(0x7a6248),
  chalk: C(0xffffff),
  filling: C(0xf6efe1),
  paste: C(0xfff2d6),
  gel: C(0x1d55e6),
  // the sealant is pink while it is liquid, to be seen well, and white when it is hard
  sealWet: C(0xf0688f),
  seal: C(0xffffff),
  mark: C(0x081a86),
  dirt: C(0x7d5a26),
} as const;

/** The sides of a crown, from its rim down into the gum. `ring` goes round the rim, seen from above. */
function sides(ring: { x: number; y: number; z: number }[], a: number, b: number, DOWN = 12): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const n = ring.length;
  const [top, neck] = [HUE.enamel, C(0xe3c899)];
  for (let j = 0; j <= DOWN; j++) {
    const k = j / DOWN;
    for (const p of ring) {
      const [ox, oz] = [p.x / (a * a), p.z / (b * b)];
      const l = Math.hypot(ox, oz) || 1;
      // the sides bulge a little and draw in at the neck
      const out = 0.075 * Math.sin(Math.min(1, k * 1.35) * Math.PI) - 0.16 * smooth(0.62, 1, k);
      const y = p.y + (-0.5 - p.y) * k;
      pos.push(p.x + (ox / l) * out, y, p.z + (oz / l) * out);
      const up = 0.62 * (1 - smooth(0, 0.3, k)) - 0.25 * smooth(0.5, 0.9, k);
      const m = Math.hypot(1, up);
      nor.push(ox / l / m, up / m, oz / l / m);
      const f = smooth(0.35, 0.8, k);
      const shade = 1 - 0.3 * smooth(0.55, 0.95, Math.abs(p.x) / a);
      col.push(...[0, 1, 2].map((i) => (top[i] + (neck[i] - top[i]) * f) * shade));
      uv.push(p.x * 0.5 + p.z * 0.5, y * 0.5);
    }
  }
  for (let j = 0; j < DOWN; j++) for (let i = 0; i < n; i++) {
    const [p, q] = [j * n + i, j * n + ((i + 1) % n)];
    index.push(p, q, p + n, q, q + n, p + n);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** the points of a net along its edge, round and round */
function edge(side: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < side - 1; i++) out.push(i);
  for (let j = 0; j < side - 1; j++) out.push(j * side + side - 1);
  for (let i = side - 1; i > 0; i--) out.push((side - 1) * side + i);
  for (let j = side - 1; j > 0; j--) out.push(j * side);
  return out;
}
function netIndex(side: number): number[] {
  const index: number[] = [];
  for (let j = 0; j < side - 1; j++) for (let i = 0; i < side - 1; i++) {
    const p = j * side + i;
    index.push(p, p + side, p + 1, p + 1, p + side, p + side + 1);
  }
  return index;
}
/** the normals of a net, from the points beside each point; at the rim they lean out, to meet the sides */
function netNormals(x: Float32Array, y: ArrayLike<number>, z: Float32Array, side: number, a: number, b: number, out: Float32Array, step = 1): void {
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const k = j * side + i;
    let nx: number;
    let ny: number;
    let nz: number;
    if (i === 0 || j === 0 || i === side - 1 || j === side - 1) {
      const [ox, oz] = [x[k] / (a * a), z[k] / (b * b)];
      const l = Math.hypot(ox, oz) || 1;
      [nx, ny, nz] = [ox / l, 0.62, oz / l];
    } else {
      const [p, q, r, s] = [k - 1, k + 1, k - side, k + side];
      const [ux, uy, uz] = [x[q] - x[p], y[q * step] - y[p * step], z[q] - z[p]];
      const [vx, vy, vz] = [x[s] - x[r], y[s * step] - y[r * step], z[s] - z[r]];
      [nx, ny, nz] = [vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux];
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    out[k * 3] = nx / l;
    out[k * 3 + 1] = ny / l;
    out[k * 3 + 2] = nz / l;
  }
}

/** a crown on which nothing is done */
export function crownOf(t: Crown, side = 45, down = 12): THREE.BufferGeometry {
  const net = netOf(t, side);
  const n = side * side;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    pos.set([net.x[i], net.y[i], net.z[i]], i * 3);
    const g = toGroove(net.x[i], net.z[i], t.grooves);
    const k = 0.75 * Math.exp(-((g / 0.05) ** 2)) * (net.rho[i] < 0.85 ? 1 : 0);
    col.set([0, 1, 2].map((c) => HUE.enamel[c] + (HUE.groove[c] - HUE.enamel[c]) * k), i * 3);
    uv.set([net.x[i] * 0.5, net.z[i] * 0.5], i * 2);
  }
  netNormals(net.x, net.y, net.z, side, t.a, t.b, nor);
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  top.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  top.setAttribute('color', new THREE.BufferAttribute(col, 3));
  top.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  top.setIndex(netIndex(side));
  return merge([top, sides(edge(side).map((i) => ({ x: net.x[i], y: net.y[i], z: net.z[i] })), t.a, t.b, down)]);
}

/** the gum round the row, highest between two teeth */
function gum(): THREE.BufferGeometry {
  const [W, D] = [170, 110];
  const [X, Z] = [5.2, 3.6];
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const row = [{ t: FIRST, x: 0, z: 0 }, ...NEIGHBOURS];
  const [edgeC, body, low] = [C(0xcf4a52), C(0xdb7478), C(0x9c3038)];
  for (let j = 0; j <= D; j++) for (let i = 0; i <= W; i++) {
    const [x, z] = [-X + (2 * X * i) / W, -Z + (2 * Z * j) / D];
    let d = Infinity;
    // the edge of the gum follows the tooth: a point just inside a tooth moves out to its outline
    let [ex, ez] = [x, z];
    // how far the teeth reach across the row here: glides from one tooth to the next
    let [half, weight] = [0, 0];
    for (const o of row) {
      const [px, pz] = [x - o.x, z - o.z];
      const r = Math.hypot(px, pz);
      const far = r > 1e-6 ? r - rim(px / r, pz / r, o.t) : -1;
      if (far < 0 && far > -0.12) [ex, ez] = [o.x + (px * (r - far)) / r, o.z + (pz * (r - far)) / r];
      d = Math.min(d, far);
      const w = Math.exp(-((x - o.x) ** 2) / 0.5) + 1e-6;
      half += o.t.b * w;
      weight += w;
    }
    half /= weight;
    const out = Math.max(0, d);
    const across = Math.abs(z) - half;
    // up in a roll against the tooth, up between two teeth, and away down to the cheek and the tongue
    let y = 0.14 + 0.13 * (1 - Math.exp(-out / 0.07)) - 0.1 * smooth(0.1, 0.5, out) + 0.34 * (1 - smooth(-0.55, 0.1, across));
    y -= 1.35 * smooth(0.15, 1.7, across) ** 1.15;
    y += 0.03 * Math.sin(x * 2.9 + 1) * smooth(0.2, 0.8, across);
    pos.push(ex, d <= -0.12 ? -0.4 : y, ez);
    const [f, g] = [smooth(0.02, 0.3, out), smooth(0.7, 1.7, across)];
    const c = [0, 1, 2].map((k) => (edgeC[k] + (body[k] - edgeC[k]) * f) * (1 - g) + low[k] * g);
    const shade = 1 - 0.25 * smooth(2.6, 4.6, Math.abs(x));
    col.push(c[0] * shade, c[1] * shade, c[2] * shade);
    uv.push(x * 0.42, z * 0.42);
  }
  const n = W + 1;
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
    const p = j * n + i;
    index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The colour of point i of the tooth as it is now, into c; `groove` is how far it is from a groove. Returns how rough it is. */
function colourAt(t: Molar, i: number, groove: number, c: number[]): number {
  const { x, z, rho } = t.net;
  const mix = (to: readonly number[], k: number): void => {
    if (k <= 0) return;
    for (let j = 0; j < 3; j++) c[j] += (to[j] - c[j]) * k;
  };
  [c[0], c[1], c[2]] = HUE.enamel;
  let rough = 0.17;
  const inside = rho[i] < 0.85;
  if (inside) mix(HUE.groove, 0.62 * Math.exp(-((groove / 0.05) ** 2)) * (1 - clamp(t.dug[i] / 0.1, 0, 1)));
  const left = t.decay[i] - t.dug[i];
  const cavity = Math.max(0, t.dug[i] - t.hard[i] - t.soft[i]);
  if (left > 0.004) {
    // decay under the surface shines through as a shadow; where it is open it is dark and crumbling
    const open = smooth(0.02, 0.1, t.dug[i]);
    mix(HUE.shadow, 0.72 * smooth(0, 0.3, left) * (1 - open));
    mix(HUE.soft, open);
    mix(HUE.rot, open * smooth(0.02, 0.34, left) * (0.75 + 0.25 * Math.sin(x[i] * 57 + z[i] * 31) * Math.sin(z[i] * 49)));
    rough += 0.62 * open;
  } else if (t.dug[i] > 0.01) {
    mix(HUE.dentine, smooth(ENAMEL - 0.1, ENAMEL + 0.05, t.dug[i]) * 0.9);
    rough = 0.42;
  }
  rough += t.under(i, mix);
  if (t.etched[i]) {
    mix(HUE.chalk, 0.4 * (1 - t.bond[i]));
    rough += 0.4 * (1 - t.bond[i]);
  }
  if (t.bond[i]) rough = rough + (0.06 - rough) * t.bond[i] * (t.hard[i] || t.bondHard ? 0.55 : 1);
  if (t.hard[i] + t.soft[i] > 0.004) {
    const k = smooth(0.004, 0.05, t.hard[i] + t.soft[i]);
    mix(t.soft[i] > 0.004 ? HUE.paste : HUE.filling, k);
    rough += ((t.soft[i] > 0.004 ? 0.1 : 0.24) - rough) * k;
  }
  // (a deep hole is lit better: there the student has to tell soft decay from firm tooth)
  const dark = 1 - (t.work === 'deep' ? 0.34 : 0.6) * smooth(0, 0.62, cavity);
  if (dark < 1) for (let k = 0; k < 3; k++) c[k] *= dark;
  if (t.dirt[i]) {
    mix(HUE.dirt, 0.88 * t.dirt[i]);
    rough += (0.8 - rough) * t.dirt[i];
  }
  if (t.gel[i]) {
    mix(HUE.gel, smooth(0.02, 0.4, t.gel[i]) * 0.94);
    rough += (0.05 - rough) * smooth(0.02, 0.4, t.gel[i]);
  }
  if (t.seal[i]) {
    mix(t.sealHard ? HUE.seal : HUE.sealWet, smooth(0.05, 0.6, t.seal[i]) * 0.94);
    rough += ((t.sealHard ? 0.2 : 0.05) - rough) * smooth(0.05, 0.6, t.seal[i]);
  }
  if (t.mark[i]) {
    mix(HUE.mark, 0.94 * smooth(0.05, 0.6, t.mark[i]));
    rough += 0.3 * t.mark[i];
  }
  return rough;
}

/** The molar as a model with few triangles, for a stand in the museum: every fifth point of the net. */
export function molarModel(t: Molar): THREE.BufferGeometry {
  const EVERY = 5;
  const side = (NET - 1) / EVERY + 1;
  const n = side * side;
  const [px, py, pz] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  const [pos, nor, col, uv] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 2)];
  const c = [0, 0, 0];
  for (let k = 0; k < n; k++) {
    const i = Math.floor(k / side) * EVERY * NET + (k % side) * EVERY;
    [px[k], py[k], pz[k]] = [t.seen.x[i], t.height(i), t.seen.z[i]];
    pos.set([px[k], py[k], pz[k]], k * 3);
    colourAt(t, i, toGroove(px[k], pz[k]), c);
    col.set(c, k * 3);
  }
  netNormals(px, py, pz, side, SIZE.a, SIZE.b, nor);
  const top = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]] as const) top.setAttribute(name, new THREE.BufferAttribute(list, size));
  top.setIndex(netIndex(side));
  return merge([top, sides(edge(side).map((k) => ({ x: px[k], y: py[k], z: pz[k] })), SIZE.a, SIZE.b, 3)]);
}

/** The teeth of the upper jaw that bite on this one, in their gum: the same row upside down. */
export function upperRow(): { teeth: THREE.BufferGeometry; gum: THREE.BufferGeometry } {
  const teeth = [crownOf(FIRST), ...NEIGHBOURS.map((o) => place(crownOf(o.t), o.x, 0, o.z, 0, o.ry, 0))];
  return { teeth: merge(teeth).rotateX(Math.PI), gum: gum().rotateX(Math.PI) };
}

/** The new crown, open below: its edge lies at y = 0. */
export function crownShell(side = 41, down = 12): THREE.BufferGeometry {
  const g = crownOf(FIRST, side, down);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, p.getY(i) - SHOULDER));
  return g;
}

const BEADS = 10;

export class MolarSet {
  readonly object = new THREE.Group();
  tooth: Molar;
  /** the sides of the tooth that is worked on: they move in when it is ground down for a crown */
  private readonly own: THREE.Mesh;
  private readonly ownWas: Float32Array;
  private readonly ownPaint: Float32Array;
  private readonly rim = edge(NET);
  private ground = false;
  private readonly side: { on: Place['on']; tree: MeshBVH };
  /** cement that came out round the edge of a crown */
  private readonly beads: THREE.InstancedMesh;
  private readonly top: THREE.Mesh;
  private readonly rest: THREE.Mesh;
  private readonly gum: THREE.Mesh;
  private readonly material: THREE.MeshStandardMaterial;
  /** the enamel of this patient's back teeth: it has their colour */
  readonly enamel: THREE.MeshStandardMaterial;
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  private readonly col: Float32Array;
  private readonly gloss: Float32Array;
  private readonly trees: { on: Place['on']; tree: MeshBVH }[];
  private readonly made: { dispose(): void }[] = [];
  private readonly groove: Float32Array;
  private dirty = true;

  constructor(look: Look) {
    this.enamel = look.tooth.clone();
    this.tooth = new Molar('fill', 1);
    const n = NET * NET;
    const { x, z, y } = this.tooth.net;
    this.pos = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.gloss = new Float32Array(n);
    this.groove = Float32Array.from(x, (v, i) => toGroove(v, z[i]));
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) uv.set([x[i] * 0.5, z[i] * 0.5], i * 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('gloss', new THREE.BufferAttribute(this.gloss, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(netIndex(NET));
    // each point says how rough it is: wet gel, chalky enamel, crumbling decay
    this.material = look.tooth.clone();
    this.material.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vGloss;');
    };
    this.material.customProgramCacheKey = () => 'dental-gloss';
    this.top = new THREE.Mesh(g, this.material);
    this.top.name = 'dental-molar-top';
    this.top.frustumCulled = false;
    const round = this.rim.map((i) => ({ x: x[i], y: y[i], z: z[i] }));
    const others = NEIGHBOURS.map((o) => place(crownOf(o.t), o.x, 0, o.z, 0, o.ry, 0));
    this.own = new THREE.Mesh(sides(round, SIZE.a, SIZE.b), this.enamel);
    this.own.name = 'dental-molar-sides';
    this.own.frustumCulled = false;
    this.ownWas = Float32Array.from(this.own.geometry.attributes.position.array);
    this.ownPaint = Float32Array.from(this.own.geometry.attributes.color.array);
    this.rest = new THREE.Mesh(merge(others), this.enamel);
    this.rest.name = 'dental-molars';
    this.gum = new THREE.Mesh(gum(), look.gum);
    this.gum.name = 'dental-molar-gum';
    const drop = new THREE.SphereGeometry(1, 12, 8);
    drop.setAttribute('color', new THREE.BufferAttribute(new Float32Array(drop.attributes.position.count * 3).fill(1), 3));
    this.beads = new THREE.InstancedMesh(drop, look.plastic, BEADS);
    this.beads.name = 'dental-cement';
    this.beads.frustumCulled = false;
    this.beads.visible = false;
    for (let i = 0; i < BEADS; i++) this.beads.setColorAt(i, new THREE.Color(0xf0dfa6));
    this.made.push(drop);
    this.object.add(this.top, this.own, this.rest, this.gum, this.beads);
    const back = new THREE.SphereGeometry(1, 36, 20);
    const pc = back.attributes.position;
    const tone = new Float32Array(pc.count * 3);
    const [a, b] = [C(0xa9484e), C(0x3a1216)];
    for (let i = 0; i < pc.count; i++) {
      const k = smooth(-0.1, 0.8, pc.getY(i));
      tone.set([0, 1, 2].map((c) => b[c] + (a[c] - b[c]) * k), i * 3);
    }
    back.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    const wrap = back.attributes.uv;
    for (let i = 0; i < wrap.count; i++) wrap.setXY(i, wrap.getX(i) * 15, wrap.getY(i) * 3);
    const tongue = new THREE.Mesh(back, look.gum);
    tongue.name = 'dental-molar-tongue';
    tongue.scale.set(6.5, 1.7, 2.3);
    tongue.position.set(-0.6, -0.4, -4.2);
    this.object.add(tongue);
    this.made.push(back);
    this.draw();
    // the pointer is looked for on the tooth as it was, and then followed down into it (see pick)
    const still = (of: THREE.BufferGeometry): MeshBVH => {
      const c = new THREE.BufferGeometry();
      c.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(of.attributes.position.array), 3));
      c.setIndex(Array.from(of.index!.array));
      this.made.push(c);
      return new MeshBVH(c);
    };
    this.side = { on: 'gum', tree: still(this.own.geometry) };
    this.trees = [
      { on: 'tooth', tree: still(g) },
      this.side,
      { on: 'gum', tree: new MeshBVH(this.rest.geometry) },
      { on: 'gum', tree: new MeshBVH(this.gum.geometry) },
    ];
  }

  reset(work: Work, seed: number): void {
    this.tooth = work === 'deep' ? new DeepMolar(seed) : work === 'crown' ? new CrownMolar(seed) : new Molar(work, seed);
    // a patient's teeth have one colour, and only the colour of a crown makes it matter
    const tint = TINTS[this.tooth instanceof CrownMolar ? this.tooth.shade : 0];
    for (const m of [this.material, this.enamel]) m.color.setRGB(...tint);
    this.side.on = work === 'crown' ? 'tooth' : 'gum';
    this.dirty = true;
    this.draw();
  }

  /** something was done to the tooth: draw it again before the next picture */
  touch(): void {
    this.dirty = true;
  }

  draw(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const t = this.tooth;
    const { x, z } = t.seen;
    const { pos, col, gloss } = this;
    const c = [0, 0, 0];
    for (let i = 0; i < x.length; i++) {
      pos[i * 3] = x[i];
      pos[i * 3 + 1] = t.height(i);
      pos[i * 3 + 2] = z[i];
      const rough = colourAt(t, i, this.groove[i], c);
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
      gloss[i] = clamp(rough, 0.04, 1);
    }
    const y = this.heights;
    for (let i = 0; i < y.length; i++) y[i] = pos[i * 3 + 1];
    netNormals(x, y, z, NET, SIZE.a, SIZE.b, this.nor);
    const g = this.top.geometry;
    for (const k of ['position', 'normal', 'color', 'gloss']) g.attributes[k].needsUpdate = true;
    this.drawSides();
  }
  /** The sides follow the edge of the top, down to the step on which a crown sits. */
  private drawSides(): void {
    const t = this.tooth instanceof CrownMolar && !this.tooth.crowned ? this.tooth : null;
    this.beads.visible = this.tooth instanceof CrownMolar && this.tooth.beads.some((b) => b.left > 0);
    if (this.beads.visible) {
      const m = new THREE.Matrix4();
      const { beads } = this.tooth as CrownMolar;
      for (let i = 0; i < BEADS; i++) {
        const b = beads[i];
        const r = b && b.left > 0 ? b.r * (0.55 + 0.45 * b.left) : 0;
        this.beads.setMatrixAt(i, b ? m.makeScale(r, r * 0.8, r).setPosition(b.x, b.y, b.z) : m.makeScale(0, 0, 0));
      }
      this.beads.instanceMatrix.needsUpdate = true;
    }
    if (!t && !this.ground) return;
    this.ground = !!t;
    const { position: p, color: c } = this.own.geometry.attributes;
    const [was, paint] = [this.ownWas, this.ownPaint];
    const n = this.rim.length;
    for (let k = 0; k < p.count; k++) {
      const i = this.rim[k % n];
      const [x, y, z] = [was[k * 3], was[k * 3 + 1], was[k * 3 + 2]];
      if (!t) {
        p.setXYZ(k, x, y, z);
        c.setXYZ(k, paint[k * 3], paint[k * 3 + 1], paint[k * 3 + 2]);
        continue;
      }
      // the upper rings go down to the step, and the others from its outer edge on into the gum
      const ring = Math.floor(k / n);
      const [last, step] = [p.count / n - 1, 8];
      const top = t.height(i);
      const low = ring <= step ? top + (SHOULDER - top) * (ring / step) : SHOULDER + (-0.5 - SHOULDER) * ((ring - step - 1) / (last - step - 1));
      const over = ring <= step ? 1 : 0;
      const r = Math.hypot(x, z);
      const f = (r - SIDE * t.off[i] * over) / r;
      p.setXYZ(k, x * f, low, z * f);
      // above the step the side has the colour of the edge
      for (let q = 0; q < 3; q++) c.setComponent(k, q, paint[k * 3 + q] + (this.col[i * 3 + q] - paint[k * 3 + q]) * over);
    }
    p.needsUpdate = c.needsUpdate = true;
  }
  private readonly heights = new Float32Array(NET * NET);

  /** What the pointer is on. `ray` in the set's own space. */
  pick(ray: THREE.Ray): Place {
    let best: { on: Place['on']; d: number; point: THREE.Vector3 } | null = null;
    for (const { on, tree } of this.trees) {
      const hit = tree.raycastFirst(ray, THREE.DoubleSide);
      if (hit && (!best || hit.distance < best.d)) best = { on, d: hit.distance, point: hit.point.clone() };
    }
    if (best?.on === 'tooth') return this.sink(best.point, ray.direction);
    if (best) return { on: best.on, x: best.point.x, z: best.point.z, point: best.point };
    const point = new THREE.Vector3();
    ray.at(ray.direction.y < -1e-3 ? (1.2 - ray.origin.y) / ray.direction.y : 6, point);
    return { on: 'air', x: point.x, z: point.z, point };
  }

  /** From the old surface on along the ray, until it meets the surface as it is now: in a deep hole that is further on. */
  private sink(from: THREE.Vector3, along: THREE.Vector3): Place {
    const at = new THREE.Vector3();
    const p = from.clone();
    // the side of the tooth counts as its edge
    const inside = (v: THREE.Vector3): void => {
      const r = Math.hypot(v.x, v.z);
      const far = r > 1e-6 ? rim(v.x / r, v.z / r) * 0.985 : 1;
      if (r > far) v.set((v.x * far) / r, v.y, (v.z * far) / r);
    };
    for (let n = 0; n < 24; n++) {
      inside(p);
      this.spot(p.x, p.z, at);
      const gap = p.y - at.y;
      if (gap < 0.03 || along.y > -0.1) break;
      p.addScaledVector(along, Math.min(0.12, gap * 0.8));
    }
    return { on: 'tooth', x: at.x, z: at.z, point: at };
  }

  /** the surface at (x, z) as it is now */
  spot(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
    const { net } = this.tooth;
    let [best, far] = [0, Infinity];
    for (let i = 0; i < net.x.length; i++) {
      const d = (net.x[i] - x) ** 2 + (net.z[i] - z) ** 2;
      if (d < far) [best, far] = [i, d];
    }
    return out.set(x, this.tooth.height(best), z);
  }

  dispose(): void {
    this.top.geometry.dispose();
    this.rest.geometry.dispose();
    this.own.geometry.dispose();
    this.beads.dispose();
    this.gum.geometry.dispose();
    this.material.dispose();
    this.enamel.dispose();
    for (const m of this.made) m.dispose();
    this.object.removeFromParent();
  }
}
