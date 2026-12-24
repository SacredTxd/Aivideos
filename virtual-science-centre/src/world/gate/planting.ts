// What grows in the plaza and what stands on it: palms and flowering trees, beds, benches, the avenue of flags
// and lamp-posts; and the same for the court behind the main building, round the wall of sizes.
import * as THREE from 'three';
import { cylinderCollider } from '../../core/geo';
import { TAU } from '../../core/math';
import type { Ctx } from '../../core/types';
import type { Kit } from '../campus/base/kit';
import { bench, bin } from '../campus/base/furniture';
import { drift, flowerTree, palm } from '../campus/base/plants';
import { HALL_COLOURS } from '../campus/base/signs';
import { LAYOUT } from '../campus/layout';
import { lampPost, type Batches } from '../hall';
import { bloom, mast, shrub, sprig, tufts } from './green';
import { paved } from './ground';
import { AREA, AVENUE, CAMP_GAP, HOTEL_GAP, MURAL, SUNDIAL } from './layout';
import { FROM, TO } from './mural.model';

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

/** the beds: at the foot of the main building's stone wings, beside the way to the camp, and by the kiosk */
const BEDS: [number, number, number, number, number[]][] = [
  [43.9, 49.8, 51.0, 52.1, [PINK, WHITE, CORAL]],
  [67.4, 73.3, 51.0, 52.1, [YELLOW, WHITE, CORAL]],
  [73.0, 74.4, 69.6, 76.8, [PINK, YELLOW, WHITE]],
  [71.6, 76.6, 57.4, 58.5, [WHITE, PINK, YELLOW]],
];

export function buildPlanting(k: Kit, b: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const A = AREA;
  /* ---- low flowers where the lawn runs on into the hotel's garden and the camp's meadow: nothing here stops a walk ---- */
  drift(k, 39.8, A.maxZ + 0.4, CAMP_GAP.from - 0.9, A.maxZ + 0.4);
  drift(k, CAMP_GAP.to + 0.9, A.maxZ + 0.4, A.maxX, A.maxZ + 0.4);
  drift(k, A.maxX + 0.5, A.minZ, A.maxX + 0.5, HOTEL_GAP.from - 0.8);
  drift(k, A.maxX + 0.5, HOTEL_GAP.to + 1.1, A.maxX + 0.5, A.maxZ);

  /* ---- trees ---- */
  for (const [x, z, h, lean] of [[45.3, 53.6, 8.2, 2.2], [71.9, 53.6, 9, 1.0], [76.4, 53.2, 8.4, 1.9], [43.6, 65.2, 8.6, 0.6], [44.5, 79.2, 8.4, 4.4], [51.5, 79.2, 9.2, 4.9], [64.2, 79.3, 8.8, 5.6], [74.6, 68.4, 8.6, 1.2], [76.0, 77.4, 9.0, 3.6]] as const) palm(k, x, z, h, true, lean, 0.95);
  for (const [x, z, s, colour] of [[74.9, 55.6, 1.0, YELLOW], [47.9, 79.2, 1, WHITE], [58.6, 79.3, 1.05, PINK], [75.6, 73, 1.1, WHITE]] as const) flowerTree(k, x, z, 0, s, colour);
  const bush = (x: number, z: number, r: number): void => {
    shrub(k, x, 0, z, r);
    // (big enough to walk into, so it stands in the way)
    colliders.push(cylinderCollider(x, z, r * 0.75, r * 1.2));
  };
  for (const [x, z, r] of [[70.2, 54.6, 0.55], [69.7, 53.3, 0.45], [40.7, 65.4, 0.5], [73.4, 78.6, 0.6], [74.6, 79, 0.5], [73.4, 67.4, 0.5]] as const) bush(x, z, r);

  /* ---- beds ---- */
  for (const [x0, x1, z0, z1, colours] of BEDS) bed(k, x0, x1, z0, z1, colours);
  tufts(k, { minX: A.minX + 0.2, maxX: A.maxX - 0.2, minZ: A.minZ + 0.2, maxZ: A.maxZ - 0.1 }, (x, z) => !paved(x, z, 0.12) && !BEDS.some(([x0, x1, z0, z1]) => x > x0 - 0.1 && x < x1 + 0.1 && z > z0 - 0.1 && z < z1 + 0.1));

  /* ---- somewhere to sit: round the sundial ---- */
  const seat = (deg: number) => {
    const a = (deg / 360) * TAU;
    const r = SUNDIAL.round - 0.85;
    // the bench looks back at the sundial
    bench(k, SUNDIAL.x + Math.sin(a) * r, SUNDIAL.z + Math.cos(a) * r, a + Math.PI);
  };
  for (const deg of [140, 180, 220]) seat(deg);
  bench(k, 65.0, 67.6, -Math.PI / 2);
  bin(k, 49.3, 67.2);
  bin(k, 63.3, 58.0);

  /* ---- lamp-posts ---- */
  const post = (x: number, z: number, yaw: number) => lampPost(b, colliders, posts, x, z, yaw);
  post(40.6, 66.9, 0.9);
  post(62.9, 66.9, -Math.PI / 2);
  post(52.0, 54.3, 0.7);
  post(65.2, 53.5, -0.7);
  post(43.2, 55.4, -Math.PI / 2);
  post(74.2, 59.3, 0);
  post(65.2, 76.9, Math.PI / 2);
  post(72.8, 78.2, -Math.PI / 2);
  post(50.4, 77.9, Math.PI);
}

