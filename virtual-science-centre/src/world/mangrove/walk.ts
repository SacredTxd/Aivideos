// What is built in the mangrove: the decks on their piles and the rails that keep the student on them, the
// water works (its shed, the settling tank, the filter beds and the pipes between them), the shelter half way
// and the lookout. Everything here stands still, so it all goes into batches: `far` is seen from the
// concourse, `near` is the small things drawn only from near by.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import { hallChallengePost } from '../campus/playground/challenge';
import { lampPost, type Batches } from '../hall';
import { ANCHORS, AREA, BEDS, CHALLENGE, DECKS, FLOODS, SHED, TANK, type Rect } from './layout';
import { line } from './signs';

export interface WalkSets {
  far: Batches;
  near: Batches;
}

const C = {
  plankA: 0xa9977c,
  plankB: 0x9a8970,
  under: 0x4f4335,
  pile: 0x5f5242,
  rail: 0x8c7758,
  railTop: 0x9c8664,
  concrete: 0xc9c4b8,
  concreteDark: 0xa9a498,
  wall: 0xe6e2d6,
  roof: 0x6f7b45,
  roofDark: 0x566034,
  steel: 0x8b959d,
  pipe: 0x4f7f9a,
  dark: 0x2e3438,
  thatch: 0x7a6844,
  sand: 0xd9c89c,
  murk: 0x7d6c4c,
  clear: 0x7fb6c9,
  yellow: 0xe3b23a,
};

type Side = 'n' | 's' | 'e' | 'w';
export interface Run {
  side: Side;
  /** the edge's z (north and south sides) or x (east and west) */
  at: number;
  from: number;
  to: number;
}

/** Stretches of deck edge where something else stands in the rail's place (a wall, the back of an exhibit): the unseen wall stays, the rail is left out. */
const NO_RAIL: Run[] = [
  { side: 'e', at: DECKS.works.maxX, from: SHED.minZ, to: SHED.maxZ },
  { side: 'w', at: DECKS.bayWeb.minX, from: -46.35, to: -42.65 },
  { side: 'e', at: DECKS.bayRoots.maxX, from: -74.85, to: -71.15 },
  { side: 'w', at: DECKS.shelter.minX, from: DECKS.shelter.minZ, to: DECKS.shelter.maxZ },
  { side: 'e', at: DECKS.shelter.maxX, from: -61.85, to: -58.15 },
  { side: 'w', at: DECKS.bayAir.minX, from: -74.85, to: -71.15 },
  { side: 'n', at: DECKS.baySalt.minZ, from: -93.85, to: -90.15 },
  { side: 'e', at: DECKS.bayMud.maxX, from: -53.6, to: -49.9 },
];

const cut = (free: [number, number][], lo: number, hi: number): [number, number][] =>
  free.flatMap(([a, b]): [number, number][] => {
    if (hi <= a || lo >= b) return [[a, b]];
    const parts: [number, number][] = [];
    if (lo > a) parts.push([a, lo]);
    if (hi < b) parts.push([hi, b]);
    return parts;
  });

/** Every stretch of deck edge with nothing but mud or water beyond it. The arrival deck's east end is the way in and stays open, and so does the footbridge's. */
export function openEdges(): Run[] {
  const rects = Object.entries(DECKS) as [string, Rect][];
  const out: Run[] = [];
  for (const [name, r] of rects) {
    for (const side of ['n', 's', 'e', 'w'] as const) {
      if ((name === 'apron' || name === 'bridge') && side === 'e') continue;
      const alongX = side === 'n' || side === 's';
      const at = side === 'n' ? r.minZ : side === 's' ? r.maxZ : side === 'w' ? r.minX : r.maxX;
      let free: [number, number][] = [alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ]];
      for (const [other, o] of rects) {
        if (other === name) continue;
        const edge = side === 'n' ? o.maxZ : side === 's' ? o.minZ : side === 'w' ? o.maxX : o.minX;
        if (Math.abs(edge - at) > 1e-6) continue;
        free = cut(free, alongX ? o.minX : o.minZ, alongX ? o.maxX : o.maxZ);
      }
      for (const [a, b] of free) if (b - a > 0.05) out.push({ side, at, from: a, to: b });
    }
  }
  return out;
}

