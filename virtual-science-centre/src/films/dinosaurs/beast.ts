// The animals of the film. Each is one skin, drawn as rings along its spine and its legs, over a set of loose bones that are
// put in place again for every moment of the film: the spine as a chain, the legs from where the feet stand on the ground, so
// that no foot slides. An animal looks along +z, y is up, and it stands on y = 0. Sizes are in metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, smooth, TAU } from '../../core/math';
import { NOISE } from '../kit/glsl';

/** one ring of a tube: where along the animal, how high, half as wide and half as high as it is, and how flat its top is */
export type Ring = [z: number, y: number, w: number, h: number, x?: number];

export interface LegSpec {
  /** joints from the hip (or shoulder) down to the ground: x to the left side */
  at: [x: number, y: number, z: number][];
  /** half thickness at each joint */
  r: number[];
  /** which way the middle joint bends: 1 forward (a knee), -1 backward (an elbow) */
  bend: 1 | -1;
  /** toes: how many, how long, how thick, how far they spread */
  toes: { n: number; long: number; r: number; spread: number; claw?: number };
  /** where in the step this leg is (0..1); its partner on the other side is half a step away */
  phase: number;
  /** bone of the spine that carries it */
  on: number;
}

export interface BeastSpec {
  /** from the tip of the tail to the neck */
  body: Ring[];
  /** which rings are joints of the spine, by z: the bones lie between them */
  joints: number[];
  legs: LegSpec[];
  /** how far the animal goes in one step of the same foot, how much of the time a foot is on the ground, how high it lifts */
  stride: number;
  duty: number;
  lift: number;
  /** extra pieces, each fixed to one bone of the spine (negative: counted from the head end) or to the jaw */
  extras: { geo: THREE.BufferGeometry; bone: number | 'jaw' }[];
  /** the hinge of the jaw */
  jaw?: [y: number, z: number];
  /** colour of the skin at a place (rest position) */
  paint(p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color): void;
  /** size of the pattern of scales or feathers, in marks to the metre, and how strong it is */
  grain: number;
  rough?: number;
  wrinkle?: number;
}

export interface BeastPose {
  x: number;
  z: number;
  /** height of the ground under it */
  y?: number;
  /** 0 looks along +z; a quarter turn looks along +x */
  yaw: number;
  /** metres walked: drives the feet. Leave it alone and the animal stands still */
  gone: number;
  /** 0 stands, 1 walks: how far the feet move */
  walk?: number;
  /** seconds, for breathing and the swaying of the tail */
  t: number;
  /** radians each: the neck up, the neck to its left, the head down or up, the jaw open */
  neck?: number;
  turn?: number;
  nod?: number;
  jaw?: number;
  /** the whole body tipped up at the front, and lowered (0..1) */
  pitch?: number;
  crouch?: number;
  /** how much the tail swings */
  tail?: number;
  /** shivering of the ground, in metres */
  shake?: number;
}

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** a smooth line through given numbers */
function through(rows: number[][], u: number): number[] {
  const x = clamp(u, 0, 1) * (rows.length - 1);
  const i = Math.min(rows.length - 2, Math.floor(x));
  const f = x - i;
  const [a, b, c, d] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}

