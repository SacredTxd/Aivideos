// The ground round the giant: a paved plaza before the face, a path right round the body, lawns, a hedge on the outer sides and flower
// beds, lamp-posts, and the pieces on the body's outside that show what lies under the skin at the stations there.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import { Batch } from '../campus/base/kit';
import { flowerTree, hedge } from '../campus/base/plants';
import { bloom, shrub, sprig, type Green } from '../gate/green';
import { lampPost, type Batches, type HallCtx } from '../hall';
import { ANCHORS, AREA, CHALLENGE, CLINIC, east, MIDDLE, north, NUCLEUS } from './layout';
import { limb as branch, type Mesher } from './mesher';
import { LAYOUT } from '../campus/layout';
import { headAt, HEAD, smoothed, trunkAt, underSkin, type Knot } from './rooms';

/** half the width of the path */
export const PATH_HALF = 1.35;
/** the path round the body, as (b, v), and its spurs */
export const PATH: [number, number][] = smoothed(
  ([[0, 41.3], [-8, 41.0], [-13.2, 41.1], [-15.3, 43.2], [-15.35, 50], [-15.3, 60], [-15.2, 78], [-15.2, 94], [-14.4, 100.6], [-11.4, 103.3], [-6, 103.65], [0, 103.65], [6, 103.65], [9.4, 102.9], [10.5, 101.0], [11.5, 99.5], [12.5, 98.2], [13.6, 96.8], [15.2, 95.1], [15.4, 91], [16.2, 87.4], [18.1, 84], [18.2, 72], [18.2, 56], [18.0, 45], [16.2, 41.4], [12, 40.9], [6, 41.2], [0, 41.3]] as [number, number][]).map(([b, v]) => [b, v, 1] as Knot),
  1.1,
).map(([b, v]) => [b, v]);
const SPURS: { from: [number, number]; to: [number, number]; half: number }[] = [
  { from: [12.4, 72.3], to: [18.2, 72.3], half: 1.6 },
  { from: [0, 99.8], to: [0, 103.6], half: 1.35 },
];
const PLAZA = { b0: -10.4, b1: 10.6, v0: 39.2, v1: 45.6 } as const;

/** metres from the middle line of the path (or 0 on the plaza and the spurs) */
export function toPath(b: number, v: number): number {
  if (b > PLAZA.b0 && b < PLAZA.b1 && v < PLAZA.v1) return 0;
  let best = Infinity;
  const near = (p: [number, number], q: [number, number]): number => {
    const [eb, ev] = [q[0] - p[0], q[1] - p[1]];
    const t = Math.min(1, Math.max(0, ((b - p[0]) * eb + (v - p[1]) * ev) / (eb * eb + ev * ev || 1)));
    return Math.hypot(b - p[0] - eb * t, v - p[1] - ev * t);
  };
  for (let i = 0; i < PATH.length - 1; i++) best = Math.min(best, near(PATH[i], PATH[i + 1]));
  for (const s of SPURS) best = Math.min(best, near(s.from, s.to) - (s.half - PATH_HALF));
  return Math.max(0, best);
}

/** Is there room for a plant here: off the path, the body, its limbs, the stations and the nucleus? */
export function free(b: number, v: number, r: number): boolean {
  if (toPath(b, v) < PATH_HALF + r || underSkin(b, 0.5, v, r + 0.15)) return false;
  const [x, z] = [east(b), north(v)];
  if (x < AREA.minX + 0.4 || x > AREA.maxX - 0.4 || z < AREA.minZ + 0.3 || z > AREA.maxZ - 0.3) return false;
  if (b > CLINIC.b0 - 0.25 - r && b < CLINIC.b1 + 0.25 + r && v > CLINIC.v0 - r && v < CLINIC.v1 + 0.25 + r) return false;
  // the arms and the knees
  if (Math.abs(b) > 10.2 - r && Math.abs(b) < 14.6 + r && v > 41.8 - r && v < 59) return false;
  if (Math.abs(Math.abs(b) - 5.6) < 2.6 + r && v > 97 && v < 103 + r) return false;
  if (Math.hypot(x - NUCLEUS.x, z - NUCLEUS.z) < NUCLEUS.envelope + 0.5 + r) return false;
  if (Math.hypot(x - CHALLENGE.x, z - CHALLENGE.z) < 1.2 + r) return false;
  for (const a of Object.values(ANCHORS)) {
    const [dx, dz] = [x - a.x, z - a.z];
    const side = dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw);
    const front = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw);
    if (Math.abs(side) < 1.8 + r && front > -1.4 - r && front < 4 + r) return false;
  }
  return true;
}

