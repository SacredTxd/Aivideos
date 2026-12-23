// Where the animals swim, in plain numbers: closed curves through a few points, worked out so that no path cuts glass
// or rock (tests/unit/aqua.test.ts follows every one). A shoal follows one curve, each fish keeping its own place
// beside it.
import { OCEAN, REEF, SEA, WHALE } from './layout';
import { outsideTunnel } from './tunnel.model';

export type P3 = [number, number, number];

export interface SwimPath {
  /** the curve goes through these in turn and closes on itself */
  points: P3[];
  /** metres a second along it */
  speed: number;
  /** how far to each side and up and down its fish keep from the curve */
  spread: [number, number];
  /** half the width of the animal, fins included, and half its height: what must stay clear of glass and rock */
  half: [number, number];
}

const SAMPLES = 240;

/** A closed Catmull-Rom curve, sampled at even steps of length so that an animal swims at an even speed. */
export class Track {
  readonly length: number;
  private readonly at: Float32Array;

  constructor(points: P3[]) {
    const n = points.length;
    const fine: P3[] = [];
    const per = 40;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]];
      for (let k = 0; k < per; k++) {
        const t = k / per;
        fine.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as P3);
      }
    }
    fine.push(fine[0]);
    const run = [0];
    for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1], fine[i][2] - fine[i - 1][2]));
    this.length = run[run.length - 1];
    this.at = new Float32Array((SAMPLES + 1) * 3);
    let j = 1;
    for (let i = 0; i <= SAMPLES; i++) {
      const s = (this.length * i) / SAMPLES;
      while (j < run.length - 1 && run[j] < s) j++;
      const t = (s - run[j - 1]) / Math.max(1e-6, run[j] - run[j - 1]);
      for (let k = 0; k < 3; k++) this.at[i * 3 + k] = fine[j - 1][k] + (fine[j][k] - fine[j - 1][k]) * t;
    }
  }

  /** The point `s` metres along (any number: it goes round and round). */
  point(s: number, out: { x: number; y: number; z: number }): void {
    let u = ((s / this.length) % 1) * SAMPLES;
    if (u < 0) u += SAMPLES;
    const i = Math.min(SAMPLES - 1, Math.floor(u));
    const t = u - i;
    const a = this.at;
    out.x = a[i * 3] + (a[i * 3 + 3] - a[i * 3]) * t;
    out.y = a[i * 3 + 1] + (a[i * 3 + 4] - a[i * 3 + 1]) * t;
    out.z = a[i * 3 + 2] + (a[i * 3 + 5] - a[i * 3 + 2]) * t;
  }
}

/* ---------------------------------------------------------------- the reef tank */

/** The rocks of the reef: domes on the sand, as (x, z, radius, height). Everything that swims keeps clear of them. */
export const ROCKS: { x: number; z: number; r: number; h: number }[] = [
  { x: -52.9, z: 59.9, r: 1.55, h: 1.9 },
  { x: -51.7, z: 61.6, r: 1.1, h: 1.35 },
  { x: -52.5, z: 66.6, r: 1.75, h: 2.35 },
  { x: -53.9, z: 65.4, r: 0.95, h: 0.95 },
  { x: -51.6, z: 71.5, r: 1.35, h: 1.55 },
  { x: -55.25, z: 61.0, r: 0.72, h: 0.55 },
];
/** the clownfish's anemone, on the low rock by the front glass, and the moray's hole in the biggest rock */
export const ANEMONE = { x: -55.35, y: 0.86, z: 61.0, r: 0.42 };
export const MORAY = { x: -54.05, y: 1.05, z: 67.1, yaw: -Math.PI / 2 - 0.15 };
/** the garden eels' patch of open sand by the front glass, at the south end */
export const EELS = { x: -54.9, z: 72.3, rx: 1.05, rz: 1.9 };

/** the corals on the rocks stand up to this much out of them, in metres */
export const CORAL = 0.26;

/** How far a point is from the rocks with their corals and from the sand, roughly: negative inside. */
export function overRock(x: number, y: number, z: number): number {
  let best = y - REEF.sand;
  for (const k of ROCKS) {
    // a dome: half an ellipsoid
    const [r, h] = [k.r + CORAL, k.h + CORAL];
    const e = Math.hypot((x - k.x) / r, (y - REEF.sand) / h, (z - k.z) / r);
    best = Math.min(best, (e - 1) * Math.min(r, h));
  }
  return best;
}

export const REEF_PATHS = {
  tang: { points: [[-54.9, 2.0, 59.0], [-54.7, 2.3, 63.2], [-55.0, 1.9, 68.5], [-54.5, 2.2, 73.4], [-52.2, 2.7, 73.9], [-51.4, 3.0, 69.2], [-51.2, 3.05, 64.0], [-52.5, 3.0, 62.4], [-53.0, 2.95, 58.9]], speed: 0.75, spread: [0.5, 0.35], half: [0.07, 0.13] },
  parrot: { points: [[-55.1, 1.4, 62.6], [-55.2, 1.5, 66.0], [-55.0, 1.35, 70.0], [-54.0, 1.5, 73.9], [-53.3, 1.9, 70.5], [-54.0, 2.95, 67.0], [-54.2, 2.1, 63.4]], speed: 0.55, spread: [0.28, 0.22], half: [0.1, 0.17] },
  angel: { points: [[-55.0, 2.6, 60.4], [-54.9, 2.9, 64.4], [-54.6, 3.2, 67.4], [-53.2, 3.45, 69.4], [-52.0, 3.5, 66.8], [-52.6, 3.35, 63.3], [-53.4, 2.8, 60.8]], speed: 0.42, spread: [0.35, 0.25], half: [0.07, 0.19] },
  turtle: { points: [[-54.6, 3.55, 59.2], [-54.8, 3.3, 63.5], [-54.7, 3.2, 68.0], [-54.4, 3.0, 72.6], [-52.7, 3.3, 73.6], [-51.7, 3.6, 70.4], [-51.7, 3.75, 65.4], [-52.3, 3.7, 60.6], [-53.4, 3.65, 58.8]], speed: 0.42, spread: [0, 0], half: [0.62, 0.3] },
  chromis: { points: [[-54.0, 3.0, 64.0], [-53.2, 3.3, 66.8], [-52.6, 3.4, 68.4], [-53.8, 3.0, 69.6], [-54.6, 2.8, 67.0]], speed: 0.22, spread: [0.75, 0.42], half: [0.03, 0.05] },
} satisfies Record<string, SwimPath>;