function flat(b: Batches['timber'], r: Rect, y: number, colour: number, uv: 'box' | 'turn' = 'box'): void {
  const g = new THREE.PlaneGeometry(r.maxX - r.minX, r.maxZ - r.minZ);
  g.rotateX(-Math.PI / 2);
  b.add(place(g, (r.minX + r.maxX) / 2, y, (r.minZ + r.maxZ) / 2), colour, uv);
}

/** A timber deck on piles: planks laid across the way the student walks (`along`), and the floor to walk on. */
function deck(s: Batches, colliders: THREE.BufferGeometry[], r: Rect, along: 'x' | 'z'): void {
  const w = r.maxX - r.minX;
  const d = r.maxZ - r.minZ;
  const cx = (r.minX + r.maxX) / 2;
  const cz = (r.minZ + r.maxZ) / 2;
  s.timber.box(w, 0.14, d, cx, -0.07, cz, C.under);
  colliders.push(boxCollider(cx, -0.4, cz, w, 0.8, d));
  // the planks: strips with a dark joint between them
  const len = along === 'x' ? w : d;
  const n = Math.max(1, Math.round(len / 0.62));
  const step = len / n;
  for (let i = 0; i < n; i++) {
    const a = (along === 'x' ? r.minX : r.minZ) + i * step;
    const strip: Rect = along === 'x' ? { minX: a + 0.015, maxX: a + step - 0.015, minZ: r.minZ, maxZ: r.maxZ } : { minX: r.minX, maxX: r.maxX, minZ: a + 0.015, maxZ: a + step - 0.015 };
    flat(s.timber, strip, 0.012, (i * 7 + Math.round(cx)) % 3 === 0 ? C.plankB : C.plankA, along === 'x' ? 'turn' : 'box');
  }
  // bearers under the two long edges and piles down into the mud
  const longX = w >= d;
  const m = Math.max(1, Math.round((longX ? w : d) / 3.4));
  for (const e of [0, 1]) {
    const off = e ? 0.25 : -0.25;
    if (longX) s.timber.box(w, 0.16, 0.14, cx, -0.2, (e ? r.minZ : r.maxZ) - off, C.under);
    else s.timber.box(0.14, 0.16, d, (e ? r.minX : r.maxX) - off, -0.2, cz, C.under);
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      const x = longX ? r.minX + 0.3 + (w - 0.6) * t : (e ? r.minX : r.maxX) - off;
      const z = longX ? (e ? r.minZ : r.maxZ) - off : r.minZ + 0.3 + (d - 0.6) * t;
      s.timber.cyl(0.1, 0.12, 2.5, x, -2.6, z, C.pile, 6);
    }
  }
}

