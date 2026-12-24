// The outer edge of the museum. The student may walk anywhere on its grounds, off the paths and from one part to the
// next, so nothing unseen stands between two parts. Only the edge of all the grounds together is closed, by high walls
// that are not drawn: a hedge, a fence or the water shows where they stand (see campus/base/rim.ts). The strips a metre or three wide that are left between two
// grounds belong to the museum too. Plain numbers here, no three.js, so that it can be tested on its own.
import { GROUNDS, LAYOUT, type Ground } from './campus/layout';

/** two grounds with less than twice this between them are joined, and so is what lies between them */
const JOIN = 1.75;
/** how thick an unseen wall is */
const THICK = 1;

/** One closed stretch of the edge: a box on the map. `side` says which way is out. */
export interface Edge extends Ground {
  side: 'n' | 's' | 'e' | 'w';
}

const sorted = (list: number[]): number[] => [...new Set(list.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);

/** The grounds as a grid of cells whose lines are the edges of the grounds, with the strips between them filled in. */
function cells(grounds: Ground[], join: number) {
  const xs = sorted(grounds.flatMap((g) => [-2, -1, 0, 1, 2].flatMap((k) => [g.minX + k * join, g.maxX + k * join])));
  const zs = sorted(grounds.flatMap((g) => [-2, -1, 0, 1, 2].flatMap((k) => [g.minZ + k * join, g.maxZ + k * join])));
  const mid = (a: number[], i: number): number => (a[i] + a[i + 1]) / 2;
  // grown by `join` on every side, the grounds run into one another…
  const grown = xs.slice(1).map((_, i) => zs.slice(1).map((__, j) => grounds.some((g) => mid(xs, i) > g.minX - join && mid(xs, i) < g.maxX + join && mid(zs, j) > g.minZ - join && mid(zs, j) < g.maxZ + join)));
  // …and shrunk by as much again, only what lay between them stays filled
  const open: Ground[] = [];
  grown.forEach((col, i) => col.forEach((on, j) => !on && open.push({ minX: xs[i], maxX: xs[i + 1], minZ: zs[j], maxZ: zs[j + 1] })));
  const far = (v: number, first: number, last: number): boolean => v - first < join || last - v < join;
  const inside = xs.slice(1).map((_, i) =>
    zs.slice(1).map((__, j) => {
      const [x, z] = [mid(xs, i), mid(zs, j)];
      if (far(x, xs[0], xs[xs.length - 1]) || far(z, zs[0], zs[zs.length - 1])) return false;
      return !open.some((o) => x > o.minX - join && x < o.maxX + join && z > o.minZ - join && z < o.maxZ + join);
    }),
  );
  return { xs, zs, inside };
}

/** The closed edge of some grounds: one box for each straight stretch, just outside them. */
export function outline(grounds: Ground[] = GROUNDS, join = JOIN): Edge[] {
  const { xs, zs, inside } = cells(grounds, join);
  const is = (i: number, j: number): boolean => !!inside[i]?.[j];
  const out: Edge[] = [];
  // stretches that run along x: ground on one side of a line and none on the other
  for (let j = 0; j <= zs.length - 1; j++)
    for (const [side, here, there] of [['n', j, j - 1], ['s', j - 1, j]] as const) {
      let from = -1;
      for (let i = 0; i <= xs.length - 1; i++) {
        const edge = i < xs.length - 1 && is(i, here) && !is(i, there);
        if (edge && from < 0) from = i;
        if (!edge && from >= 0) {
          // round an outer corner the wall runs on by its own thickness; at an inner one it stops at the ground
          const a = xs[from] - (is(from - 1, there) || is(from - 1, here) ? 0 : THICK);
          const b = xs[i] + (is(i, there) || is(i, here) ? 0 : THICK);
          out.push({ side, minX: a, maxX: b, minZ: side === 'n' ? zs[j] - THICK : zs[j], maxZ: side === 'n' ? zs[j] : zs[j] + THICK });
          from = -1;
        }
      }
    }
  for (let i = 0; i <= xs.length - 1; i++)
    for (const [side, here, there] of [['w', i, i - 1], ['e', i - 1, i]] as const) {
      let from = -1;
      for (let j = 0; j <= zs.length - 1; j++) {
        const edge = j < zs.length - 1 && is(here, j) && !is(there, j);
        if (edge && from < 0) from = j;
        if (!edge && from >= 0) {
          out.push({ side, minX: side === 'w' ? xs[i] - THICK : xs[i], maxX: side === 'w' ? xs[i] : xs[i] + THICK, minZ: zs[from], maxZ: zs[j] });
          from = -1;
        }
      }
    }
  return out;
}

/** True where the student may walk as far as the edge is concerned: on a ground or in a strip between two of them. */
export function within(x: number, z: number): boolean {
  if (GROUNDS.some((g) => x >= g.minX && x <= g.maxX && z >= g.minZ && z <= g.maxZ)) return true;
  const { xs, zs, inside } = (grid ??= cells(GROUNDS, JOIN));
  const i = xs.findIndex((v, n) => x >= v && x <= (xs[n + 1] ?? -Infinity));
  const j = zs.findIndex((v, n) => z >= v && z <= (zs[n + 1] ?? -Infinity));
  return !!inside[i]?.[j];
}
let grid: ReturnType<typeof cells> | null = null;

/** One side of a ground, or a stretch of it, that lies on the outer edge. `at` is the line itself; from and to run along it. */
export interface Closed {
  side: Edge['side'];
  at: number;
  from: number;
  to: number;
}

/** Where a ground lies on the outer edge of the museum: the only stretches that want a hedge or a fence. */
export function closed(g: Ground): Closed[] {
  const out: Closed[] = [];
  for (const e of (edge ??= outline())) {
    const across = e.side === 'n' ? [e.maxZ, g.minZ] : e.side === 's' ? [e.minZ, g.maxZ] : e.side === 'w' ? [e.maxX, g.minX] : [e.minX, g.maxX];
    if (Math.abs(across[0] - across[1]) > 0.01) continue;
    const [from, to] = e.side === 'n' || e.side === 's' ? [Math.max(e.minX, g.minX), Math.min(e.maxX, g.maxX)] : [Math.max(e.minZ, g.minZ), Math.min(e.maxZ, g.maxZ)];
    if (to - from > 0.05) out.push({ side: e.side, at: across[0], from, to });
  }
  return out;
}
let edge: Edge[] | null = null;

/**
 * The shore: west of the quay line the dock, the mangrove and the oceanarium stand in the water, each on a deck of its own, with
 * water between them. South of the oceanarium a groyne of boulders runs out to sea, with the beach on its far side.
 */
export const SHORE: Edge[] = (() => {
  const area = (id: string): Ground => LAYOUT.halls.find((h) => h.id === id)!.area;
  const [dock, swamp, tank, beach] = [area('ocean'), area('mangrove'), area('aqua'), area('beach')];
  const west = LAYOUT.quayX;
  // (open where the footbridge from the boardwalk comes ashore)
  const bridge = LAYOUT.shortcuts.bridge;
  return [
    { side: 's', minX: swamp.minX, maxX: west - 0.4, minZ: swamp.maxZ, maxZ: dock.minZ },
    { side: 's', minX: dock.minX, maxX: west - 0.4, minZ: dock.maxZ, maxZ: tank.minZ },
    { side: 'e', minX: swamp.maxX, maxX: swamp.maxX + 0.6, minZ: swamp.minZ, maxZ: bridge.minZ },
    { side: 'e', minX: swamp.maxX, maxX: swamp.maxX + 0.6, minZ: bridge.maxZ, maxZ: LAYOUT.north.concourse.minZ },
    { side: 'n', minX: beach.minX - 1, maxX: west - 0.4, minZ: beach.minZ - 1, maxZ: beach.minZ },
    { side: 'w', minX: west - 1.4, maxX: west - 0.4, minZ: tank.maxZ - 6.6, maxZ: beach.minZ },
  ];
})();
