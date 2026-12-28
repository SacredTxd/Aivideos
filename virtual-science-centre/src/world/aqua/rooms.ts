// The rooms: walls, floors, ceilings, the tunnel, the whale hall, rails, signs and seats. Everything that never moves
// goes into the hall's shared batches; what the glass and the water look like is in tanks.ts.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { Batch } from '../campus/base/kit';
import type { Batches, Plates } from '../hall';
import { BACK_WINDOWS, CEILING, COLUMNS, DANGER, DANGER_CELLS, GALLERY, HALL, HIGH_CEILING, JELLY_TANK, LIFE, LOBBY, MOUTH, NIGHT_CORNER, NIGHT_DOOR, OCEAN, OCEAN_WINDOW, REEF, SCALE_LINE, SEAHORSES, STAFF_DOOR, TANK_HEALTH, TUNNEL, WHALE } from './layout';
import { drawPoster, type PosterId } from './posters';
import { animalSign, board, edgeOfLand, metre, way, words } from './signs';
import { bySpecies, type SpeciesId } from './species';
import { cut } from './tanks';
import { SPRING, TUNNEL_LENGTH, tunnelAt } from './tunnel.model';

export const COLOURS = { wall: 0x1a5a6e, deepWall: 0x0f3546, ceiling: 0x0b2a38, floor: 0x3f6471, trim: 0xcfe9ee, wood: 0xc89a62, steel: 0xaebcc2, dark: 0x16262e } as const;

export interface Hole {
  from: number;
  to: number;
  bottom: number;
  top: number;
  /** a pane the student cannot pass, though light does */
  glass?: boolean;
}

export interface Kit {
  /** the museum's shared materials, indoors (they cast no shadow) */
  b: Batches;
  /** strips and lamps that shine by day and by night */
  glow: Batch;
  colliders: THREE.BufferGeometry[];
}

/** A wall along x (at z) or along z (at x), with holes. The colliders follow. */
export function wall(k: Kit, along: 'x' | 'z', at: number, from: number, to: number, y0: number, y1: number, thick: number, colour: number, holes: Hole[] = [], batch: Batch = k.b.paint): void {
  for (const [u0, u1, v0, v1] of cut(from, to, y0, y1, holes)) {
    const [w, u, h, y] = [u1 - u0, (u0 + u1) / 2, v1 - v0, (v0 + v1) / 2];
    const size: [number, number, number] = along === 'x' ? [w, h, thick] : [thick, h, w];
    const pos: [number, number, number] = along === 'x' ? [u, y, at] : [at, y, u];
    batch.box(...size, ...pos, colour);
    k.colliders.push(boxCollider(...pos, ...size));
  }
  for (const h of holes) if (h.glass) {
    const [w, u, t, y] = [h.to - h.from, (h.from + h.to) / 2, h.top - h.bottom, (h.top + h.bottom) / 2];
    k.colliders.push(along === 'x' ? boxCollider(u, y, at, w, t, Math.min(thick, 0.16)) : boxCollider(at, y, u, Math.min(thick, 0.16), t, w));
  }
}