/** A closed tube along a line of points; `r` gives the two half sizes, and the tube may be flatter above or below. */
export function tube(rows: number[][], steps: number, round: number, o: { square?: number; belly?: number } = {}): THREE.BufferGeometry {
  // rows: x, y, z, half width, half height
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const sq = o.square ?? 2;
  const p = V(0, 0, 0);
  const q = V(0, 0, 0);
  const along = V(0, 0, 0);
  const side = V(0, 0, 0);
  const up = V(0, 0, 0);
  const n = round + 1;
  for (let j = 0; j <= steps; j++) {
    const u = j / steps;
    const [x, y, z, w, h] = through(rows, u);
    const a = through(rows, Math.max(0, u - 0.01));
    const b = through(rows, Math.min(1, u + 0.01));
    p.set(x, y, z);
    along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    // the side of the tube stays level: these are animals, not ropes
    side.set(1, 0, 0).addScaledVector(along, -along.x).normalize();
    up.crossVectors(along, side).normalize();
    for (let i = 0; i <= round; i++) {
      const t = (i / round) * TAU;
      const [s, c] = [Math.sin(t), Math.cos(t)];
      const e = 2 / sq;
      const sx = Math.sign(s) * Math.abs(s) ** e;
      const cy = Math.sign(c) * Math.abs(c) ** e;
      const low = c < 0 ? 1 + (o.belly ?? 0) * -c : 1;
      q.copy(p).addScaledVector(side, sx * Math.max(0.002, w) * low).addScaledVector(up, cy * Math.max(0.002, h));
      pos.push(q.x, q.y, q.z);
      uv.push(u, i / round);
    }
  }
  for (let j = 0; j < steps; j++) for (let i = 0; i < round; i++) index.push(j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1);
  // the ends are closed with a point
  for (const [row, flip] of [[0, false], [steps, true]] as const) {
    const [x, y, z] = through(rows, row / steps);
    const k = pos.length / 3;
    pos.push(x, y, z);
    uv.push(row / steps, 0.5);
    for (let i = 0; i < round; i++) index.push(...(flip ? [k, row * n + i + 1, row * n + i] : [k, row * n + i, row * n + i + 1]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  weld(g, steps, round);
  return g;
}
/** the first and the last point of each ring are the same place: give them one normal, so that no seam shows */
function weld(g: THREE.BufferGeometry, steps: number, round: number): void {
  const n = g.attributes.normal as THREE.BufferAttribute;
  const [a, b] = [V(0, 0, 0), V(0, 0, 0)];
  for (let j = 0; j <= steps; j++) {
    const [i, k] = [j * (round + 1), j * (round + 1) + round];
    a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, k)).normalize();
    n.setXYZ(i, a.x, a.y, a.z);
    n.setXYZ(k, a.x, a.y, a.z);
  }
}

/** a horn or a claw: a cone that bends from one point over a second to its tip */
export function horn(a: number[], b: number[], c: number[], r: number, round = 8): THREE.BufferGeometry {
  return tube([[...a, r, r], [...b, r * 0.62, r * 0.62], [...c, r * 0.03, r * 0.03]], 9, round);
}
/** colour a piece evenly, or by place */
export function dyed(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation | ((p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void)): THREE.BufferGeometry {
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  const p = V(0, 0, 0);
  const m = V(0, 0, 0);
  if (typeof colour !== 'function') c.set(colour);
  for (let i = 0; i < n; i++) {
    if (typeof colour === 'function') colour(p.fromBufferAttribute(g.attributes.position, i), m.fromBufferAttribute(g.attributes.normal, i), c);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
/** join pieces that were made in different ways */
export function fuse(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  for (const g of list) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  }
  return mergeGeometries(list)!;
}
/** both sides at once: a piece and its mirror picture */
export function pair(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const m = g.clone().scale(-1, 1, 1);
  if (!m.index) m.setIndex(Array.from({ length: m.attributes.position.count }, (_, i) => i));
  const idx = m.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    idx.setX(i, idx.getX(i + 1));
    idx.setX(i + 1, a);
  }
  return fuse([g, m]);
}

type Weight = [bone: number, k: number][];

function skin(g: THREE.BufferGeometry, weigh: (p: THREE.Vector3, i: number) => Weight): THREE.BufferGeometry {
  const n = g.attributes.position.count;
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  const p = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const w = weigh(p.fromBufferAttribute(g.attributes.position, i), i);
    const sum = w.reduce((a, [, k]) => a + k, 0);
    w.slice(0, 4).forEach(([b, k], j) => {
      si[i * 4 + j] = b;
      sw[i * 4 + j] = k / sum;
    });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

interface Leg {
  spec: LegSpec;
  side: 1 | -1;
  /** number of its first bone; one bone for each part, from the thigh to the foot */
  first: number;
  rest: THREE.Vector3[];
  long: number[];
  phase: number;
}

export interface Beast {
  mesh: THREE.SkinnedMesh;
  pose(p: BeastPose): void;
  /** where a bone's rest point is now, in the world: for a label, or a camera that follows the head */
  place(bone: number, rest: THREE.Vector3Like, out: THREE.Vector3): THREE.Vector3;
  head: number;
  height: number;
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const X = V(1, 0, 0);

export interface BeastModel {
  geo: THREE.BufferGeometry;
  spec: BeastSpec;
  legs: Leg[];
  spine: THREE.Vector3[];
  mat: THREE.MeshStandardMaterial;
  root: number;
  jaw: number;
}

/** Make the skin of an animal once; `beast` then puts as many of them on the stage as are needed. */
export function model(spec: BeastSpec, fine = 1): BeastModel {
  const rows = spec.body.map(([z, y, w, h, x]) => [x ?? 0, y, z, w, h]);
  const yAt = (z: number): number => {
    let i = 0;
    while (i < spec.body.length - 2 && spec.body[i + 1][0] < z) i++;
    const [a, b] = [spec.body[i], spec.body[i + 1]];
    return a[1] + (b[1] - a[1]) * clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  };
  const spine = spec.joints.map((z) => V(0, yAt(z), z));
  // the bone that carries the whole animal is the one nearest the hips
  const root = Math.max(0, spec.legs.find((l) => l.bend === 1)?.on ?? 0);
  const n = spine.length;
  const jaw = n;
  const joints = spec.joints;
  const onSpine = (z: number): Weight => {
    // bone i runs from joint i to joint i+1; near a joint the two share the skin
    let i = 0;
    while (i < n - 1 && z >= joints[i + 1]) i++;
    const from = joints[i];
    const to = joints[i + 1] ?? from + 2;
    const half = (to - from) * 0.5;
    const u = (z - from) / (to - from);
    if (u < 0.5 && i > 0) {
      const k = 0.5 + 0.5 * smooth(0, 1, ((z - from) / Math.min(half, (from - joints[i - 1]) * 0.5)));
      return [[i, k], [i - 1, 1 - k]];
    }
    if (u >= 0.5 && i < n - 1) {
      const k = 0.5 + 0.5 * smooth(0, 1, ((to - z) / Math.min(half, ((joints[i + 2] ?? to + half * 2) - to) * 0.5)));
      return [[i, k], [i + 1, 1 - k]];
    }
    return [[i, 1]];
  };
  const parts: THREE.BufferGeometry[] = [skin(dyed(tube(rows, Math.round(66 * fine), Math.round(26 * fine), { square: 2.15 }), spec.paint), (p) => onSpine(p.z))];
  const legs: Leg[] = [];
  let next = n + 1;
  for (const l of spec.legs)
    for (const side of [1, -1] as const) {
      const rest = l.at.map(([x, y, z]) => V(x * side, y, z));
      const first = next;
      const bones = rest.length - 1;
      next += bones + 1;
      const long = rest.slice(1).map((p, i) => p.distanceTo(rest[i]));
      const total = long.reduce((a, b) => a + b, 0);
      const line = rest.map((p, i) => [p.x, p.y, p.z, l.r[i], l.r[i] * (i === 0 ? 1.25 : 1.08)]);
      // the top of the leg is sunk into the body, so that it grows out of it
      line.unshift([rest[0].x * 0.72, rest[0].y + l.r[0] * 0.7, rest[0].z, l.r[0] * 0.6, l.r[0] * 0.8]);
      const steps = Math.round(26 * fine);
      const round = Math.round(12 * fine);
      const g = dyed(tube(line, steps, round), spec.paint);
      const cum = [0];
      long.forEach((d) => cum.push(cum[cum.length - 1] + d));
      skin(g, (p, i) => {
        // how far down the leg this ring is
        const u = i < (steps + 1) * (round + 1) ? Math.floor(i / (round + 1)) / steps : i - (steps + 1) * (round + 1) ? 1 : 0;
        const s = u * (line.length - 1) - 1;
        const k = clamp(Math.floor(s), 0, bones - 1);
        const f = clamp(s - k, 0, 1);
        const w: Weight = [[first + k, 1]];
        const at = cum[k] + f * long[k];
        const blend = Math.min(total * 0.07, long[k] * 0.45);
        const share = (bone: number, part: number): void => {
          w.push([bone, part]);
          w[0][1] = 1 - part;
        };
        if (at - cum[k] < blend && k > 0) share(first + k - 1, 0.5 * (1 - (at - cum[k]) / blend));
        else if (cum[k + 1] - at < blend && k < bones - 1) share(first + k + 1, 0.5 * (1 - (cum[k + 1] - at) / blend));
        else if (s < 0) w.push([l.on, clamp(-s * 1.4, 0, 1) * 3]);
        void p;
        return w;
      });
      parts.push(g);
      // toes
      const foot = rest[rest.length - 1];
      const t = l.toes;
      for (let i = 0; i < t.n; i++) {
        const a = t.n === 1 ? 0 : ((i / (t.n - 1)) * 2 - 1) * t.spread;
        const reach = t.long * (1 - 0.16 * Math.abs(a) / Math.max(0.01, t.spread));
        const [dx, dz] = [Math.sin(a) * reach, Math.cos(a) * reach];
        const toe = tube([[foot.x, foot.y, foot.z - t.long * 0.12, t.r * 0.9, t.r * 1.0], [foot.x + dx * 0.45, t.r * 0.95, foot.z + dz * 0.45, t.r, t.r * 0.95], [foot.x + dx, t.r * 0.72, foot.z + dz, t.r * 0.72, t.r * 0.7]], 7, 8);
        parts.push(skin(dyed(toe, spec.paint), () => [[first + bones, 1]]));
        const cl = t.claw ?? 0.6;
        const claw = tube([[foot.x + dx * 0.94, t.r * 0.75, foot.z + dz * 0.94, t.r * 0.6, t.r * 0.6], [foot.x + dx * (1 + cl * 0.22), t.r * 0.6, foot.z + dz * (1 + cl * 0.22), t.r * 0.42, t.r * 0.44], [foot.x + dx * (1 + cl * 0.42), t.r * 0.12, foot.z + dz * (1 + cl * 0.42), 0.01, 0.01]], 5, 7);
        parts.push(skin(dyed(claw, 0x2a241d), () => [[first + bones, 1]]));
      }
      legs.push({ spec: l, side, first, rest, long, phase: (l.phase + (side === 1 ? 0 : 0.5)) % 1 });
    }
  for (const e of spec.extras) {
    const g = e.geo;
    if (!g.attributes.color) dyed(g, spec.paint);
    const bone = e.bone === 'jaw' ? jaw : e.bone < 0 ? n + e.bone : e.bone;
    parts.push(skin(g, () => [[bone, 1]]));
  }
  for (const g of parts) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
  const geo = mergeGeometries(parts.map((g) => (g.index ? g : withIndex(g))))!;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: spec.rough ?? 0.82, metalness: 0 });
  grain(mat, spec.grain, spec.wrinkle ?? 0.5);
  return { geo, spec, legs, spine, mat, root, jaw };
}
function withIndex(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

/** scales and folds: small unevenness of colour and shape, fixed to the skin */
function grain(mat: THREE.MeshStandardMaterial, k: number, deep: number): void {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRest;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float a = n3(vRest * ${(k * 1.0).toFixed(2)}), b = n3(vRest * ${(k * 3.1).toFixed(2)} + 7.0), c = n3(vRest * ${(k * 0.21).toFixed(2)} + 3.0); diffuseColor.rgb *= 0.74 + 0.2 * a + 0.16 * b + 0.2 * c; }`)
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        { vec3 q = vRest * ${(k * 1.6).toFixed(2)}; float o = n3(q); vec3 d = vec3(n3(q + vec3(0.35, 0.0, 0.0)) - o, n3(q + vec3(0.0, 0.35, 0.0)) - o, n3(q + vec3(0.0, 0.0, 0.35)) - o);
          normal = normalize(normal - ${deep.toFixed(2)} * (viewMatrix * vec4(d, 0.0)).xyz); }`,
      );
  };
  mat.customProgramCacheKey = () => `beast${k}:${deep}`;
}