/** A timber rail along a stretch of deck edge, and the unseen wall that keeps the student on the deck. */
function rail(s: Batches, colliders: THREE.BufferGeometry[], run: Run): void {
  const alongX = run.side === 'n' || run.side === 's';
  const inset = run.side === 'n' || run.side === 'w' ? 0.08 : -0.08;
  const len = run.to - run.from;
  const mid = (run.from + run.to) / 2;
  const line = run.at + inset;
  colliders.push(alongX ? boxCollider(mid, 0.75, line, len + 0.16, 1.5, 0.16) : boxCollider(line, 0.75, mid, 0.16, 1.5, len + 0.16));
  let shown: [number, number][] = [[run.from, run.to]];
  for (const k of NO_RAIL) if (k.side === run.side && Math.abs(k.at - run.at) < 1e-6) shown = cut(shown, k.from, k.to);
  for (const [a, b] of shown) {
    const l = b - a;
    if (l < 0.3) continue;
    const n = Math.max(1, Math.round(l / 2.1));
    for (let i = 0; i <= n; i++) {
      const p = a + (l * i) / n;
      s.timber.box(0.1, 1.1, 0.1, alongX ? p : line, 0.55, alongX ? line : p, C.rail);
    }
    const c = (a + b) / 2;
    s.timber.box(alongX ? l + 0.1 : 0.14, 0.06, alongX ? 0.14 : l + 0.1, alongX ? c : line, 1.12, alongX ? line : c, C.railTop, 0, alongX ? 'box' : 'turn');
    for (const y of [0.74, 0.36]) s.timber.box(alongX ? l : 0.05, 0.07, alongX ? 0.05 : l, alongX ? c : line, y, alongX ? line : c, C.rail, 0, alongX ? 'box' : 'turn');
  }
}

/** A small sign on two legs, its face turned by `ry` (0 faces south). */
function sign(s: Batches, x: number, z: number, ry: number, w: number, h: number, top: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): void {
  const cs = Math.cos(ry);
  const sn = Math.sin(ry);
  // the legs stand behind the board, clear of its face
  for (const k of [-1, 1]) s.timber.box(0.07, top, 0.07, x + cs * k * (w / 2 - 0.08) - sn * 0.055, top / 2, z - sn * k * (w / 2 - 0.08) - cs * 0.055, C.rail, ry);
  s.timber.box(w + 0.1, h + 0.1, 0.05, x, top - h / 2, z, C.under, ry);
  s.plates.add(w, h, [x + sn * 0.03, top - h / 2, z + cs * 0.03], draw, { ry, px: 300 });
}