/** A floor or ceiling slab over a rectangle: its top (or underside) at y. */
function slab(k: Kit, batch: Batch, x0: number, x1: number, z0: number, z1: number, y: number, thick: number, colour: number, solid = true): void {
  batch.box(x1 - x0, thick, z1 - z0, (x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2, colour);
  if (solid) k.colliders.push(boxCollider((x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2, x1 - x0, thick, z1 - z0));
}

/** A strip of light along a wavy line on a ceiling. */
function ribbon(glow: Batch, x0: number, x1: number, z: number, y: number, amp: number, waves: number, phase: number, colour: number, alongZ = false, wide = 0.07): void {
  const n = Math.max(6, Math.round((x1 - x0) / 0.7));
  const at = (i: number): [number, number] => {
    const u = x0 + ((x1 - x0) * i) / n;
    return [u, z + amp * Math.sin((i / n) * Math.PI * 2 * waves + phase)];
  };
  for (let i = 0; i < n; i++) {
    const [[a, b], [c, d]] = [at(i), at(i + 1)];
    const len = Math.hypot(c - a, d - b) + 0.03;
    const yaw = -Math.atan2(d - b, c - a);
    if (alongZ) glow.box(len, 0.03, wide, (b + d) / 2, y, (a + c) / 2, colour, Math.atan2(a - c, d - b));
    else glow.box(len, 0.03, wide, (a + c) / 2, y, (b + d) / 2, colour, yaw);
  }
}

/* ---------------------------------------------------------------- the tunnel */

const p0 = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
/** Sweep an open line of points (to the right of the way down, and up from the floor) along the tunnel. The skin faces to the right of the line as it is given, for somebody who looks down the tunnel. */
export function sweep(profile: [number, number][], from = 0, to = TUNNEL_LENGTH, step = 0.8): THREE.BufferGeometry {
  const n = Math.max(1, Math.ceil((to - from) / step));
  const m = profile.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n;
    tunnelAt(s, p0);
    let v = 0;
    profile.forEach(([off, up], j) => {
      pos.push(p0.x - p0.dz * off, p0.y + up, p0.z + p0.dx * off);
      if (j) v += Math.hypot(off - profile[j - 1][0], up - profile[j - 1][1]);
      uv.push(s, v);
      if (i < n && j < m - 1) {
        const [a, b, c, d] = [i * m + j, i * m + j + 1, (i + 1) * m + j, (i + 1) * m + j + 1];
        idx.push(a, c, b, b, c, d);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The arch from its right foot over the top to its left foot, r from the middle. */
export function arch(r: number, segments = 14, foot = 0): [number, number][] {
  const out: [number, number][] = [[r, foot]];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI;
    out.push([Math.cos(a) * r, SPRING + Math.sin(a) * r]);
  }
  out.push([-r, foot]);
  return out;
}

/** The glass of the tunnel, its skin facing the water. */
export const tunnelGlass = (): THREE.BufferGeometry => sweep(arch(TUNNEL.half + 0.06));

/** What of the tunnel stands in the water: hoops, the underside of the ramp and its columns. For the ocean tank's own batch. */
export function tunnelInWater(b: Batch): void {
  const H = TUNNEL.half;
  b.add(sweep([[H + 0.16, 0.02], [H + 0.16, -0.38], [-H - 0.16, -0.38], [-H - 0.16, 0.02]].reverse() as [number, number][]), 0x5f7a86, 'keep');
  const ribs = Math.round(TUNNEL_LENGTH / 2.9);
  for (let i = 1; i < ribs; i++) {
    const s = (TUNNEL_LENGTH * i) / ribs;
    b.add(sweep(arch(H + 0.17, 14, -0.1), s - 0.07, s + 0.07, 1), 0x9db4bd, 'keep');
    for (const d of [-0.07, 0.07]) {
      // the hoop's two faces
      const outer = sweep(arch(H + 0.17, 14, -0.1), s + d, s + d + 0.001, 1);
      const inner = sweep(arch(H + 0.07, 14, -0.1), s + d, s + d + 0.001, 1);
      const g = new THREE.BufferGeometry();
      const [o, q] = [outer.attributes.position, inner.attributes.position];
      const m = 17;
      const pos: number[] = [];
      const idx: number[] = [];
      for (let j = 0; j < m; j++) pos.push(o.getX(j), o.getY(j), o.getZ(j), q.getX(j), q.getY(j), q.getZ(j));
      for (let j = 0; j < m - 1; j++) {
        const [a, e, c, f] = [j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 3];
        if (d < 0) idx.push(a, e, c, c, e, f);
        else idx.push(a, c, e, c, f, e);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m * 4), 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      b.add(g, 0x8aa2ac, 'keep');
    }
    if (i % 2 === 0) {
      tunnelAt(s, p0);
      const top = p0.y - 0.38;
      for (const off of [-1.2, 1.2]) b.cyl(0.2, 0.26, top - OCEAN.floor, p0.x - p0.dz * off, OCEAN.floor, p0.z + p0.dx * off, 0x6d8791, 9);
    }
  }
}

/** A plate with the tunnel's arch cut out of it, standing across the way at an end of the tunnel. */
function portal(b: Batch, x: number, y: number, z: number, thick: number, colour: number): void {
  const H = TUNNEL.half;
  const shape = new THREE.Shape([new THREE.Vector2(-H - 0.55, -0.02), new THREE.Vector2(H + 0.55, -0.02), new THREE.Vector2(H + 0.55, TUNNEL.crown + 0.5), new THREE.Vector2(-H - 0.55, TUNNEL.crown + 0.5)]);
  const hole = new THREE.Path();
  hole.moveTo(-H, -0.02);
  hole.lineTo(-H, SPRING);
  hole.absarc(0, SPRING, H, Math.PI, 0, true);
  hole.lineTo(H, -0.02);
  hole.lineTo(-H, -0.02);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 18 });
  g.rotateY(Math.PI / 2).translate(x, y, z);
  b.add(g, colour);
}

/* ---------------------------------------------------------------- the rooms on the quay's level */

/** where each animal's sign stands: the sign's middle, and the way a reader faces */
export interface SignSpot {
  id: SpeciesId;
  at: [number, number, number];
  /** the way the sign faces */
  yaw: number;
}
export const SIGNS: SignSpot[] = [
  ...([['blue-tang', 59.3], ['clownfish', 61.3], ['angelfish', 63.7], ['parrotfish', 65.6], ['moray', 67.6], ['turtle', 69.9], ['garden-eel', 72.4]] as [SpeciesId, number][]).map(([id, z]) => ({ id, at: [-57.55, 0.98, z] as [number, number, number], yaw: -Math.PI / 2 })),
  ...([['trevally', 61.6], ['blacktip', 64.5], ['whale-shark', 67.5], ['manta', 70.5], ['hammerhead', 73.4]] as [SpeciesId, number][]).map(([id, z]) => ({ id, at: [-63.45, 0.98, z] as [number, number, number], yaw: Math.PI / 2 })),
  { id: 'seahorse', at: [-56.75, 0.78, 77.5], yaw: -Math.PI / 2 },
  { id: 'moon-jelly', at: [-49.3, 0.98, 81.6], yaw: -Math.PI / 2 },
  { id: 'crystal-jelly', at: [-49.9, 0.98, 87.35], yaw: Math.PI },
  ...(['box-jelly', 'blue-ringed', 'stonefish'] as SpeciesId[]).map((id, i) => ({ id, at: [DANGER.minX - 0.26, 0.74, (DANGER_CELLS[i].from + DANGER_CELLS[i].to) / 2] as [number, number, number], yaw: -Math.PI / 2 })),
  { id: 'humpback', at: [-90.5, WHALE.floor + 0.98, 62.6], yaw: Math.PI / 2 },
  { id: 'blue-whale', at: [-90.5, WHALE.floor + 0.98, 70.6], yaw: Math.PI / 2 },
];
/** the button that sends a current through the crystal jellies' tank */
export const STIR = { x: -47.2, y: 0.98, z: 87.35 } as const;
/** the posters: the middle of each, and the way it faces */
export const POSTER_SPOTS: { id: PosterId; x: number; y: number; z: number; yaw: number }[] = [
  { id: 'fin', x: LOBBY.minX + 0.05, y: 2.45, z: 53.4, yaw: Math.PI / 2 },
  { id: 'web', x: LOBBY.minX + 0.05, y: 2.45, z: 49.3, yaw: Math.PI / 2 },
  { id: 'threats', x: LOBBY.maxX - 0.05, y: 2.45, z: 49.4, yaw: -Math.PI / 2 },
  { id: 'class', x: LOBBY.maxX - 0.05, y: 2.45, z: 53.4, yaw: -Math.PI / 2 },
];
export const POSTER_SIZE = { w: 2.6, h: 3.4 } as const;

/** One sign on a post or a rail, tipped back so that it is read from above. */
function sign(k: Kit, plates: Plates, s: SignSpot, post: boolean): void {
  const [x, y, z] = s.at;
  const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
  const tip = -0.95;
  k.b.paint.add(place(new THREE.BoxGeometry(0.7, 0.03, 0.47).rotateX(0.62), x, y, z, 0, s.yaw, 0), COLOURS.trim);
  plates.add(0.64, 0.42, [x + sin * 0.012, y + 0.024, z + cos * 0.012], animalSign(bySpecies(s.id)), { rx: tip, ry: s.yaw, px: 620 });
  if (post) {
    k.b.steel.cyl(0.035, 0.05, y - (y > 0 ? 0 : WHALE.floor), x, y > 0 ? 0 : WHALE.floor, z, COLOURS.steel, 8);
    k.colliders.push(cylinderCollider(x, z, 0.2, 1.05, y > 0 ? 0 : WHALE.floor));
  }
}

function rail(k: Kit, x: number, z0: number, z1: number, y: number): void {
  k.b.timber.box(0.09, 0.06, z1 - z0, x, y + 0.9, (z0 + z1) / 2, COLOURS.wood, 0, 'turn');
  const n = Math.round((z1 - z0) / 1.6);
  for (let i = 0; i <= n; i++) k.b.steel.cyl(0.022, 0.022, 0.9, x, y, z0 + ((z1 - z0) * i) / n, COLOURS.steel, 6);
  k.b.steel.box(0.02, 0.02, z1 - z0, x, y + 0.45, (z0 + z1) / 2, COLOURS.steel);
  k.colliders.push(boxCollider(x, y + 0.5, (z0 + z1) / 2, 0.12, 1, z1 - z0));
}

export function bench(k: Kit, x: number, z: number, yaw: number, y = 0, long = 2.2): void {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const put = (g: THREE.BufferGeometry, batch: Batch, colour: number): void => void batch.add(g.applyMatrix4(m), colour);
  put(place(new THREE.BoxGeometry(long, 0.09, 0.5), 0, 0.43, 0), k.b.timber, COLOURS.wood);
  for (const s of [-1, 1]) put(place(new THREE.BoxGeometry(0.1, 0.39, 0.42), s * (long / 2 - 0.25), 0.195, 0), k.b.paint, COLOURS.trim);
  k.colliders.push(boxCollider(x, y + 0.25, z, long, 0.5, 0.5, yaw));
}

/** where the campus's quay wall stands proud of the ground: 0.25 m high, from x -57.45 to -56.75 */
export const EDGE = { x0: -58.9, a: -57.62, b: -56.58, x1: -55.3, top: 0.28 };
/**
 * The edge of the land. The quay wall stands a kerb's height proud, and the hall stands across it: a low crossing goes
 * over it, with a slope of about one in five on each side. West of it there is only sea under the floor.
 */
export function crossing(batch: Batch, colliders: THREE.BufferGeometry[], z0: number, z1: number, colour: number, lines: Batch, line: number): void {
  const E = EDGE;
  const shape = new THREE.Shape([new THREE.Vector2(E.x0, 0), new THREE.Vector2(E.x1, 0), new THREE.Vector2(E.b, E.top), new THREE.Vector2(E.a, E.top)]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
  colliders.push(g.clone());
  batch.add(g, colour);
  for (const x of [E.a, E.b]) lines.box(0.05, 0.012, z1 - z0, x, E.top + 0.003, (z0 + z1) / 2, line);
}

/** The lobby, the gallery, the night corner and the walls of the life-support room. Their signs go on `signs`, the posters on `posters`. */
export function buildRooms(k: Kit, signs: Plates, posters: Plates): void {
  const { b, glow } = k;
  const C = COLOURS;
  const [L, G, F, N] = [LOBBY, GALLERY, LIFE, NIGHT_CORNER];

  /* floors: pale blue-grey slabs; west of the quay edge there is no land under them */
  const floor = (a: { minX: number; maxX: number; minZ: number; maxZ: number }, colour: number): void => slab(k, b.slabs, a.minX, a.maxX, a.minZ, a.maxZ, 0.01, 0.3, colour);
  floor({ minX: L.minX - 0.3, maxX: L.maxX + 0.2, minZ: HALL.minZ, maxZ: 57.2 }, C.floor);
  floor({ minX: G.minX - 0.3, maxX: G.maxX + 0.3, minZ: 57.2, maxZ: G.maxZ + 0.2 }, 0x35545f);
  floor({ minX: F.minX - 0.2, maxX: F.maxX + 0.2, minZ: 57.2, maxZ: 75.65 }, 0x7d8d92);
  floor({ minX: G.maxX + 0.3, maxX: N.maxX + 0.2, minZ: 75.65, maxZ: N.maxZ + 0.2 }, 0x26424e);
  crossing(b.slabs, k.colliders, HALL.minZ + 0.3, 57, 0x47707c, glow, 0x7fe0f2);
  for (const z of [48.4, 55.4]) signs.add(0.9, 2.1, [(EDGE.a + EDGE.b) / 2, EDGE.top + 0.012, z], edgeOfLand(), { rx: -Math.PI / 2, px: 200 });
  // along the reef tank the same edge is a step for small visitors to stand on
  b.timber.box(1.05, 0.28, 18, -57.05, 0.14, 66.3, 0xb98d55);
  glow.box(0.02, 0.03, 17.8, -57.585, 0.2, 66.3, 0x3f9fc4);
  const wedge = new THREE.Shape([new THREE.Vector2(-58.3, 0), new THREE.Vector2(-56.5, 0), new THREE.Vector2(-56.5, 0.28), new THREE.Vector2(-57.55, 0.28)]);
  k.colliders.push(new THREE.ExtrudeGeometry(wedge, { depth: 18.4, bevelEnabled: false }).translate(0, 0, 57.1));

  /* ceilings */
  const lid = (x0: number, x1: number, z0: number, z1: number, y: number): void => slab(k, b.paint, x0, x1, z0, z1, y + 0.2, 0.2, C.ceiling);
  lid(L.minX - 0.3, L.maxX + 0.2, HALL.minZ + 0.3, 57.2, CEILING);
  lid(G.minX - 0.3, G.maxX + 0.2, 57.2, G.maxZ + 0.2, CEILING);
  lid(G.maxX + 0.2, F.maxX + 0.2, 57.2, 75.65, HIGH_CEILING);
  lid(G.maxX + 0.2, N.maxX + 0.2, 75.65, N.maxZ + 0.2, 5.2);

  /* the outer walls, inside */
  wall(k, 'x', 46.4, L.minX, L.maxX, 0, CEILING, 0.2, C.wall, [{ from: HALL.door.from, to: HALL.door.to, bottom: 0, top: HALL.door.height }]);
  wall(k, 'z', -40.4, 46.5, 57.2, 0, CEILING, 0.2, C.wall);
  wall(k, 'z', -40.4, 57.2, 75.65, 0, HIGH_CEILING, 0.2, 0xb9c9cc);
  wall(k, 'z', -40.4, 75.65, 89.4, 0, 5.2, 0.2, 0x0b2230);
  wall(k, 'x', 89.35, G.minX, G.maxX + 0.2, 0, CEILING, 0.1, C.deepWall);
  // towards the ocean tank: its long window and the way into the tunnel
  const T = TUNNEL;
  wall(k, 'z', -64.75, 46.5, 57.2, 0, CEILING, 0.48, C.wall);
  wall(k, 'z', -64.75, 57.2, 89.4, 0, CEILING, 0.48, C.deepWall, [
    { ...OCEAN_WINDOW, glass: true },
    { from: T.startZ - T.half, to: T.startZ + T.half, bottom: 0, top: T.crown },
  ]);
  portal(b.paint, -64.52, 0, T.startZ, 0.14, C.trim);
  // between the lobby and the rooms south of it
  wall(k, 'x', 57.2, L.minX, REEF.minX - 0.3, 0, CEILING, 0.4, C.wall, [{ from: MOUTH.from, to: MOUTH.to, bottom: 0, top: 4.3 }]);
  wall(k, 'x', 57.2, REEF.minX - 0.3, F.minX, 0, HIGH_CEILING, 0.37, C.wall, [{ from: REEF.minX, to: REEF.maxX, bottom: 0.3, top: REEF.glassTop, glass: true }]);
  wall(k, 'x', 57.2, F.minX, F.maxX, 0, HIGH_CEILING, 0.4, C.wall, [{ from: STAFF_DOOR.from, to: STAFF_DOOR.to, bottom: 0, top: STAFF_DOOR.height }]);
  // the reef tank's long window, the seahorses, and the way into the night corner
  const E = -56.35;
  wall(k, 'z', E, 57.4, 75.4, 0, HIGH_CEILING, 0.27, C.deepWall, [{ from: REEF.minZ, to: REEF.maxZ, bottom: 0.3, top: REEF.glassTop, glass: true }]);
  wall(k, 'z', -56.25, 75.4, 89.4, 0, CEILING, 0.5, C.deepWall, [
    { from: SEAHORSES.minZ - 0.02, to: SEAHORSES.maxZ + 0.02, bottom: SEAHORSES.bottom - 0.02, top: SEAHORSES.top + 0.02, glass: true },
    { from: NIGHT_DOOR.from, to: NIGHT_DOOR.to, bottom: 0, top: NIGHT_DOOR.height },
  ]);
  // (the back of the seahorses' tank shows in the night corner as a plain box)
  b.paint.box(0.24, 1.6, 2.7, -55.75, 1.65, 77.5, 0x0b2230);
  // the reef tank's back wall: solid to the rim, open above it to the life-support room
  wall(k, 'z', -49.985, 57.4, 75.4, 0, 4.85, 0.37, 0x9fb2b6, BACK_WINDOWS.map((w) => ({ ...w, bottom: 1.05, top: 3, glass: true })));
  // between them and the night corner
  wall(k, 'x', 75.65, G.maxX + 0.2, F.maxX + 0.1, 0, HIGH_CEILING, 0.5, 0xb9c9cc);
  b.paint.box(15.7, 5.2, 0.04, -48.25, 2.6, 75.92, 0x0b2230);
  // the jellies' wall, with their tank in it
  const J = JELLY_TANK;
  wall(k, 'x', J.minZ - 0.06, N.minX, N.maxX, 0, 5.2, 0.12, 0x0b2230, [{ from: J.minX, to: J.maxX, bottom: J.bottom, top: J.top, glass: true }]);

  /* edges: frames round the windows, skirting lights */
  const frame = (along: 'x' | 'z', at: number, h: Hole, colour: number, t = 0.09, d = 0.1): void => {
    const [w, u] = [h.to - h.from, (h.from + h.to) / 2];
    for (const y of [h.bottom - t / 2, h.top + t / 2]) b.steel.box(along === 'x' ? w + 2 * t : d, t, along === 'x' ? d : w + 2 * t, along === 'x' ? u : at, y, along === 'x' ? at : u, colour);
    for (const v of [h.from - t / 2, h.to + t / 2]) b.steel.box(along === 'x' ? t : d, h.top - h.bottom, along === 'x' ? d : t, along === 'x' ? v : at, (h.top + h.bottom) / 2, along === 'x' ? at : v, colour);
  };
  frame('z', -64.5, OCEAN_WINDOW, C.steel);
  frame('z', -56.52, { from: REEF.minZ, to: REEF.maxZ, bottom: 0.3, top: REEF.glassTop }, C.steel);
  frame('x', 56.98, { from: REEF.minX, to: REEF.maxX, bottom: 0.3, top: REEF.glassTop }, C.steel);
  frame('z', -56.52, { from: SEAHORSES.minZ, to: SEAHORSES.maxZ, bottom: SEAHORSES.bottom, top: SEAHORSES.top }, C.wood, 0.11);
  frame('x', J.minZ - 0.13, { from: J.minX, to: J.maxX, bottom: J.bottom, top: J.top }, 0x31505e);
  for (const w of BACK_WINDOWS) frame('z', -49.78, { ...w, bottom: 1.05, top: 3 }, 0x3a4a50, 0.1);
  // the joints of the long windows
  for (const z of [63.35, 69.35]) b.steel.box(0.05, REEF.glassTop - 0.3, 0.04, -56.26, (REEF.glassTop + 0.3) / 2, z, 0x274550);
  for (const z of [65, 70]) b.steel.box(0.05, OCEAN_WINDOW.top - OCEAN_WINDOW.bottom, 0.04, -64.94, (OCEAN_WINDOW.top + OCEAN_WINDOW.bottom) / 2, z, 0x274550);
  // the opening into the gallery and the staff door: a pale frame each
  const jamb = (x0: number, x1: number, z: number, h: number, colour: number, d = 0.5): void => {
    for (const x of [x0, x1]) b.paint.box(0.12, h, d, x, h / 2, z, colour);
    b.paint.box(x1 - x0 + 0.12, 0.12, d, (x0 + x1) / 2, h + 0.06, z, colour);
  };
  jamb(MOUTH.from + 0.06, MOUTH.to, 57.2, 4.3, C.trim);
  jamb(STAFF_DOOR.from, STAFF_DOOR.to, 57.2, STAFF_DOOR.height, 0xffc857);
  // the staff door itself, folded back against the lobby wall
  b.paint.box(1.05, 2.5, 0.06, STAFF_DOOR.to + 0.6, 1.26, 56.9, 0x2b7f97);
  b.steel.box(0.16, 0.03, 0.06, STAFF_DOOR.to + 0.98, 1.1, 56.84, C.steel);
  for (const z of [NIGHT_DOOR.from, NIGHT_DOOR.to]) b.paint.box(0.56, NIGHT_DOOR.height, 0.1, -56.25, NIGHT_DOOR.height / 2, z, 0x31505e);

  const cyan = 0x74dcff;
  for (const [x, y, z, w, d] of [
    [L.minX + 0.03, 0.12, 51.8, 0.03, 10.4], [L.maxX - 0.03, 0.12, 51.8, 0.03, 10.4],
    [G.minX + 0.03, 0.12, 69.6, 0.03, 23], [G.maxX - 0.03, 0.12, 66.4, 0.03, 18], [N.maxX - 0.03, 0.1, 82, 0.03, 12],
  ]) glow.box(w, 0.04, d, x, y, z, cyan);

  /* ceiling lights: ribbons that wave like the surface of water */
  for (let i = 0; i < 7; i++) ribbon(glow, L.minX + 0.7, L.maxX - 0.7, 47.6 + i * 1.45, CEILING - 0.05, 0.42, 1.6, i * 0.55, i % 2 ? 0x8fe4ff : 0xd8f6ff);
  for (let i = 0; i < 3; i++) ribbon(glow, 59, G.maxZ - 1, -62.4 + i * 1.9, CEILING - 0.05, 0.38, 2.4, i * 0.7, 0x3aa0d8, true, 0.05);
  // work lights in the life-support room, and the big lamps over the reef tank's open water
  for (const z of [60.5, 66.2, 71.9]) for (const x of [-47.6, -43.8]) {
    glow.box(0.22, 0.05, 2.6, x, HIGH_CEILING - 0.28, z, 0xf4fbff);
    b.steel.box(0.34, 0.12, 2.8, x, HIGH_CEILING - 0.19, z, 0x55666e);
  }
  for (const z of [60, 63.4, 66.8, 70.2, 73.4]) {
    b.steel.cyl(0.34, 0.2, 0.34, -53.2, HIGH_CEILING - 0.75, z, 0x2f3b41, 14);
    b.steel.cyl(0.02, 0.02, 0.4, -53.2, HIGH_CEILING - 0.42, z, 0x2f3b41, 6);
    glow.add(new THREE.CircleGeometry(0.31, 16).rotateX(Math.PI / 2).translate(-53.2, HIGH_CEILING - 0.755, z), 0xfff3d8);
  }
  // small spots over the posters
  for (const p of POSTER_SPOTS) {
    const s = Math.sin(p.yaw);
    b.steel.beam([p.x, 4.6, p.z], [p.x + s * 0.7, 4.75, p.z], 0.04, 0x2f3b41);
    b.steel.box(0.12, 0.1, 1.7, p.x + s * 0.72, 4.75, p.z, 0x2f3b41);
    glow.box(0.08, 0.02, 1.6, p.x + s * 0.72, 4.69, p.z, 0xfff0d0);
  }

  /* posters */
  for (const p of POSTER_SPOTS) {
    const s = Math.sin(p.yaw);
    b.timber.box(0.06, POSTER_SIZE.h + 0.16, POSTER_SIZE.w + 0.16, p.x - s * 0.01, p.y, p.z, COLOURS.wood);
    posters.add(POSTER_SIZE.w, POSTER_SIZE.h, [p.x + s * 0.035, p.y, p.z], (c, w, h) => drawPoster(p.id, c, w, h), { ry: p.yaw, px: 300 });
  }

  /* what is written where */
  signs.add(4.6, 0.62, [-62.25, 4.95, 56.98], way('Reef, tunnel and whale hall', 'up'), { ry: Math.PI, px: 200 });
  signs.add(2.5, 0.42, [-44.5, 3.05, 56.98], way('Life support', 'up'), { ry: Math.PI, px: 260 });
  signs.add(5.4, 0.7, [-53.2, 5.3, 56.98], words('The reef tank'), { ry: Math.PI, px: 160 });
  signs.add(6.4, 0.72, [-56.52, 5.3, 66.4], words('The reef'), { ry: -Math.PI / 2, px: 140 });
  signs.add(8.6, 0.72, [-64.49, 5.3, 67.5], words('The open ocean'), { ry: Math.PI / 2, px: 140 });
  signs.add(4.2, 0.5, [-64.36, 4.6, T.startZ], way('Tunnel to the whale hall', 'up'), { ry: Math.PI / 2, px: 220 });
  signs.add(3.8, 0.5, [-56.52, 3.62, 81.5], way('Jellyfish in the dark', 'up'), { ry: -Math.PI / 2, px: 220 });
  signs.add(2.9, 2, [-60.4, 2.4, 89.28], board('Too big for any tank', ['No whales are kept in this centre. At the end of the tunnel a window looks out into the open sea, where they are free to come and go.']), { ry: Math.PI, px: 300 });
  signs.add(3, 1.9, [-40.52, 2.2, 81.4], board('What makes a jellyfish glow?', ['The moon jellies here make no light. They are clear, and our lamps shine through them.', 'The crystal jelly is different. When it is disturbed, a chemical reaction in its rim gives out light. This is called bioluminescence.'], { paper: '#04141f' }), { ry: -Math.PI / 2, px: 330 });

  /* rails and signs */
  rail(k, -57.55, 58.4, 74.2, 0);
  rail(k, -63.45, 60, 75, 0);
  for (const s of SIGNS) if (s.at[1] > 0) sign(k, signs, s, s.id === 'moon-jelly' || s.id === 'crystal-jelly');
  // the seahorses' sign hangs under their window
  b.paint.box(0.4, 0.05, 0.75, -56.62, 0.66, 77.5, COLOURS.trim);

  /* the jellies' columns: a foot, a cap, and a ring to lean on */
  for (const [x, z] of COLUMNS.at) {
    b.paint.cyl(COLUMNS.r + 0.09, COLUMNS.r + 0.16, COLUMNS.bottom, x, 0, z, 0x12303f, 30);
    b.paint.cyl(COLUMNS.r + 0.09, COLUMNS.r + 0.09, 5.2 - COLUMNS.top, x, COLUMNS.top, z, 0x12303f, 30);
    k.colliders.push(cylinderCollider(x, z, COLUMNS.r + 0.14, 4.6));
  }
  dangerTank(k, signs);
  // the button for the current
  b.steel.cyl(0.05, 0.07, 0.92, STIR.x, 0, STIR.z, C.steel, 8);
  b.paint.cyl(0.17, 0.2, 0.08, STIR.x, 0.9, STIR.z, C.trim, 18);
  b.paint.cyl(0.1, 0.11, 0.05, STIR.x, 0.98, STIR.z, 0x2ea86a, 16);
  signs.add(0.8, 0.24, [STIR.x, 0.62, STIR.z - 0.085], words('Send a gentle current', '#bfffe0'), { ry: Math.PI, px: 420 });
  k.colliders.push(cylinderCollider(STIR.x, STIR.z, 0.2, 1));

  /* seats */
  bench(k, -60.5, 63.4, Math.PI / 2, 0, 2.6);
  bench(k, -60.5, 71, Math.PI / 2, 0, 2.6);
  // (clear of the way from the front door to the reef window)
  bench(k, -44.2, 47.4, 0, 0, 2.6);
  // a round welcome desk with a model of a wave
  b.paint.cyl(0.95, 0.85, 0.95, -45.2, 0, 50.6, 0x2b7f97, 26);
  b.timber.cyl(1.05, 1.05, 0.06, -45.2, 0.95, 50.6, COLOURS.wood, 26);
  k.colliders.push(cylinderCollider(-45.2, 50.6, 1.05, 1.1));
  signs.add(1.3, 0.62, [-45.2, 1.36, 50.6], board('Welcome', ['Posters on both sides. Animals straight on.']), { px: 420, ry: Math.PI, rx: 0 });
  b.paint.box(1.36, 0.68, 0.04, -45.2, 1.36, 50.63, COLOURS.trim);
}

/** The cabinet round the tank of dangerous animals, and the board over it. */
function dangerTank(k: Kit, signs: Plates): void {
  const { b, glow } = k;
  const D = DANGER;
  const [case_, edge] = [0x12303f, 0xffc857];
  const [front, back, mid] = [D.minX - 0.06, NIGHT_CORNER.maxX, (D.minZ + D.maxZ) / 2];
  const [deep, x, long] = [back - front, (front + back) / 2, D.maxZ - D.minZ];
  b.paint.box(deep, D.bottom, long, x, D.bottom / 2, mid, case_);
  b.paint.box(deep, 0.34, long, x, D.top + 0.17, mid, case_);
  const walls = [[D.minZ, DANGER_CELLS[0].from], [DANGER_CELLS[0].to, DANGER_CELLS[1].from], [DANGER_CELLS[1].to, DANGER_CELLS[2].from], [DANGER_CELLS[2].to, D.maxZ]];
  for (const [z0, z1] of walls) b.paint.box(deep, D.top - D.bottom, z1 - z0, x, (D.top + D.bottom) / 2, (z0 + z1) / 2, case_);
  for (const y of [D.bottom - 0.03, D.top + 0.03]) glow.box(0.02, 0.025, long, front - 0.008, y, mid, edge);
  k.colliders.push(boxCollider(x, 1.3, mid, deep, 2.6, long));
  // the brackets of the three signs
  for (const s of SIGNS) if (Math.abs(s.at[0] - (D.minX - 0.26)) < 0.01) b.steel.box(0.3, 0.03, 0.06, s.at[0] + 0.14, s.at[1] - 0.12, s.at[2], COLOURS.steel);
  signs.add(4.4, 1.7, [back - 0.02, 3.42, mid], board('Look, do not touch', ['On the shore, wear covered shoes, and do not touch an animal that you do not know. Keep away from every jellyfish, also from one that lies on the beach.', 'Stung by a jellyfish? Get out of the water and call 995. Flood the sting for at least 30 seconds, with sea water and with plain vinegar if there is some. Do not rub it. If vinegar makes it hurt more, use sea water only.', 'First aid as given by NParks, December 2026'], { paper: '#04141f', accent: '#ffc857' }), { ry: -Math.PI / 2, px: 330 });
}

/* ---------------------------------------------------------------- the ramp and the whale hall */

export function buildDeep(k: Kit, signs: Plates): void {
  const { b, glow } = k;
  const C = COLOURS;
  const [T, W, H] = [TUNNEL, WHALE, TUNNEL.half];

  /* the ramp: a dark floor, a lit edge each side; what stops the student (and the camera) is the glass itself */
  b.slabs.add(sweep([[-H, 0.012], [H, 0.012]].reverse() as [number, number][], 0, TUNNEL_LENGTH, 0.7), 0x3b5a66);
  for (const s of [-1, 1]) {
    b.paint.add(sweep(s < 0 ? [[-H, 0.12], [-H + 0.14, 0.12], [-H + 0.14, 0]].reverse() as [number, number][] : [[H - 0.14, 0], [H - 0.14, 0.12], [H, 0.12]].reverse() as [number, number][]), 0x22404c);
    glow.add(sweep((s < 0 ? [[-H + 0.146, 0.1], [-H + 0.146, 0.055]] : [[H - 0.146, 0.055], [H - 0.146, 0.1]]).reverse() as [number, number][]), 0x74dcff, 'keep');
  }
  k.colliders.push(sweep([[-H - 0.2, 0], [H + 0.2, 0]].reverse() as [number, number][], -0.6, TUNNEL_LENGTH + 0.6, 0.7), sweep([[H - 0.02, -0.3], ...arch(H - 0.02, 8), [-H + 0.02, -0.3]], 0, TUNNEL_LENGTH, 0.8));

  /* the whale hall */
  const [y0, y1] = [W.floor, W.ceiling];
  slab(k, b.slabs, W.minX - 0.4, W.maxX + 0.56, W.minZ - 0.3, W.maxZ + 0.3, y0 + 0.01, 0.3, 0x4a6f7e);
  slab(k, b.paint, W.minX - 0.4, W.maxX + 0.56, W.minZ - 0.3, W.maxZ + 0.3, y1 + 0.2, 0.2, 0x07202c);
  wall(k, 'z', -81.72, W.minZ - 0.2, W.maxZ + 0.2, y0, y1, 0.56, C.deepWall, [{ from: T.endZ - H, to: T.endZ + H, bottom: y0, top: y0 + T.crown }]);
  portal(b.paint, -82.14, y0, T.endZ, 0.14, C.trim);
  wall(k, 'x', W.minZ - 0.15, W.minX - 0.3, W.maxX, y0, y1, 0.3, C.deepWall);
  wall(k, 'x', W.maxZ + 0.15, W.minX - 0.3, W.maxX, y0, y1, 0.3, C.deepWall);
  const V = W.window;
  wall(k, 'z', W.minX - 0.15, W.minZ - 0.2, W.maxZ + 0.2, y0, y1, 0.3, 0x0a2937, [{ ...V, glass: true }]);
  for (let z = V.from; z <= V.to + 0.01; z += 6) b.steel.box(0.16, V.top - V.bottom, z === V.from || z > V.to - 0.1 ? 0.2 : 0.1, W.minX - 0.12, (V.top + V.bottom) / 2, z, 0x2a4753);
  rail(k, W.minX + 1.05, 50, 84, y0);
  for (const s of SIGNS) if (s.at[1] < 0) sign(k, signs, s, false);
  // lights along the foot and the top of the walls: dim, so that the window is the brightest thing in the room
  for (const [x, y, z, w, d] of [[W.minX + 0.03, y0 + 0.1, 67, 0.03, 39], [W.maxX - 0.03, y0 + 0.1, 73.6, 0.03, 26], [W.maxX - 0.03, y1 - 0.12, 67, 0.03, 39.5]]) glow.box(w, 0.035, d, x, y, z, 0x2f86b8);

  /* the scale on the floor: a mark for each metre, a longer one every five, and the whale's outline beside it */
  const S = SCALE_LINE;
  b.paint.box(0.07, 0.012, S.length, S.x, y0 + 0.022, S.from + S.length / 2, 0xffd98a);
  for (let i = 0; i <= S.length; i++) {
    const long = i % 5 === 0 || i === S.length;
    b.paint.box(long ? 0.9 : 0.42, 0.012, 0.05, S.x, y0 + 0.022, S.from + i, 0xffd98a);
    if (long) signs.add(0.8, 0.6, [S.x + 1, y0 + 0.03, S.from + i], metre(i), { rx: -Math.PI / 2, ry: Math.PI, px: 160 });
  }
  signs.add(2.6, 1.5, [-82.03, y0 + 1.9, 66.4], board('How long is a blue whale?', ['The line on the floor is 27 m long, like the whale you may see outside. Walk along it and count your steps.']), { ry: -Math.PI / 2, px: 320 });
  signs.add(2.6, 1.75, [-82.03, y0 + 2, 71.4], board('No whales in tanks', ['We do not keep whales. Many whales travel thousands of kilometres every year, and no tank can give them that. Here we wait, and the sea decides who comes past.']), { ry: -Math.PI / 2, px: 320 });
  signs.add(2.6, 1.6, [-82.03, y0 + 1.95, 76.4], board('Who is singing?', ['Humpback whales sing. As far as scientists know, only the males do. The sound travels a long way under water.']), { ry: -Math.PI / 2, px: 320 });
  signs.add(2.9, 0.86, [-82.03, y0 + 1.3, 82.2], board('A clearer sea', ['Real sea water here is cloudier than this, and whales seldom come so close to a shore.'], { paper: '#0a2937', accent: '#ffd98a' }), { ry: -Math.PI / 2, px: 300 });
  for (const z of [54, 64.5, 75, 82.6]) bench(k, -84.6, z, Math.PI / 2, y0, 2.4);
}

/** the wall display's frame; its face is a picture that changes (see life.ts) */
export function healthFrame(k: Kit): void {
  const D = TANK_HEALTH;
  k.b.steel.box(D.w + 0.16, D.h + 0.16, 0.06, D.x, D.y, D.z + 0.035, 0x2a3a42);
}
