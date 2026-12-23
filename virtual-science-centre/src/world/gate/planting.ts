// What grows in the plaza and what stands on it: hedges round it, palms and flowering trees, beds, benches, flags
// and lamp-posts.
import * as THREE from 'three';
import { TAU } from '../../core/math';
import type { Ctx } from '../../core/types';
import type { Kit } from '../campus/base/kit';
import { bench, bin } from '../campus/base/furniture';
import { flowerTree, hedge, palm } from '../campus/base/plants';
import { HALL_COLOURS } from '../campus/base/signs';
import { lampPost, type Batches } from '../hall';
import { bloom, mast, shrub, sprig, tufts } from './green';
import { paved } from './ground';
import { AREA, SUNDIAL } from './layout';

const PINK = 0xf3a9c6;
const YELLOW = 0xf6d36a;
const WHITE = 0xfbe9ef;
const CORAL = 0xff8a6a;

/** A bed of flowers in the lawn: a strip of soil with a low steel edge, thick with leaves and blooms. */
function bed(k: Kit, x0: number, x1: number, z0: number, z1: number, colours: number[]): void {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.025, (z0 + z1) / 2);
  k.stone.add(g, 0x43352a);
  for (const z of [z0, z1]) k.steel.box(x1 - x0, 0.09, 0.03, (x0 + x1) / 2, 0.045, z, 0x3a3f46);
  for (const x of [x0, x1]) k.steel.box(0.03, 0.09, z1 - z0, x, 0.045, (z0 + z1) / 2, 0x3a3f46);
  const n = Math.round((x1 - x0) * (z1 - z0) * 11);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.15 + k.rnd() * (x1 - x0 - 0.3);
    const z = z0 + 0.15 + k.rnd() * (z1 - z0 - 0.3);
    if (i % 5 < 2) sprig(k, x, 0.16 + k.rnd() * 0.1, z, 0.42);
    else bloom(k, x, 0.3 + k.rnd() * 0.16, z, 0.16, colours[Math.min(colours.length - 1, Math.floor(k.noise(x * 0.5, z * 0.5, 2) * colours.length * 1.6 - 0.2)) | 0] ?? colours[0]);
  }
}

export function buildPlanting(k: Kit, b: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const A = AREA;
  /* ---- hedges along the edges, open at the three ways through ---- */
  hedge(k, A.minX + 0.35, 45.4, A.minX + 0.35, 50.4, 1.3, 0.9, true);
  hedge(k, 39.4, A.maxZ - 0.75, 65.3, A.maxZ - 0.75, 1.5, 1.1, false, true);
  hedge(k, 72.9, A.maxZ - 0.6, A.maxX, A.maxZ - 0.6, 1.4, 1.0);
  hedge(k, A.maxX - 0.2, 31.2, A.maxX - 0.2, 43.4, 1.4, 0.9);
  hedge(k, A.maxX - 0.5, 51.0, A.maxX - 0.5, A.maxZ - 0.6, 1.4, 1.0);
  // short returns that lead the eye through each opening
  for (const z of [43.3, 51.0]) hedge(k, 76.4, z, A.maxX + 0.2, z, 1.4, 0.9, true);
  for (const x of [65.35, 72.65]) hedge(k, x, 62.9, x, A.maxZ + 0.2, 1.4, 0.8, true);

  /* ---- trees ---- */
  // tall ones close together where the wall of sizes ends and the hangar's corner would show
  for (const [x, z, s] of [[52.4, 30.0, 0.98], [54.1, 29.9, 1.06], [55.8, 30.0, 0.96]] as const) mast(k, x, z, s);
  for (const [x, z, h, lean] of [[60.4, 41.6, 8.2, 2.2], [67.2, 42.2, 9, 1.0], [73.0, 41.8, 8.4, 1.9], [43.2, 48.6, 8.6, 0.6], [44.5, 62.7, 8.4, 4.4], [51.5, 62.7, 9.2, 4.9], [64.2, 62.4, 8.8, 5.6], [74.6, 52.4, 8.6, 1.2], [76.0, 61.4, 9.0, 3.6]] as const) palm(k, x, z, h, true, lean, 0.95);
  for (const [x, z, s, colour] of [[61.4, 38.6, 1.0, PINK], [73.0, 38.9, 1.0, YELLOW], [47.9, 62.6, 1, WHITE], [58.6, 62.8, 1.05, PINK], [75.6, 57, 1.1, WHITE]] as const) flowerTree(k, x, z, 0, s, colour);
  for (const [x, z, r] of [[59.7, 34.6, 0.55], [60.8, 34.4, 0.45], [73.6, 34.5, 0.6], [40.7, 45.7, 0.6], [73.4, 62.6, 0.6], [74.6, 63, 0.5], [73.4, 51.4, 0.5]] as const) shrub(k, x, 0, z, r);

  /* ---- beds ---- */
  bed(k, 59.6, 66.0, 42.3, 43.4, [PINK, WHITE, CORAL]);
  bed(k, 68.4, 73.6, 42.3, 43.4, [YELLOW, WHITE, CORAL]);
  bed(k, 73.0, 74.4, 53.6, 60.8, [PINK, YELLOW, WHITE]);
  tufts(k, { minX: 56, maxX: 77.4, minZ: 33.8, maxZ: 43.6 }, (x, z) => !paved(x, z, 0.12) && z > 33.7);
  tufts(k, { minX: 72.8, maxX: 77.3, minZ: 51, maxZ: 63.2 }, (x, z) => !paved(x, z, 0.12) && !(x > 73 && x < 74.4 && z > 53.6 && z < 60.8));
  tufts(k, { minX: 39.3, maxX: 45, minZ: 44, maxZ: 50.6 }, (x, z) => !paved(x, z, 0.12));

  /* ---- somewhere to sit: round the sundial, and before the wall of sizes ---- */
  const seat = (deg: number) => {
    const a = (deg / 360) * TAU;
    const r = SUNDIAL.round - 1.25;
    // the bench looks back at the sundial
    bench(k, SUNDIAL.x + Math.sin(a) * r, SUNDIAL.z + Math.cos(a) * r, a + Math.PI);
  };
  for (const deg of [-62, -92, 118]) seat(deg);
  for (const x of [62.4, 71.2]) bench(k, x, 34.6, Math.PI);
  bench(k, 65.0, 51.6, -Math.PI / 2);
  bin(k, 48.9, 51.2);
  bin(k, 66.6, 43.0);

  /* ---- lamp-posts ---- */
  const post = (x: number, z: number, yaw: number) => lampPost(b, colliders, posts, x, z, yaw);
  post(40.6, 50.9, 0.9);
  post(62.9, 50.9, -Math.PI / 2);
  post(59.0, 43.2, 0);
  post(74.2, 43.3, 0);
  post(43.4, 38.9, Math.PI / 2);
  post(65.2, 60.9, Math.PI / 2);
  post(72.8, 62.2, -Math.PI / 2);
  post(52.9, 34.2, -Math.PI / 2);
  post(50.4, 61.9, Math.PI);
  post(67.4, 34.5, Math.PI);
}

