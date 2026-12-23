// The way north: the concourse behind the entrance building, the avenue to the fun fair, the gateway of every
// part that opens onto them, and the hedges, lamps and signposts along the way. (The two paths from the
// promenade and the openings in the campus hedge are with the rest of the campus's paving and hedges.)
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../../core/geo';
import { LAYOUT } from '../layout';
import { bench, bin, lamp, signpost } from './furniture';
import type { Kit } from './kit';
import { flowerTree, hedge } from './plants';
import { HALL_COLOURS, signQuad, type Patch } from './signs';

const L = LAYOUT;
const C = L.north.concourse;
const A = L.north.avenue;
const DARK = 0x262a30;
const KERB = 0x8f8b85;
const BORDER = 0xb7b3ac;
/** the parts that are entered from the concourse or the avenue, not from the campus itself */
export const NORTH_PARTS = L.halls.filter((g) => g.from === 'concourse' || g.from === 'avenue');
type Part = (typeof NORTH_PARTS)[number];

/** How wide the way through a part's opening is: the opening itself, or the avenue where that is narrower. */
const clear = (g: Part): number => (g.from === 'avenue' ? Math.min(g.gap, A.maxX - A.minX) : g.gap);

/** A gateway: two posts and a beam in the part's colour with its name on both faces. It stands in the thickness of the part's own wall. */
function gateway(k: Kit, g: Part, band: Patch): void {
  const colour = new THREE.Color(HALL_COLOURS[g.id].main).getHex();
  const side = g.side as 'n' | 's' | 'e' | 'w';
  const alongX = side === 's' || side === 'n';
  const half = clear(g) / 2;
  // which way the gateway faces: out of the part, towards whoever arrives
  const out = side === 's' ? 0 : side === 'e' ? Math.PI / 2 : side === 'n' ? Math.PI : -Math.PI / 2;
  const ox = Math.sin(out);
  const oz = Math.cos(out);
  for (const s of [-1, 1]) {
    const px = g.x + (alongX ? s * (half + 0.25) : 0);
    const pz = g.z + (alongX ? 0 : s * (half + 0.25));
    k.steel.box(0.26, 3.5, 0.26, px, 1.75, pz, DARK);
    k.paint.box(0.3, 0.5, 0.3, px, 0.25, pz, colour);
    k.colliders.push(cylinderCollider(px, pz, 0.2, 3.5));
  }
  k.paint.box(half * 2 + 0.9, 0.74, 0.2, g.x, 3.72, g.z, colour, alongX ? 0 : Math.PI / 2);
  for (const s of [-1, 1]) signQuad(k.signs, band, half * 2 + 0.5, 0.6, g.x + ox * 0.105 * s, 3.72, g.z + oz * 0.105 * s, out + (s < 0 ? Math.PI : 0));
  // a threshold in the part's colour carries the paving through the wall's thickness
  const t = new THREE.PlaneGeometry(alongX ? half * 2 : 0.75, alongX ? 0.75 : half * 2);
  t.rotateX(-Math.PI / 2);
  k.slabs.add(place(t, g.x + ox * 0.03, 0.022, g.z + oz * 0.03), new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.35));
}