const label = (title: string, sub: string, n?: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  const col = HALL_COLOURS.mangrove;
  c.fillStyle = '#f6f3e6';
  c.fillRect(0, 0, w, h);
  c.fillStyle = col.main;
  c.fillRect(0, 0, w, h * 0.12);
  let x = w * 0.06;
  if (n) {
    c.beginPath();
    c.arc(w * 0.13, h * 0.56, h * 0.26, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = `800 ${Math.round(h * 0.34)}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n, w * 0.13, h * 0.58);
    x = w * 0.25;
  }
  line(c, title, x, h * 0.44, { size: h * 0.27, max: w * 0.95 - x, title: true, colour: '#23301a' });
  line(c, sub, x, h * 0.76, { size: h * 0.18, max: w * 0.95 - x, weight: 500, colour: '#4a5a3a' });
};

/** The works' shed: a roof on posts with a wall along the quay, the clear water tank and the chlorine drum. */
function shed(b: WalkSets, colliders: THREE.BufferGeometry[]): void {
  const { far, near } = b;
  const S = SHED;
  const cz = (S.minZ + S.maxZ) / 2;
  const len = S.maxZ - S.minZ;
  const wide = S.maxX - S.minX;
  // the wall along the quay, with a band in the part's colour
  far.stone.box(0.2, S.ridge, len, S.maxX + 0.02, S.ridge / 2, cz, C.wall);
  far.stone.box(0.24, 0.42, len + 0.04, S.maxX + 0.02, 0.21, cz, C.roofDark);
  colliders.push(boxCollider(S.maxX + 0.02, 2, cz, 0.3, 4, len));
  // the roof: one slope, high at the wall
  const tilt = Math.atan2(S.ridge - S.eaves, wide);
  const slope = Math.hypot(wide + 0.9, (S.ridge - S.eaves) * (1 + 0.9 / wide));
  far.steel.add(place(new THREE.BoxGeometry(slope, 0.09, len + 0.8), (S.minX + S.maxX) / 2 - 0.3, (S.eaves + S.ridge) / 2 + 0.06, cz, 0, 0, tilt), C.roof);
  colliders.push(place(new THREE.BoxGeometry(slope, 0.3, len + 0.8), (S.minX + S.maxX) / 2 - 0.3, (S.eaves + S.ridge) / 2 + 0.2, cz, 0, 0, tilt));
  // posts along the open west side, clear of the two exhibits, and a beam over them
  for (const z of [S.minZ + 0.25, cz, S.maxZ - 0.25]) {
    far.steel.cyl(0.07, 0.07, S.eaves, S.minX + 0.2, 0, z, C.steel, 8);
    colliders.push(cylinderCollider(S.minX + 0.2, z, 0.1, 3));
    near.steel.beam([S.minX + 0.2, S.eaves, z], [S.maxX - 0.08, S.ridge - 0.08, z], 0.09, C.steel);
  }
  near.steel.box(0.1, 0.12, len, S.minX + 0.2, S.eaves - 0.02, cz, C.steel);
  // lamps under the roof over each exhibit
  for (const z of [-44.6, -50.6]) {
    near.steel.box(0.5, 0.05, 1.3, -61.4, 3.42, z, C.dark);
    far.lamp.box(0.42, 0.03, 1.2, -61.4, 3.385, z, 0xfff4d6);
  }
  // the part's name, on the south end of the wall, facing whoever comes in
  const col = HALL_COLOURS.mangrove;
  near.paint.box(4.5, 1.2, 0.08, S.maxX - 2.5, 3.15, S.maxZ + 0.04, C.roofDark);
  near.plates.add(
    4.4,
    1.1,
    [S.maxX - 2.5, 3.15, S.maxZ + 0.09],
    (c, w, h) => {
      c.fillStyle = col.dark;
      c.fillRect(0, 0, w, h);
      c.fillStyle = col.main;
      c.fillRect(0, h * 0.86, w, h * 0.14);
      c.fillStyle = '#f6f1e4';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${Math.round(h * 0.4)}px ${FONT}`;
      c.fillText('WATER WORKS', w / 2, h * 0.36);
      c.font = `500 ${Math.round(h * 0.17)}px ${BODY}`;
      c.fillStyle = col.light;
      c.fillText('Settle · filter · chlorinate', w / 2, h * 0.68);
    },
    { px: 300 },
  );
  near.steel.box(0.08, 0.5, 0.08, S.maxX - 4.4, 3.6, S.maxZ + 0.04, C.steel);
  near.steel.box(0.08, 0.5, 0.08, S.maxX - 0.6, 3.6, S.maxZ + 0.04, C.steel);

  // the clear water tank and the chlorine drum, in the shed's north-west corner
  const tx = S.minX + 1.5;
  const tz = S.minZ + 1.4;
  near.steel.cyl(0.85, 0.85, 2.1, tx, 0.12, tz, 0xb9c4cc, 16);
  near.steel.cyl(0.9, 0.9, 0.12, tx, 0, tz, C.dark, 16);
  near.steel.cyl(0.3, 0.86, 0.22, tx, 2.22, tz, 0xb9c4cc, 16);
  colliders.push(cylinderCollider(tx, tz, 0.92, 2.4));
  near.paint.cyl(0.26, 0.26, 0.7, tx + 1.35, 0.04, tz - 0.1, C.yellow, 12);
  near.steel.cyl(0.05, 0.05, 0.5, tx + 1.35, 0.74, tz - 0.1, C.dark, 6);
  near.steel.beam([tx + 1.35, 1.2, tz - 0.1], [tx + 0.55, 1.75, tz - 0.05], 0.05, C.dark);
  colliders.push(cylinderCollider(tx + 1.35, tz - 0.1, 0.3, 1.2));
  near.plates.add(1.25, 0.44, [tx + 0.75, 1.55, tz + 0.95], label('Chlorine', 'added to the filtered water', '3'), { px: 300 });
  near.timber.box(1.35, 0.54, 0.05, tx + 0.75, 1.55, tz + 0.92, C.under);
}