export function beast(m: BeastModel): Beast {
  const { spec, legs, spine, root, jaw } = m;
  const n = spine.length;
  const count = legs.reduce((a, l) => Math.max(a, l.first + l.rest.length), jaw + 1);
  const bones = Array.from({ length: count }, () => new THREE.Bone());
  const mesh = new THREE.SkinnedMesh(m.geo, m.mat);
  mesh.name = 'beast';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const rest: THREE.Vector3[] = Array.from({ length: count }, () => V(0, 0, 0));
  spine.forEach((p, i) => rest[i].copy(p));
  if (spec.jaw) rest[jaw].set(0, spec.jaw[0], spec.jaw[1]);
  for (const l of legs) l.rest.forEach((p, i) => rest[l.first + i].copy(p));
  for (const b of bones) mesh.add(b);
  const skeleton = new THREE.Skeleton(bones, rest.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  mesh.bind(skeleton, new THREE.Matrix4());
  const height = Math.max(...spec.body.map(([, y, , h]) => y + h));

  const at = (i: number, from: THREE.Vector3, k: number, out: THREE.Vector3): THREE.Vector3 => out.copy(from).sub(rest[k]).applyQuaternion(bones[i].quaternion).add(bones[i].position);
  const p = V(0, 0, 0);
  const hip = V(0, 0, 0);
  const foot = V(0, 0, 0);
  const ankle = V(0, 0, 0);
  const a = V(0, 0, 0);
  /** turn a bone about the animal's side axis, from the direction it rests in to the one it should have, keeping its sideways lean */
  const swing = (i: number, r0: THREE.Vector3, r1: THREE.Vector3, p0: THREE.Vector3, p1: THREE.Vector3): void => {
    const restA = Math.atan2(r1.z - r0.z, r1.y - r0.y);
    const nowA = Math.atan2(p1.z - p0.z, p1.y - p0.y);
    bones[i].position.copy(p0);
    bones[i].quaternion.setFromAxisAngle(X, nowA - restA);
  };

  return {
    mesh,
    head: n - 1,
    height,
    place(bone, r, out) {
      out.set(r.x, r.y, r.z).sub(rest[bone]).applyQuaternion(bones[bone].quaternion).add(bones[bone].position);
      return mesh.localToWorld(out);
    },
    pose(o) {
      const walk = o.walk ?? 0;
      const step = o.gone / spec.stride;
      const beat = step * TAU * 2;
      const breath = Math.sin(o.t * 1.3 + o.x) * 0.006 * height;
      const crouch = o.crouch ?? 0;
      mesh.position.set(o.x + (o.shake ?? 0) * Math.sin(o.t * 31 + o.z), (o.y ?? 0) + (o.shake ?? 0) * 0.4 * Math.sin(o.t * 37), o.z);
      mesh.rotation.set(0, o.yaw, 0);
      // ---- the spine, from the hips forward to the head and back to the tail
      const base = bones[root];
      base.position.copy(rest[root]);
      base.position.y += breath + walk * Math.cos(beat) * 0.012 * height - crouch * 0.18 * height;
      const pitch = (o.pitch ?? 0) + walk * Math.sin(beat + 0.6) * 0.012;
      const sway = walk * Math.sin(step * TAU) * 0.03;
      base.quaternion.setFromEuler(_e.set(-pitch, sway, walk * Math.sin(step * TAU + 1) * 0.02, 'YXZ'));
      const front = n - 1 - root;
      for (let i = root + 1; i < n; i++) {
        at(i - 1, rest[i], i - 1, p);
        const f = (i - root) / front;
        // the neck takes the turn, more of it the nearer the head
        const share = smooth(0.35, 1, f);
        const total = 1.6;
        const up = ((o.neck ?? 0) * share) / total;
        const nod = i === n - 1 ? (o.nod ?? 0) + pitch * 0.7 : 0;
        const head = i === n - 1 ? walk * Math.sin(beat + 2.2) * 0.035 : 0;
        _q.setFromEuler(_e.set(-up + nod + head - Math.sin(o.t * 0.7 + i) * 0.006, ((o.turn ?? 0) * share) / total - sway * 0.7 * (i === root + 1 ? 1 : 0), 0, 'YXZ'));
        bones[i].position.copy(p);
        bones[i].quaternion.copy(bones[i - 1].quaternion).multiply(_q);
      }
      for (let i = root - 1; i >= 0; i--) {
        // bone i ends where bone i+1 begins
        const k = (root - i) / Math.max(1, root);
        const wag = (o.tail ?? 1) * (Math.sin(o.t * 0.8 - (root - i) * 0.75 + o.z) * 0.045 + walk * Math.sin(step * TAU - (root - i) * 0.7) * 0.055) * (0.5 + k);
        const drop = Math.sin(o.t * 0.55 - (root - i) * 0.5) * 0.012 * k;
        _q.setFromEuler(_e.set(drop + pitch * 0.25 * (i === root - 1 ? 1 : 0), wag, 0, 'YXZ'));
        bones[i].quaternion.copy(bones[i + 1].quaternion).multiply(_q);
        bones[i].position.copy(rest[i]).sub(rest[i + 1]).applyQuaternion(bones[i].quaternion).add(bones[i + 1].position);
      }
      if (spec.jaw) {
        at(n - 1, rest[jaw], n - 1, bones[jaw].position);
        bones[jaw].quaternion.copy(bones[n - 1].quaternion).multiply(_q.setFromAxisAngle(X, o.jaw ?? 0));
      }
      // ---- the legs, from the feet up
      for (const l of legs) {
        const s = l.spec;
        const m0 = l.first;
        const last = l.rest.length - 1;
        at(s.on, l.rest[0], s.on, hip);
        const u = (((step + l.phase) % 1) + 1) % 1;
        const half = spec.stride * spec.duty * 0.5;
        let dz: number;
        let up = 0;
        let roll: number;
        if (u < spec.duty) {
          // on the ground: the foot stays where it is while the body goes over it
          const k = u / spec.duty;
          dz = half - k * 2 * half;
          roll = smooth(0.7, 1, k) * 0.5;
        } else {
          const k = (u - spec.duty) / (1 - spec.duty);
          dz = -half + smooth(0, 1, k) * 2 * half;
          up = Math.sin(k * Math.PI) * spec.lift;
          roll = 0.5 * (1 - smooth(0, 0.35, k)) + Math.sin(k * Math.PI) * 0.55 - smooth(0.75, 1, k) * 0.12;
        }
        dz *= walk;
        up *= walk;
        roll *= walk;
        foot.copy(l.rest[last]);
        foot.z += dz;
        foot.y += up + Math.max(0, Math.sin(roll)) * s.toes.long * 0.55;
        bones[m0 + last].position.copy(foot);
        bones[m0 + last].quaternion.setFromAxisAngle(X, Math.max(-0.2, roll));
        // the part above the toes turns with the roll; with three parts, the two above it are worked out from hip and ankle
        if (last === 3) {
          const meta = a.copy(l.rest[2]).sub(l.rest[3]);
          const lean = clamp((dz / spec.stride) * -0.9 + roll * 0.75, -0.6, 1.1);
          meta.applyQuaternion(_q.setFromAxisAngle(X, lean));
          ankle.copy(foot).add(meta);
          swing(m0 + 2, l.rest[2], l.rest[3], ankle, foot);
          bones[m0 + 2].position.copy(ankle);
        } else ankle.copy(foot);
        // two bars from hip to ankle: the law of cosines
        const [A, B] = l.long;
        let d = hip.distanceTo(ankle);
        const reach = (A + B) * 0.996;
        if (d > reach) d = reach;
        const c = clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1);
        const dir = Math.atan2(ankle.z - hip.z, ankle.y - hip.y);
        const bendA = Math.acos(c) * s.bend;
        // angles are measured from straight up towards +z; the thigh hangs, so a forward knee is a smaller angle
        const th = dir - bendA;
        const knee = p.set(hip.x + (l.rest[1].x - l.rest[0].x), hip.y + Math.cos(th) * A, hip.z + Math.sin(th) * A);
        swing(m0, l.rest[0], l.rest[1], hip, knee);
        a.copy(ankle);
        swing(m0 + 1, l.rest[1], l.rest[2], knee, a);
        void B;
      }
    },
  };
}