/** The green of the court behind the main building: benches to look at the wall of sizes from, trees at its two ends, and lamps. */
export function buildCourt(k: Kit, b: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const M = MURAL;
  const end = M.minX + (TO - FROM);
  // tall ones close together at each end of the wall, where the hangar's plain wall would show
  for (const [x, z, s] of [[M.minX - 1.5, 29.9, 0.98], [M.minX - 3.2, 30.0, 1.06], [M.minX - 4.9, 29.9, 0.96], [end + 1.5, 30.0, 1.02], [end + 3.2, 29.9, 0.95], [end + 4.9, 30.0, 1.05], [end + 6.6, 29.9, 0.97]] as const) mast(k, x, z, s);
  for (const x of [50.6, 66.4]) bench(k, x, 34.5, Math.PI);
  bin(k, 64.6, 34.4);
  for (const [x, z, h, lean] of [[75.8, 34.6, 8.6, 1.4], [76.0, 45.6, 9.0, 0.7]] as const) palm(k, x, z, h, true, lean, 0.95);
  for (const [x, z, s, colour] of [[46.6, 36.4, 0.95, PINK], [71.4, 36.2, 1.0, WHITE]] as const) flowerTree(k, x, z, 0, s, colour);
  drift(k, LAYOUT.court.maxX + 0.5, 34, LAYOUT.court.maxX + 0.5, LAYOUT.court.maxZ);
  const post = (x: number, z: number, yaw: number) => lampPost(b, colliders, posts, x, z, yaw);
  post(52.9, 34.0, Math.PI);
  post(68.6, 34.0, Math.PI);
  post(43.1, 41.0, -Math.PI / 2);
}

/** Eight flags, four on each side of the avenue, in colours of the museum's parts. They move in the museum's one wind. */
export function buildFlags(b: Batches, colliders: THREE.BufferGeometry[], ctx: Ctx): { mesh: THREE.Mesh; dispose(): void } {
  const flags = [['gate', 'plane'], ['ocean', 'rocket'], ['body', 'light'], ['aqua', 'chem']].flatMap((pair, i) => pair.map((id, j): [string, number, number] => [id, j ? AVENUE.maxX + 0.25 : AVENUE.minX - 0.25, 55.2 + i * 2.8]));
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
    // (the poles stand on the avenue's edge: slim, and each with a small foot to walk round)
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