/** The works out in the mud, north of the floor: the settling tank, the two filter beds and the pipes between. */
function works(b: WalkSets): void {
  const { far, near } = b;
  const T = TANK;
  // the settling tank: a round concrete wall with muddy water in it and a scraper arm across the top
  const wall = new THREE.CylinderGeometry(T.r, T.r, 2.4, 28, 1, true);
  far.stone.add(place(wall, T.x, -0.55, T.z), C.concrete);
  const inner = new THREE.CylinderGeometry(T.r - 0.28, T.r - 0.28, 0.5, 28, 1, true);
  inner.scale(-1, 1, 1);
  far.stone.add(place(inner, T.x, 0.42, T.z), C.concreteDark);
  const rim = new THREE.RingGeometry(T.r - 0.28, T.r, 28);
  rim.rotateX(-Math.PI / 2);
  far.stone.add(place(rim, T.x, 0.65, T.z), C.concrete);
  const water = new THREE.CircleGeometry(T.r - 0.28, 28);
  water.rotateX(-Math.PI / 2);
  near.paint.add(place(water, T.x, 0.36, T.z), C.murk);
  near.steel.box(T.r * 2 + 0.3, 0.1, 0.3, T.x, 0.78, T.z, C.steel, 0.5);
  near.steel.cyl(0.12, 0.12, 0.5, T.x, 0.45, T.z, C.steel, 8);
  // the filter beds: two concrete basins of sand
  const B = BEDS;
  const bw = (B.maxX - B.minX - 0.3) / 2;
  const bd = B.maxZ - B.minZ;
  const bz = (B.minZ + B.maxZ) / 2;
  for (const i of [0, 1]) {
    const x = B.minX + bw / 2 + i * (bw + 0.3);
    far.stone.box(bw, 2.3, bd, x, -0.6, bz, C.concrete);
    flat(near.paint, { minX: x - bw / 2 + 0.2, maxX: x + bw / 2 - 0.2, minZ: B.minZ + 0.2, maxZ: B.maxZ - 0.2 }, 0.562, i ? C.sand : 0xcbb98c);
    near.steel.box(0.08, 0.08, bd - 0.3, x, 0.66, bz, C.steel);
  }
  // pipes: in from the creek, tank to beds, beds to the clear water tank in the shed
  const pipe = (a: [number, number, number], c: [number, number, number], colour = C.pipe) => near.steel.beam(a, c, 0.2, colour);
  pipe([T.x - T.r + 0.1, 0.3, T.z], [B.maxX, 0.3, T.z]);
  pipe([B.maxX - 0.6, 0.3, B.maxZ], [B.maxX - 0.6, 0.3, DECKS.works.minZ - 0.1]);
  pipe([B.maxX - 0.6, 0.3, DECKS.works.minZ - 0.1], [SHED.minX + 0.9, 0.3, DECKS.works.minZ - 0.1]);
  pipe([T.x + 1.2, 0.2, T.z - T.r + 0.1], [T.x + 1.2, 0.2, T.z - T.r - 5], 0x6b7479);
  pipe([T.x + 1.2, 0.2, T.z - T.r - 5], [T.x + 1.2, -1.2, T.z - T.r - 6.5], 0x6b7479);
  // what each is, on the works' north rail, facing the floor
  sign(near, T.x, DECKS.works.minZ + 0.2, 0, 1.7, 0.5, 1.42, label('Settling tank', 'large particles sink', '1'));
  sign(near, (B.minX + B.maxX) / 2 + 0.2, DECKS.works.minZ + 0.2, 0, 1.7, 0.5, 1.42, label('Filter beds', 'sand and gravel', '2'));
}