/* ---------------------------------------------------------------- the ocean tank */

export const OCEAN_PATHS = {
  whaleShark: { points: [[-68.1, 1.5, 70.5], [-68.0, 1.2, 62.5], [-68.8, 1.0, 55.0], [-72.4, 1.0, 50.4], [-76.6, 1.1, 53.2], [-78.5, 1.4, 60.0], [-78.5, 1.6, 67.5], [-77.2, 2.7, 73.4], [-73.2, 3.45, 75.4], [-69.4, 2.6, 74.6]], speed: 0.95, spread: [0, 0], half: [1.55, 0.95] },
  manta: { points: [[-68.0, 3.7, 76.4], [-68.2, 3.5, 68.0], [-70.4, 3.4, 60.6], [-74.6, 3.4, 57.2], [-78.4, 3.5, 62.4], [-78.6, 3.8, 70.6], [-75.8, 4.1, 77.6], [-71.4, 4.05, 79.6]], speed: 0.85, spread: [0, 0.12], half: [1.35, 0.55] },
  blacktip: { points: [[-67.2, 0.6, 77.4], [-67.4, 1.6, 68.0], [-67.0, 0.4, 58.0], [-70.6, -0.6, 49.6], [-76.2, 0.4, 49.2], [-79.6, 0.0, 56.0], [-79.2, 0.8, 66.0], [-79.4, 1.5, 76.0], [-77.8, 2.6, 82.0], [-73.0, 4.15, 82.0], [-69.0, 3.3, 79.4]], speed: 1.15, spread: [0.7, 0.45], half: [0.36, 0.26] },
  hammer: { points: [[-68.0, -2.6, 72.0], [-68.0, -2.9, 62.0], [-68.4, -3.0, 53.0], [-72.6, -2.6, 49.4], [-77.4, -1.0, 51.0], [-78.9, 0.2, 57.0], [-78.8, -0.7, 64.4], [-78.6, -1.0, 72.4], [-76.8, 2.2, 76.2], [-73.4, 3.3, 74.2], [-70.0, 1.9, 75.4]], speed: 1.0, spread: [0.45, 0.4], half: [0.55, 0.42] },
  jacks: { points: [[-68.4, 0.2, 70.6], [-68.3, -0.4, 60.0], [-70.0, -1.6, 52.6], [-75.2, -0.6, 50.8], [-78.4, 1.0, 58.6], [-78.6, 1.4, 69.4], [-75.0, 3.3, 72.6], [-71.0, 2.7, 71.8]], speed: 0.8, spread: [1.25, 0.95], half: [0.09, 0.14] },
} satisfies Record<string, SwimPath>;

/* ---------------------------------------------------------------- the open sea outside the whale hall */

export const SEA_PATHS = {
  /** the mother, with her calf beside and a little above her: past the window, then a wide turn out in the haze */
  humpback: { points: [[-107.5, -5.4, 52], [-106, -4.9, 66], [-107, -5.4, 80], [-113, -7.5, 98], [-132, -11, 108], [-150, -12, 92], [-152, -12, 62], [-148, -11, 36], [-130, -9, 24], [-114, -7, 34]], speed: 1.7, spread: [0, 0], half: [3.6, 1.6] },
  blue: { points: [[-116.5, -8.6, 96], [-115, -8.0, 74], [-115.5, -8.2, 52], [-122, -10, 24], [-146, -14, 6], [-182, -16, 14], [-196, -16, 66], [-184, -16, 122], [-150, -14, 134], [-125, -11, 122]], speed: 2.6, spread: [0, 0], half: [3.3, 2.1] },
} satisfies Record<string, SwimPath>;

/** How much room an animal on this path has at its tightest place in the ocean tank: from the tunnel's glass, the walls, the floor and the surface. */
export function roomInOcean(x: number, y: number, z: number, half: [number, number]): number {
  const r = Math.max(half[0], half[1]);
  return Math.min(outsideTunnel(x, y, z) - r, x - half[0] - OCEAN.minX, OCEAN.maxX - half[0] - x, z - half[0] - OCEAN.minZ, OCEAN.maxZ - half[0] - z, y - half[1] - OCEAN.floor, OCEAN.water - half[1] - y);
}
/** …and in the reef tank. */
export function roomInReef(x: number, y: number, z: number, half: [number, number]): number {
  const r = Math.max(half[0], half[1]);
  return Math.min(overRock(x, y, z) - r, x - half[0] - REEF.minX, REEF.maxX - half[0] - x, z - half[0] - REEF.minZ, REEF.maxZ - half[0] - z, REEF.water - half[1] - y);
}
/** …and outside the whale hall's window, below the surface of the sea. */
export const roomInSea = (x: number, y: number, half: [number, number]): number => Math.min(WHALE.minX - 1 - half[0] - x, SEA - half[1] - y);
