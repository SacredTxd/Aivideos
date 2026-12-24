// The shape of the beach: where the water's edge runs and how high the sand is at any point. Plain numbers, no
// three.js: the campus's terrain, the sand itself, its collision shape and the sea's shallows all read it.
import { clamp, lerp, smooth } from '../../core/math';
import { LAYOUT } from '../campus/layout';

const A = LAYOUT.halls.find((h) => h.id === 'beach')!.area;
const SEA_Y = -0.9;
/** the ground this file shapes; beyond it the land goes on as everywhere else */
export const SHAPED = { minX: -92, maxX: -33, minZ: 96, maxZ: 153 } as const;

/** The mean water's edge at a place along the beach: a shallow bay that turns out to sea at the groyne and at the headland. */
export function shoreX(z: number): number {
  return -66.5 - 2.6 * smooth(114, 97, z) - 4.6 * smooth(126, 146, z) - 34 * smooth(146, 160, z) - 0.8 * Math.max(0, z - 160) + 0.35 * Math.sin(z * 0.42 + 0.8);
}

/** height of the sand by the distance inland of the water's edge, negative under the water */
const PROFILE: [number, number][] = [[-40, -3.4], [-30, -2.6], [-20, -1.9], [-14, -1.66], [-8, -1.37], [-4, -1.15], [0, SEA_Y], [2, -0.71], [4, -0.5], [6, -0.29], [7.6, -0.12], [9, -0.01], [10.5, 0.05], [13, 0.05]];
/** A smooth curve through the points of the profile (each piece a cubic whose slopes are those of its neighbours). */
export function profile(s: number): number {
  const P = PROFILE;
  if (s <= P[0][0]) return P[0][1];
  if (s >= P[P.length - 1][0]) return P[P.length - 1][1];
  let i = 0;
  while (P[i + 1][0] < s) i++;
  const slope = (j: number): number => (j <= 0 || j >= P.length - 1 ? 0 : (P[j + 1][1] - P[j - 1][1]) / (P[j + 1][0] - P[j - 1][0]));
  const [[x0, y0], [x1, y1]] = [P[i], P[i + 1]];
  const h = x1 - x0;
  const t = (s - x0) / h;
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope(i + 1);
}

/** flat places on the dry sand, for whatever stands there: x, z, radius of the level part, height */
const LEVEL: [number, number, number, number][] = [
  [-47.6, 108.6, 5.6, 0.02],
  [-51, 125, 6.6, 0.03],
  [-49, 139.5, 6.2, 0.02],
  [-40.4, 118.2, 2.4, 0.03],
];

/** the boardwalk and the beach walk come in on level ground */
const flatWay = (x: number, z: number): number => Math.max(smooth(3.4, 2, Math.hypot(Math.max(-39.6 - x, 0, x + 36), Math.max(0, z - 106))), smooth(4.6, 2.4, Math.hypot(Math.max(0, -44 - x), Math.max(0, Math.abs(z - 113) - 1.4))));

/** how far the sheet of sand that is drawn lies above the terrain it covers */
export const SHEET = 0.016;
/** the sheet of sand and the terrain overlap this far along the edges, in metres */
export const LAP = 0.16;

type Noise = (x: number, z: number, oct?: number) => number;

/** Height of the beach in metres. Only meant for places inside `SHAPED`, or a little outside it. */
export function sandAt(x: number, z: number, noise: Noise): number {
  const s = x - shoreX(z);
  let h = profile(s);
  const dry = smooth(8.5, 13, s);
  if (dry > 0) {
    // low swells of blown sand, and a dune along the back of the beach, south of the walk
    h += dry * (0.02 + 0.2 * Math.pow(noise(x * 0.13 + 7, z * 0.13 + 3, 2), 1.6));
    const dune = smooth(-43.5, -38.6, x) * smooth(-32.6, -37.4, x) * smooth(118.5, 124, z);
    h += dune * (0.62 + 0.5 * noise(x * 0.21, z * 0.17 + 40, 2));
    for (const [cx, cz, r, y] of LEVEL) h = lerp(h, y, smooth(r + 2.6, r, Math.hypot(x - cx, z - cz)));
    h = lerp(h, 0.02, flatWay(x, z) * dry);
  }
  return h;
}

/** 1 on the ground this file shapes, 0 away from it, with a soft edge towards the land. */
export const shaped = (x: number, z: number): number => (z < SHAPED.minZ ? 0 : smooth(SHAPED.maxX + 1, SHAPED.maxX - 2, x) * smooth(SHAPED.maxZ + 4, SHAPED.maxZ - 1, z));

/** where the sand gives way to grass: 1 on bare sand, 0 on grass. The back of the beach and the dunes are grown over. */
export function bareSand(x: number, z: number, noise: Noise): number {
  const n = noise(x * 0.32 + 11, z * 0.32 + 5, 3) - 0.5;
  // (it comes further in where the boardwalk ends, and runs in along the beach walk)
  const edge = lerp(-41.4, -39.4, smooth(96, 100, z)) - 1.8 * smooth(119, 127, z) + 1.1 * Math.sin(z * 0.17) + 3.6 * smooth(98, 101, z) * smooth(110, 105, z);
  // (narrower towards the end of the sheet of sand, where the trodden track takes over)
  const walk = clamp((1.75 - 0.75 * smooth(-37.5, -34.5, x) - Math.abs(z - 113)) / 1.2 + 0.5 + n * 1.2, 0, 1);
  const back = clamp((edge - x) / 2.6 + 0.5 + n * 1.5, 0, 1);
  const south = clamp((148.5 - z) / 2.6 + 0.5 + n * 1.5, 0, 1);
  // a fringe of grass along the foot of the oceanarium's wall, as far as the boulders
  const north = Math.max(smooth(-56, -59, x), clamp((z - 98.2) / 2.2 + 0.5 + n * 1.6, 0, 1));
  return Math.max(Math.min(back, south, north), walk);
}
export const BEACH: { minX: number; maxX: number; minZ: number; maxZ: number } = A;