/** The shelter half way: a roof on posts, a hide wall with a slot to look through, and two benches. */
function shelter(b: WalkSets, colliders: THREE.BufferGeometry[]): void {
  const { far, near } = b;
  const R = DECKS.shelter;
  const cx = (R.minX + R.maxX) / 2;
  const cz = (R.minZ + R.maxZ) / 2;
  const w = R.maxX - R.minX;
  const d = R.maxZ - R.minZ;
  const eaves = 2.55;
  const ridge = 3.55;
  for (const x of [R.minX + 0.2, R.maxX - 0.2])
    for (const z of [R.minZ + 0.2, cz, R.maxZ - 0.2]) {
      // no post in the doorways at the south-east and the north
      if (x > cx && z > cz + 1) continue;
      far.timber.box(0.16, eaves, 0.16, x, eaves / 2, z, C.rail);
      colliders.push(cylinderCollider(x, z, 0.12, 2.6));
    }
  // two slopes with the ridge running north to south
  const tilt = Math.atan2(ridge - eaves, w / 2 + 0.5);
  const sl = Math.hypot(w / 2 + 0.5, ridge - eaves) + 0.1;
  for (const k of [-1, 1]) {
    far.timber.add(place(new THREE.BoxGeometry(sl, 0.1, d + 1), cx + k * (w / 4 + 0.25), (eaves + ridge) / 2 + 0.03, cz, 0, 0, -k * tilt), C.thatch, 'turn');
    colliders.push(place(new THREE.BoxGeometry(sl, 0.3, d + 1), cx + k * (w / 4 + 0.25), (eaves + ridge) / 2 + 0.2, cz, 0, 0, -k * tilt));
  }
  far.timber.box(0.16, 0.16, d + 1.1, cx, ridge + 0.05, cz, C.under);
  for (const x of [R.minX + 0.2, R.maxX - 0.2]) near.timber.box(0.12, 0.14, d, x, eaves - 0.05, cz, C.under);
  for (const z of [R.minZ + 0.2, R.maxZ - 0.2]) near.timber.box(w, 0.14, 0.12, cx, eaves - 0.05, z, C.under);
  // the hide wall on the seaward side: boards below and above a slot at eye height
  far.timber.box(0.08, 1.12, d, R.minX + 0.08, 0.56, cz, C.rail, 0, 'turn');
  far.timber.box(0.08, 0.75, d, R.minX + 0.08, eaves - 0.38, cz, C.rail, 0, 'turn');
  near.timber.box(0.3, 0.05, d - 0.4, R.minX + 0.24, 1.14, cz, C.railTop, 0, 'turn');
  // a lamp hangs from the ridge
  near.steel.cyl(0.012, 0.012, 0.25, cx, ridge - 0.28, cz, C.dark, 5);
  near.steel.cyl(0.05, 0.17, 0.1, cx, ridge - 0.38, cz, C.dark, 12);
  near.lamp.cyl(0.13, 0.13, 0.02, cx, ridge - 0.4, cz, 0xfff4d6, 12);
  // floodlights on arms under the seaward eaves, turned down to the bank
  for (const [x, y, z] of FLOODS) {
    near.steel.box(1.15, 0.04, 0.04, x + 0.5, y + 0.12, z, C.dark);
    near.steel.box(0.16, 0.1, 0.34, x, y + 0.07, z, C.dark);
    near.lamp.box(0.13, 0.03, 0.3, x, y + 0.01, z, 0xfff4d6);
  }
  // two benches along the hide wall
  for (const z of [R.minZ + 5.0, R.maxZ - 2.2]) {
    near.timber.box(0.45, 0.06, 1.8, R.minX + 1.1, 0.45, z, C.plankA, 0, 'turn');
    for (const dz of [-0.75, 0.75]) near.timber.box(0.4, 0.42, 0.07, R.minX + 1.1, 0.21, z + dz, C.under);
    colliders.push(boxCollider(R.minX + 1.1, 0.25, z, 0.5, 0.5, 1.85));
  }
}