export function buildNorth(k: Kit, labels: Record<string, Patch>, bands: Record<string, Patch>): void {
  const flat = (b: Kit['slabs'], minX: number, maxX: number, minZ: number, maxZ: number, y: number, colour: number) => {
    const g = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
    g.rotateX(-Math.PI / 2);
    b.add(place(g, (minX + maxX) / 2, y, (minZ + maxZ) / 2), colour);
  };
  const kerbX = (x0: number, x1: number, z: number) => k.stone.box(x1 - x0, 0.06, 0.14, (x0 + x1) / 2, 0.03, z, KERB);
  const kerbZ = (z0: number, z1: number, x: number) => k.stone.box(0.14, 0.06, z1 - z0, x, 0.03, (z0 + z1) / 2, KERB);

  /* ---- paving: the concourse in the forecourt's slabs with a darker border, the avenue in the paths' pavers ---- */
  flat(k.slabs, C.minX, C.maxX, C.minZ, C.maxZ, 0.015, 0xffffff);
  for (const z of [C.minZ, C.maxZ - 0.5]) flat(k.slabs, C.minX, C.maxX, z, z + 0.5, 0.021, BORDER);
  flat(k.pavers, A.minX, A.maxX, A.minZ, A.maxZ, 0.015, 0xffffff);
  flat(k.slabs, A.minX, A.maxX, C.minZ - 0.7, C.minZ, 0.021, BORDER);

  /* ---- openings along the concourse's two long sides, as [from, to] along x ---- */
  const north: [number, number][] = [...NORTH_PARTS.filter((g) => g.from === 'concourse' && g.side === 's').map((g): [number, number] => [g.x - g.gap / 2 - 0.5, g.x + g.gap / 2 + 0.5]), [A.minX - 0.6, A.maxX + 0.6]];
  const south: [number, number][] = L.north.paths.map((r) => [r.minX, r.maxX]);
  /** the stretches of a side that are left between its openings */
  const runs = (from: number, to: number, gaps: [number, number][]): [number, number][] => {
    const out: [number, number][] = [];
    let at = from;
    for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
      if (a - at > 0.3) out.push([at, a]);
      at = Math.max(at, b);
    }
    if (to - at > 0.3) out.push([at, to]);
    return out;
  };

  /* ---- kerbs and hedges: a clipped hedge stands on every closed edge, in the thickness of the unseen wall behind it ---- */
  for (const [a, b] of runs(C.minX, C.maxX, south)) kerbX(a, b, C.maxZ);
  for (const [a, b] of runs(C.minX, C.maxX, north)) hedge(k, a, C.minZ - 0.35, b, C.minZ - 0.35, 1.3, 0.7, false, true);
  // along the dock and the hangar
  const B = L.bounds;
  hedge(k, C.minX + 0.4, C.maxZ + 0.5, B.minX - 1.4, C.maxZ + 0.5, 1.3, 0.7, false, true);
  hedge(k, B.maxX + 1.4, C.maxZ + 0.5, C.maxX, C.maxZ + 0.5, 1.3, 0.7, false, true);
  for (const x of [A.minX, A.maxX]) {
    const s = x === A.minX ? -1 : 1;
    kerbZ(A.minZ, C.minZ - 0.7, x);
    hedge(k, x + s * 0.5, A.minZ + 0.4, x + s * 0.5, C.minZ - 0.75, 1.3, 0.9, false, true);
  }

  /* ---- walls of the campus's own, where no part closes the edge ---- */
  const wall = (x: number, z: number, w: number, d: number) => k.colliders.push(boxCollider(x, 2, z, w, 4, d));
  // the east end of the concourse
  wall(C.maxX + 0.5, (C.minZ + C.maxZ) / 2, 1, C.maxZ - C.minZ + 3);
  k.stone.box(0.5, 1.1, C.maxZ - C.minZ + 0.7, C.maxX + 0.25, 0.55, (C.minZ + C.maxZ) / 2, 0xcbc6ba);
  // the head of the avenue: the fun fair's opening is wider than the avenue, so the corners either side are plugged
  for (const x of [A.minX - 0.75, A.maxX + 0.75]) wall(x, A.minZ + 1, 1.5, 2.4);
  // the outer sides of the two lawns behind the hedge, between the campus and the concourse (the dock and the hangar wall them too)
  for (const s of [-1, 1]) wall(s * (B.maxX + 0.7), (C.maxZ + B.minZ) / 2 - 0.5, 1, B.minZ - C.maxZ + 1);

  /* ---- gateways ---- */
  for (const g of NORTH_PARTS) gateway(k, g, bands[g.id]);

  /* ---- lamps: along the south side of the concourse leaning over it, and down the avenue on alternate sides ---- */
  for (const x of [-49, -31, -9, 9, 31, 50, 70, 90, 108]) lamp(k, x, C.maxZ + 0.28, Math.PI);
  [-54, -70, -86, -101].forEach((z, i) => lamp(k, i % 2 ? A.maxX - 0.3 : A.minX + 0.3, z, i % 2 ? -Math.PI / 2 : Math.PI / 2));

  /* ---- somewhere to sit, facing the concourse from its north side, and small trees on the two lawns ---- */
  bench(k, -9.5, C.minZ + 0.45, 0);
  bench(k, 60, C.minZ + 0.45, 0);
  bin(k, -7.6, C.minZ + 0.4);
  bin(k, 61.9, C.minZ + 0.4);
  ([[-33, -26.5, 0], [-18.4, -28, 2], [18.4, -27.5, 1], [33, -26.5, 3]] as const).forEach(([x, z, b]) => flowerTree(k, x, z, 0, 1 + k.rnd() * 0.2, [0xf3a9c6, 0xfbe9ef, 0xf6d36a, 0xe58fb4][b]));

  /* ---- finger signposts: where each path leaves the promenade, and where it meets the concourse ---- */
  const N = Math.PI;
  const E = Math.PI / 2;
  const W = -Math.PI / 2;
  const [pw, pe] = L.north.paths;
  const pr = L.promenade;
  signpost(k, 2.75, pr.maxZ + 0.75, [
    { patch: labels.body, dir: W },
    { patch: labels.mangrove, dir: W },
    { patch: labels.chem, dir: E },
    { patch: labels.fair, dir: E },
    { patch: labels.light, dir: E },
    { patch: labels.power, dir: E },
  ]);
  signpost(k, pw.minX - 0.75, pr.minZ - 0.6, [
    { patch: labels.concourse, dir: N },
    { patch: labels.body, dir: N },
    { patch: labels.mangrove, dir: N },
  ]);
  signpost(k, pe.maxX + 0.75, pr.minZ - 0.6, [
    { patch: labels.concourse, dir: N },
    { patch: labels.fair, dir: N },
    { patch: labels.chem, dir: N },
    { patch: labels.light, dir: N },
    { patch: labels.power, dir: N },
  ]);
  signpost(k, pw.minX - 0.75, C.maxZ + 0.5, [
    { patch: labels.body, dir: W },
    { patch: labels.mangrove, dir: W },
    { patch: labels.chem, dir: E },
    { patch: labels.fair, dir: E },
    { patch: labels.campus, dir: 0 },
  ]);
  signpost(k, pe.minX - 0.75, C.maxZ + 0.5, [
    { patch: labels.fair, dir: N },
    { patch: labels.light, dir: E },
    { patch: labels.power, dir: E },
    { patch: labels.chem, dir: W },
    { patch: labels.body, dir: W },
    { patch: labels.campus, dir: 0 },
  ]);
}