/** Eight flags, three behind the stop and five along the way to the hotel, in colours of the museum's parts. They move in the museum's one wind. */
export function buildFlags(b: Batches, colliders: THREE.BufferGeometry[], ctx: Ctx): { mesh: THREE.Mesh; dispose(): void } {
  const flags: [string, number, number][] = [['gate', 40.5, 45.7], ['ocean', 40.5, 47.7], ['rocket', 40.5, 49.7], ['plane', 60.9, 43.75], ['body', 63.5, 43.75], ['light', 66.1, 43.75], ['chem', 68.7, 43.75], ['aqua', 71.3, 43.75]];
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const along: number[] = [];
  const [W, H, N] = [1.9, 1.15, 8];
  const c = new THREE.Color();
  flags.forEach(([id, x, z], i) => {
    const top = 6.7;
    b.steel.cyl(0.035, 0.055, top, x, 0, z, 0xd9dde0, 10);
    b.steel.add(new THREE.SphereGeometry(0.07, 10, 8).translate(x, top + 0.05, z), 0xe2a91a);
    b.stone.cyl(0.22, 0.26, 0.1, x, 0, z, 0xb7b3aa, 16);
    // (the poles stand on the paving's edge: slim, and each with a small foot to walk round)
    colliders.push(new THREE.BoxGeometry(0.16, 3, 0.16).translate(x, 1.5, z));
    // the wind blows to the east and south (ctx.wind), so the cloth hangs that way from its pole
    const dir = new THREE.Vector2(ctx.wind.value.x, ctx.wind.value.z).normalize();
    for (let s = 0; s < N; s++) {
      const [a0, a1] = [s / N, (s + 1) / N];
      // a pale stripe down the middle of each flag
      for (const [v0, v1, pale] of [[0, 0.32, false], [0.32, 0.68, true], [0.68, 1, false]] as const) {
        const p = (a: number, v: number): number[] => [x + dir.x * a * W, top - 0.12 - v * H, z + dir.y * a * W];
        const quad = [p(a0, v0), p(a0, v1), p(a1, v1), p(a0, v0), p(a1, v1), p(a1, v0)];
        const u = [a0, a0, a1, a0, a1, a1];
        c.set(pale ? HALL_COLOURS[id].light : HALL_COLOURS[id].main);
        quad.forEach((q, j) => {
          pos.push(...q);
          nor.push(-dir.y, 0.25, dir.x);
          col.push(c.r, c.g, c.b);
          along.push(u[j], i * 1.7);
        });
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(along, 2));
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 1;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = ctx.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 along;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float wave = sin(along.x * 7.0 - uTime * 3.6 + along.y) * 0.16 + sin(along.x * 3.1 - uTime * 2.1 + along.y * 2.0) * 0.1;
        transformed += normalize(vec3(normal.x, 0.0, normal.z)) * wave * along.x;
        transformed.y -= along.x * along.x * 0.22;`,
      );
  };
  mat.customProgramCacheKey = () => 'gate-flags';
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'gate-flags';
  return {
    mesh,
    dispose() {
      g.dispose();
      mat.dispose();
    },
  };
}