/** The lookout: an open deck over the sea with a bench and two telescopes on posts at the seaward rail. */
function lookout(b: WalkSets, colliders: THREE.BufferGeometry[]): void {
  const { near } = b;
  const R = DECKS.lookout;
  const cz = (R.minZ + R.maxZ) / 2;
  for (const z of [cz - 2.2, cz + 2.2]) {
    const x = R.minX + 0.55;
    near.steel.cyl(0.05, 0.07, 1.25, x, 0, z, C.dark, 8);
    near.steel.add(place(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 10), x - 0.05, 1.36, z, 0, 0, Math.PI / 2 - 0.12), C.steel);
    colliders.push(cylinderCollider(x, z, 0.12, 1.4));
  }
  near.timber.box(0.5, 0.06, 2.4, R.maxX - 0.75, 0.45, cz - 1, C.plankA, 0, 'turn');
  for (const dz of [-1, 1]) near.timber.box(0.44, 0.42, 0.07, R.maxX - 0.75, 0.21, cz - 1 + dz, C.under);
  near.timber.box(0.06, 0.5, 2.4, R.maxX - 0.52, 0.72, cz - 1, C.plankB, 0, 'turn');
  colliders.push(boxCollider(R.maxX - 0.72, 0.3, cz - 1, 0.56, 0.6, 2.45));
  sign(near, R.minX + 2.4, R.minZ + 0.22, 0, 1.5, 0.46, 1.4, label('Lookout', 'the open sea lies west'));
}

/** What the plan calls each station: the numbers are those over their rings. */
const PLAN: [id: string, n: number, name: string][] = [
  ['mangrove-food-web', 1, 'Food web board'],
  ['mangrove-carbon', 2, 'Carbon table'],
  ['mangrove-roots', 3, 'Osmosis bench'],
  ['mangrove-filter', 4, 'Filter column'],
  ['mangrove-still', 5, 'Distillation set'],
  ['mangrove-breathing-roots', 6, 'Breathing roots'],
  ['mangrove-salt', 7, 'Salt and leaves'],
  ['mangrove-mudskipper', 8, 'Mudskipper bench'],
];

/** A board on the arrival deck with a plan of the boardwalk, drawn from the decks themselves, and a list of what is where. */
function plan(b: WalkSets): void {
  const A = AREA;
  const col = HALL_COLOURS.mangrove;
  sign(b.near, -63.4, DECKS.apron.maxZ - 0.22, Math.PI, 2.3, 1.45, 2.05, (c, w, h) => {
    c.fillStyle = '#eef0dc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = col.dark;
    c.fillRect(0, 0, w, h * 0.14);
    line(c, 'MANGROVE BOARDWALK', w * 0.03, h * 0.075, { size: h * 0.09, max: w * 0.94, title: true, weight: 700, colour: '#f6f1e4' });
    // the board faces north, so the plan is drawn as the reader sees the ground: south at the top, east on the left
    const k = (h * 0.82) / (A.maxZ - A.minZ);
    const px = (x: number) => w * 0.03 + (A.maxX - x) * k;
    const pz = (z: number) => h * 0.16 + (A.maxZ - z) * k;
    c.fillStyle = '#bcd6c8';
    c.fillRect(px(A.maxX), pz(A.maxZ), (A.maxX - A.minX) * k, (A.maxZ - A.minZ) * k);
    c.fillStyle = '#8a7a5c';
    for (const r of Object.values(DECKS)) c.fillRect(px(r.maxX), pz(r.maxZ), (r.maxX - r.minX) * k, (r.maxZ - r.minZ) * k);
    const dot = (x: number, y: number, r: number, text: string, colour: string) => {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      line(c, text, x, y + r * 0.06, { size: r * 1.35, max: r * 1.7, weight: 800, align: 'center', colour: '#ffffff' });
    };
    const r = h * 0.034;
    for (const [id, n] of PLAN) dot(px(ANCHORS[id].x), pz(ANCHORS[id].z), r, String(n), col.main);
    dot(px(CHALLENGE.x), pz(CHALLENGE.z), r, 'S', '#1c6f8c');
    c.fillStyle = '#c0392b';
    c.beginPath();
    c.arc(px(-63.4), pz(-34), r * 0.8, 0, Math.PI * 2);
    c.fill();
    // the list beside it
    const x = px(A.minX) + w * 0.035;
    const room = w * 0.97 - x;
    const rows: [string, string, string][] = [['', '#c0392b', 'You are here'], ...PLAN.map(([, n, name]): [string, string, string] => [String(n), col.main, name]), ['S', '#1c6f8c', 'Mangrove spotter, in the shelter']];
    const step = (h * 0.82) / rows.length;
    rows.forEach(([mark, colour, name], i) => {
      const y = h * 0.16 + step * (i + 0.5);
      dot(x + r, y, mark ? r : r * 0.8, mark, colour);
      line(c, name, x + r * 2.7, y, { size: h * 0.058, max: room - r * 2.7, colour: '#23301a' });
    });
  });
}