export function buildGarden(h: HallCtx, out: Batches, green: Green, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): THREE.Mesh[] {
  const A = AREA;
  const k = green.kit;
  const flat = (w: number, d: number, x: number, z: number, y: number) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z);

  /* ---- lawn, plaza and path ---- */
  const lawn = new Batch('body-lawn', h.mats.terrain, { cast: false, uvScale: 5 });
  lawn.add(new THREE.PlaneGeometry(A.maxX - A.minX, A.maxZ - A.minZ, 19, 33).rotateX(-Math.PI / 2).translate((A.minX + A.maxX) / 2, 0.004, (A.minZ + A.maxZ) / 2), 0xffffff, 'box', (p, c) => {
    const t = 0.92 + 0.1 * k.noise(p.x * 0.12, p.z * 0.12);
    c.setRGB(t * 0.95, t, t * 0.86);
  });
  const PAVE = 0xf0d9d2;
  out.pavers.add(flat(PLAZA.b1 - PLAZA.b0, PLAZA.v1 - PLAZA.v0, east((PLAZA.b0 + PLAZA.b1) / 2), north((PLAZA.v0 + PLAZA.v1) / 2), 0.02), PAVE);
  const strip = (line: [number, number][], half: number, y: number) => {
    const pos: number[] = [];
    const side = line.map((p, i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const [eb, ev] = [b[0] - a[0], b[1] - a[1]];
      const len = Math.hypot(eb, ev) || 1;
      return [[p[0] - (ev / len) * half, p[1] + (eb / len) * half], [p[0] + (ev / len) * half, p[1] - (eb / len) * half]];
    });
    for (let i = 0; i < line.length - 1; i++) {
      const [l0, r0] = side[i];
      const [l1, r1] = side[i + 1];
      for (const q of [l0, r0, r1, l0, r1, l1]) pos.push(east(q[0]), y, north(q[1]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    out.pavers.add(g, PAVE);
  };
  strip(PATH, PATH_HALF, 0.026);
  for (const s of SPURS) strip([s.from, s.to], s.half, 0.032);
  // paving in front of the stations that stand outside
  for (const id of ['body-exercise', 'body-dialysis', 'body-reflex', 'body-dna', 'body-punnett']) {
    const a = ANCHORS[id];
    const g = new THREE.PlaneGeometry(3.6, 4.6).rotateX(-Math.PI / 2).translate(0, 0.036, 1.05).rotateY(a.yaw).translate(a.x, 0, a.z);
    out.pavers.add(g, 0xe3cfc9);
  }
  // and from the path into the nucleus
  strip([[15.2, 94.6], [15.4, 97.6]], 1.5, 0.03);

  /* ---- hedges along the water in the west and on the museum's edge in the north; open to the concourse and to the works next door ---- */
  // (with an opening where the footbridge from the mangrove boardwalk comes ashore)
  const bridge = LAYOUT.shortcuts.bridge;
  hedge(k, A.minX + 0.35, A.minZ + 0.2, A.minX + 0.35, bridge.minZ - 0.1, 1.7, 0.7, true, true);
  hedge(k, A.minX + 0.35, bridge.maxZ + 0.1, A.minX + 0.35, A.maxZ - 0.2, 1.7, 0.7, true, true);
  out.pavers.add(flat(bridge.maxX + 56.8, bridge.maxZ - bridge.minZ, (bridge.maxX - 56.8) / 2, (bridge.minZ + bridge.maxZ) / 2, 0.022), PAVE);
  hedge(k, A.minX + 0.4, A.minZ + 0.05, A.maxX - 0.4, A.minZ + 0.05, 1.7, 0.3, true, true);

  /* ---- shrubs and flowers in the lawns, thickest in the corners by the head ---- */
  const R = k.rnd;
  const palette = [0xf2a7c0, 0xffffff, 0xf7d36b, 0xe5668d];
  let planted = 0;
  for (let i = 0; i < 900 && planted < 46; i++) {
    const [b, v] = [-16.6 + R() * 37, 42 + R() * 62];
    const r = 0.45 + R() * 0.35;
    if (!free(b, v, r + 0.1)) continue;
    // not before the face
    if (Math.abs(b) < 7 && v < 47) continue;
    shrub(k, east(b), 0, north(v), r);
    planted++;
    for (let j = 0; j < 7; j++) {
      const a = R() * Math.PI * 2;
      const d = r + 0.15 + R() * 0.5;
      const [fb, fv] = [b + d * Math.cos(a), v + d * Math.sin(a)];
      if (free(fb, fv, 0.05)) bloom(k, east(fb), 0.1 + R() * 0.08, north(fv), 0.22, palette[(i + j) % 4]);
    }
  }
  // a bed of flowers along the foot of the body
  const bed = (b: number, v: number) => {
    if (!free(b, v, -0.1) && toPath(b, v) < PATH_HALF + 0.02) return;
    const [x, z] = [east(b), north(v)];
    sprig(k, x, 0.12, z, 0.42);
    for (let j = 0; j < 2; j++) bloom(k, x + (R() - 0.5) * 0.3, 0.24 + R() * 0.1, z + (R() - 0.5) * 0.4, 0.17, palette[Math.floor(R() * 4)]);
  };
  for (const s of [-1, 1])
    for (let v = 60; v < 96.5; v += 0.42) {
      const b = s * (trunkAt(v, 0.2) + 0.32);
      if (s > 0 && Math.abs(v - 72.3) < 2.4) continue;
      if (s > 0 && Math.abs(v - 84.2) < 2) continue;
      bed(b, v);
    }
  for (let a = 0.25; a < Math.PI - 0.25; a += 0.07)
    for (const s of [-1, 1]) {
      const wide = headAt(0.2);
      const [b, v] = [s * (HEAD.rb * wide + 0.35) * Math.sin(a), HEAD.v - (HEAD.rv * wide + 0.35) * Math.cos(a)];
      if (v > 55.2 || Math.abs(b) < 3.9 || (s > 0 && v < 47.2)) continue;
      bed(b, v);
    }
  for (const [b, v, size] of [[-9.0, 53.6, 0.95], [9.3, 54.2, 0.85]] as const) flowerTree(k, east(b), north(v), 0, size, 0xf2a7c0);

  /* ---- lamp-posts beside the path ---- */
  const [toEast, toWest, toNorth, toSouth] = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];
  for (const [b, v, yaw] of [[-16.1, 52, toEast], [-16.1, 68, toEast], [-16.1, 84, toEast], [-13.4, 104.2, toSouth], [3.0, 104.4, toSouth], [12.0, 102.6, toSouth], [19.9, 86.8, toWest], [19.9, 68.6, toWest], [19.9, 57.5, toWest], [19.9, 44.5, toWest], [-9.6, 40.2, toNorth], [9.8, 39.9, toNorth]] as const) lampPost(out, colliders, posts, east(b), north(v), yaw);

  const mesh = lawn.build();
  return mesh ? [mesh] : [];
}

/** What lies under the skin where a station stands outside: a kidney in a round window, and the big muscle of the upper arm. */
export function buildWindows(model: Mesher, colliders: THREE.BufferGeometry[]): void {
  const at = (b: number, y: number, v: number): [number, number, number] => [MIDDLE + b, y, -v];
  const line = (list: [number, number, number, number][]): [number, number, number, number][] => list.map(([b, y, v, r]) => [...at(b, y, v), r]);
  // the kidney, on the left side of the waist
  const kv = 80.9;
  const kb = trunkAt(kv, 1.7);
  model.add(new THREE.CircleGeometry(1.0, 36).rotateY(Math.PI / 2).translate(...at(kb + 0.06, 1.72, kv)), 0x7c2f33);
  model.add(new THREE.TorusGeometry(1.02, 0.12, 7, 32).rotateY(Math.PI / 2).translate(...at(kb + 0.06, 1.72, kv)), 0xf3d3dc);
  model.add(branch(line([[kb + 0.16, 2.12, kv + 0.02, 0.24], [kb + 0.18, 2.1, kv - 0.28, 0.3], [kb + 0.18, 1.78, kv - 0.42, 0.33], [kb + 0.18, 1.46, kv - 0.28, 0.3], [kb + 0.16, 1.44, kv + 0.02, 0.24]]), 14, 10), 0x9c3b30);
  model.add(branch(line([[kb + 0.14, 1.92, kv - 0.1, 0.07], [kb + 0.14, 1.98, kv + 0.45, 0.075], [kb + 0.1, 2.0, kv + 0.95, 0.075]]), 8, 7), 0xc8322f);
  model.add(branch(line([[kb + 0.14, 1.76, kv - 0.1, 0.07], [kb + 0.14, 1.76, kv + 0.45, 0.085], [kb + 0.1, 1.76, kv + 0.98, 0.085]]), 8, 7), 0x3f67b8);
  model.add(branch(line([[kb + 0.14, 1.6, kv - 0.1, 0.09], [kb + 0.14, 1.45, kv + 0.25, 0.07], [kb + 0.12, 1.05, kv + 0.36, 0.055], [kb + 0.1, 0.85, kv + 0.38, 0.05]]), 10, 7), 0xe8c56a);
  // (it bulges out at the height of the student's chest)
  colliders.push(boxCollider(MIDDLE + kb + 0.2, 1.3, -kv, 0.6, 2.6, 1.5));
  // the muscle at the back of the left upper arm, with its tendons
  model.add(branch(line([[13.1, 3.0, 56.4, 0.09], [13.5, 2.95, 55.4, 0.3], [13.75, 2.6, 54.0, 0.44], [13.8, 2.15, 52.7, 0.36], [13.75, 1.95, 51.6, 0.13], [13.72, 1.8, 50.9, 0.08]]), 18, 10), 0xb8413a, (_x, _y, z, c) => {
    const t = Math.abs(z + 53.7) > 2.2 ? 1 : 0;
    return t ? [0.86, 0.82, 0.76] : [c[0], c[1], c[2]];
  });
}