/** Lamp-posts along the rails: at night the three nearest the student light the deck. */
const LAMPS: [x: number, z: number, yaw: number][] = [
  [-72.6, -38.1, Math.PI / 4],
  [-79.5, -36.65, 0],
  [-88.6, -39.6, Math.PI / 2],
  [-86.35, -48.6, -Math.PI / 2],
  [-95.6, -54.65, 0],
  [-101.1, -67.2, Math.PI / 2],
  [-98.85, -77.4, -Math.PI / 2],
  [-104.4, -87, -Math.PI / 2],
];

export function buildWalk(b: WalkSets, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const { far, near } = b;
  const D = DECKS;
  deck(far, colliders, D.apron, 'x');
  deck(far, colliders, D.walk1, 'x');
  deck(far, colliders, D.walk2, 'z');
  deck(far, colliders, D.bayWeb, 'z');
  deck(far, colliders, D.bayMud, 'z');
  deck(far, colliders, D.walk3, 'x');
  deck(far, colliders, D.baySalt, 'x');
  deck(far, colliders, D.shelter, 'z');
  deck(far, colliders, D.walk4, 'z');
  deck(far, colliders, D.bayRoots, 'z');
  deck(far, colliders, D.bayAir, 'z');
  deck(far, colliders, D.bridge, 'x');
  deck(far, colliders, D.walk5, 'x');
  deck(far, colliders, D.lookout, 'z');
  // the works' floor is concrete, on concrete piles
  const W = D.works;
  const wx = (W.minX + W.maxX) / 2;
  const wz = (W.minZ + W.maxZ) / 2;
  far.stone.box(W.maxX - W.minX, 0.42, W.maxZ - W.minZ, wx, -0.2, wz, C.concrete);
  colliders.push(boxCollider(wx, -0.4, wz, W.maxX - W.minX, 0.8, W.maxZ - W.minZ));
  for (const x of [W.minX + 0.5, wx, W.maxX - 0.5]) for (const z of [W.minZ + 0.5, wz, W.maxZ - 0.5]) far.stone.cyl(0.24, 0.24, 2.4, x, -2.8, z, C.concreteDark, 8);

  for (const run of openEdges()) rail(near, colliders, run);
  shed(b, colliders);
  works(b);
  shelter(b, colliders);
  lookout(b, colliders);
  plan(b);
  for (const [x, z, yaw] of LAMPS) lampPost(far, colliders, posts, x, z, yaw);
  // the shelter's lamp, and the outer two floodlights of the hide, which light the bank
  const roof = DECKS.shelter;
  posts.push(new THREE.Vector3((roof.minX + roof.maxX) / 2, 3.1, (roof.minZ + roof.maxZ) / 2));
  for (const i of [0, 2]) posts.push(new THREE.Vector3(...FLOODS[i]));
  hallChallengePost(near.paint, colliders, CHALLENGE);
}
