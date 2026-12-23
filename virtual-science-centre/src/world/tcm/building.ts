// The Chinese medicine hall's building and court: a white hall with dark timber columns, lattice panels in its
// open front, and two tiled roofs with swept-up ridges and a strip of glass between them. It is built into the
// campus's own batches, so it adds no draw calls to the lawn it stands on.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import { COURT, GARDEN_GATE, HALL, STAGE } from './layout';

export interface Fabric {
  stone: Batch;
  timber: Batch;
  steel: Batch;
  paint: Batch;
  glass: Batch;
  slabs: Batch;
  colliders: THREE.BufferGeometry[];
}

const PLASTER = 0xf3ede0;
const BRICK = 0x8d8f8d;
const LACQUER = 0x7a2f22;
const BEAM = 0x5b3423;
const LATTICE = 0x6b2d20;
const TILE = 0xb5653d;
const TILE_DARK = 0x9a5230;
const RIDGE = 0x5f6a62;
const FLOOR = 0xc98b67;
const COURT_PAVING = 0xf4dfc2;
const EDGE = 0x9b958a;
const RED = 0xc23a2b;
const GOLD = 0xd9ab45;
const BAMBOO = 0x7f9a4c;

const H = HALL;
/** the lines of the front's columns, along z */
const bays = [H.minZ + 0.1, H.door.from, H.door.to, H.maxZ - 0.1];
/** how far the roofs reach past the end walls */
const VERGE = 0.55;

/** The height of a roof's slope, `u` of the way from its ridge to an eave: steep under the ridge, flatter at the eave. */
const slope = (ridge: number, eave: number, u: number): number => ridge - (ridge - eave) * (1.38 * u - 0.38 * u * u);

type P = [number, number, number];

/** One side of a roof: a tiled skin with rounded rows of cover tiles running down it, and boards underneath. */
function side(k: Fabric, ridgeX: number, ridgeY: number, eaveX: number, eaveY: number): void {
  const z0 = H.minZ - VERGE;
  const z1 = H.maxZ + VERGE;
  const N = 6;
  const pts = Array.from({ length: N + 1 }, (_, i): [number, number] => [ridgeX + ((eaveX - ridgeX) * i) / N, slope(ridgeY, eaveY, i / N)]);
  const out = Math.sign(eaveX - ridgeX);
  const quad = (a: P, b: P, c: P, d: P): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals();
    return g;
  };
  // the skin above and the boards 0.09 m below it, each strip facing its own way
  for (let i = 0; i < N; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const top: [P, P, P, P] = [[ax, ay, z0], [ax, ay, z1], [bx, by, z1], [bx, by, z0]];
    const t = out > 0 ? top : ([...top].reverse() as typeof top);
    k.stone.add(quad(...t), TILE_DARK);
    const low = (p: P): P => [p[0], p[1] - 0.1, p[2]];
    k.timber.add(quad(low(t[3]), low(t[2]), low(t[1]), low(t[0])), 0x9c6f4c, 'turn');
    // the verges, closing the thickness at both ends
    for (const z of [z0, z1]) {
      const v: [P, P, P, P] = [[ax, ay + 0.03, z], [bx, by + 0.03, z], [bx, by - 0.13, z], [ax, ay - 0.13, z]];
      k.stone.add(quad(...((z === z0) === out > 0 ? v : ([...v].reverse() as typeof v))), RIDGE);
    }
  }
  // cover tiles: half-round rows, each a strip of three faces
  const rows = Math.round((z1 - z0) / 0.3);
  const pitch = (z1 - z0) / rows;
  const pos: number[] = [];
  const R = 0.075;
  const ring = [-1, -0.45, 0.45, 1].map((s) => [s * R, Math.sqrt(Math.max(0, 1 - s * s)) * R * 1.05] as const);
  const push = (...ps: P[]) => ps.forEach((p) => pos.push(...p));
  for (let r = 0; r < rows; r++) {
    const z = z0 + (r + 0.5) * pitch;
    for (let i = 0; i < N; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      for (let j = 0; j < 3; j++) {
        const [z2, y2] = ring[j];
        const [z3, y3] = ring[j + 1];
        const a: P = [ax, ay + y2, z + z2];
        const b: P = [ax, ay + y3, z + z3];
        const c: P = [bx, by + y3, z + z3];
        const d: P = [bx, by + y2, z + z2];
        if (out > 0) push(a, b, c, a, c, d);
        else push(d, c, b, d, b, a);
      }
    }
    // the round end tile at the eave
    const [ex, ey] = pts[N];
    const cap: P[] = ring.map(([dz, dy]): P => [ex + out * 0.012, ey + dy, z + dz]);
    if (out > 0) push(cap[0], cap[2], cap[1], cap[0], cap[3], cap[2]);
    else push(cap[0], cap[1], cap[2], cap[0], cap[2], cap[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  k.stone.add(g, TILE);
  // the eave board, and rafters showing under it
  k.timber.box(0.05, 0.16, z1 - z0, eaveX - out * 0.03, eaveY - 0.06, (z0 + z1) / 2, BEAM, 0, 'turn');
}

/** A ridge: a raised bar along the top, sweeping up at both ends. */
function ridge(k: Fabric, x: number, y: number): void {
  const z0 = H.minZ - VERGE;
  const z1 = H.maxZ + VERGE;
  const N = 14;
  const at = (i: number): P => {
    const u = (i / N) * 2 - 1;
    return [x, y + 0.13 + 0.5 * Math.abs(u) ** 5, z0 - 0.12 + ((z1 - z0 + 0.24) * i) / N];
  };
  for (let i = 0; i < N; i++) {
    k.stone.beam(at(i), at(i + 1), 0.2, RIDGE);
    const [a, b] = [at(i), at(i + 1)];
    k.stone.beam([a[0], a[1] + 0.13, a[2]], [b[0], b[1] + 0.13, b[2]], 0.09, TILE);
  }
}

/** An end wall's gable, following both slopes of a roof. */
function gable(r: (typeof H.roofs)[number], z: number): THREE.BufferGeometry {
  const x0 = Math.max(H.minX - H.wall / 2, r.back);
  const x1 = Math.min(H.maxX, r.front);
  const N = 6;
  const line: [number, number][] = [];
  for (let i = 0; i <= N; i++) line.push([r.back + ((r.ridge - r.back) * i) / N, slope(r.y, r.back_y, 1 - i / N) - 0.12]);
  for (let i = 1; i <= N; i++) line.push([r.ridge + ((r.front - r.ridge) * i) / N, slope(r.y, r.front_y, i / N) - 0.12]);
  const inside = line.filter(([x]) => x > x0 && x < x1);
  const yAt = (x: number): number => {
    for (let i = 1; i < line.length; i++) if (x <= line[i][0]) return line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * (x - line[i - 1][0])) / (line[i][0] - line[i - 1][0]);
    return line[line.length - 1][1];
  };
  const shape = new THREE.Shape();
  shape.moveTo(x0, H.height);
  shape.lineTo(x0, Math.max(H.height, yAt(x0)));
  for (const [x, y] of inside) shape.lineTo(x, Math.max(H.height, y));
  shape.lineTo(x1, Math.max(H.height, yAt(x1)));
  shape.lineTo(x1, H.height);
  const g = new THREE.ExtrudeGeometry(shape, { depth: H.wall, bevelEnabled: false });
  g.translate(0, 0, z - H.wall / 2);
  return g;
}

/** A lattice panel in the front, z from a to b: solid below, a grid of bars above; or, with `solid` off, only the grid. */
function lattice(k: Fabric, x: number, a: number, b: number, top: number, sill = 0.95, solid = true): void {
  const w = b - a;
  const mid = (a + b) / 2;
  if (solid) {
    k.timber.box(0.06, sill - 0.1, w, x, (sill + 0.1) / 2, mid, LATTICE, 0, 'turn');
    k.timber.box(0.09, sill - 0.34, w - 0.24, x, (sill + 0.1) / 2, mid, 0x8a3b2a, 0, 'turn');
  }
  for (const y of [sill, top]) k.timber.box(0.09, 0.08, w, x, y, mid, LATTICE, 0, 'turn');
  const foot = solid ? 0 : sill;
  for (const z of [a + 0.035, b - 0.035]) k.timber.box(0.09, top - foot, 0.07, x, (top + foot) / 2, z, LATTICE, 0, 'turn');
  const nz = Math.max(2, Math.round(w / 0.2));
  const ny = Math.max(2, Math.round((top - sill) / 0.2));
  for (let i = 1; i < nz; i++) k.timber.box(0.03, top - sill, 0.022, x, (top + sill) / 2, a + (w * i) / nz, LATTICE);
  for (let i = 1; i < ny; i++) k.timber.box(0.03, 0.022, w, x, sill + ((top - sill) * i) / ny, mid, LATTICE);
}

/** A clump of bamboo in a long planter. */
function bamboo(k: Fabric, x: number, z: number, long: number, turned: boolean, seed: number): void {
  const [w, d] = turned ? [0.5, long] : [long, 0.5];
  k.stone.box(w, 0.44, d, x, 0.22, z, 0x74706a);
  k.stone.box(w - 0.12, 0.06, d - 0.12, x, 0.44, z, 0x4b3a2c);
  k.colliders.push(boxCollider(x, 0.5, z, w, 1, d));
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) % 1000) / 1000;
  const n = Math.round(long * 4.5);
  for (let i = 0; i < n; i++) {
    const along = (i / (n - 1) - 0.5) * (long - 0.4);
    const px = x + (turned ? (r() - 0.5) * 0.24 : along);
    const pz = z + (turned ? along : (r() - 0.5) * 0.24);
    const h = 1.7 + r() * 0.9;
    const lean: P = [px + (r() - 0.5) * 0.3, 0.45 + h, pz + (r() - 0.5) * 0.3];
    k.timber.beam([px, 0.42, pz], lean, 0.034, BAMBOO);
    for (let j = 0; j < 14; j++) {
      const t = 0.36 + (j / 14) * 0.66;
      const a = r() * 6.28;
      const len = 0.2 + r() * 0.16;
      const g = new THREE.ConeGeometry(0.032, len, 3, 1);
      g.scale(1, 1, 0.2);
      g.rotateZ(1.9 + r() * 0.5);
      g.translate(-len * 0.45, 0, 0);
      g.rotateY(a);
      k.timber.add(place(g, px + (lean[0] - px) * t, 0.45 + h * t, pz + (lean[2] - pz) * t), [0x5e8a3a, 0x6f9b44, 0x4f7a34][j % 3]);
    }
  }
}

export function buildMedicineHall(k: Fabric): void {
  const flat = (minX: number, maxX: number, minZ: number, maxZ: number, y: number, colour: number) => {
    const g = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
    g.rotateX(-Math.PI / 2);
    k.slabs.add(place(g, (minX + maxX) / 2, y, (minZ + maxZ) / 2), colour);
  };
  const midZ = (H.minZ + H.maxZ) / 2;

  /* ---- floors: terracotta tiles in the hall and the porch, pale paving with a darker border in the court ---- */
  flat(H.minX, H.maxX, H.minZ, H.maxZ, 0.02, FLOOR);
  flat(H.maxX, COURT.minX, H.minZ - 0.3, H.maxZ + 0.3, 0.018, FLOOR);
  const C = COURT;
  flat(C.minX, C.maxX, C.minZ, C.maxZ, 0.014, COURT_PAVING);
  for (const [a, b, c, d] of [[C.minX, C.maxX, C.minZ, C.minZ + 0.35], [C.minX, C.maxX, C.maxZ - 0.35, C.maxZ], [C.maxX - 0.35, C.maxX, C.minZ + 0.35, C.maxZ - 0.35]] as const) flat(a, b, c, d, 0.02, EDGE);
  k.stone.box(0.16, 0.05, H.maxZ - H.minZ + 0.6, COURT.minX, 0.025, midZ, EDGE);
  // the threshold of the herb garden's back gate
  flat(GARDEN_GATE.from, GARDEN_GATE.to, C.minZ - 0.62, C.minZ + 0.01, 0.022, EDGE);

  /* ---- walls: three sides of white plaster on a grey brick foot ---- */
  const wall = (x: number, z: number, w: number, d: number) => {
    k.stone.box(w, H.height, d, x, H.height / 2, z, PLASTER);
    k.stone.box(w + 0.05, 0.75, d + 0.05, x, 0.375, z, BRICK);
    k.colliders.push(boxCollider(x, 1.8, z, w, 3.6, d));
  };
  const long = H.maxX - H.minX;
  wall(H.minX, midZ, H.wall, H.maxZ - H.minZ + H.wall);
  wall((H.minX + H.maxX) / 2, H.minZ, long, H.wall);
  wall((H.minX + H.maxX) / 2, H.maxZ, long, H.wall);

  /* ---- the front: columns, lattice panels either side, the way in between with its doors folded back ---- */
  for (const x of [H.maxX, H.porch])
    for (const z of bays) {
      k.stone.cyl(0.2, 0.24, 0.2, x, 0.02, z, 0x9d988c, 10);
      k.timber.cyl(0.13, 0.135, x === H.porch ? 2.9 : 3.2, x, 0.2, z, LACQUER, 12);
      k.colliders.push(cylinderCollider(x, z, 0.2, 3.3));
    }
  for (const [a, b] of [[bays[0], bays[1]], [bays[2], bays[3]]] as const) {
    const m = (a + b) / 2;
    lattice(k, H.maxX, a + 0.14, m, 2.55);
    lattice(k, H.maxX, m, b - 0.14, 2.55);
    k.colliders.push(boxCollider(H.maxX, 1.4, m, 0.14, 2.8, b - a));
  }
  // the two pairs of doors, folded back into the hall
  for (const [z, s] of [[H.door.from + 0.16, 1], [H.door.to - 0.16, -1]] as const) {
    const xf = new THREE.Matrix4().makeRotationY(s * (Math.PI / 2 - 0.12)).setPosition(H.maxX - 0.42, 0, z);
    const before = k.timber.xf;
    k.timber.xf = xf;
    lattice(k, 0, -0.36, 0.36, 2.5);
    k.timber.xf = before;
    k.colliders.push(boxCollider(H.maxX - 0.42, 1.3, z, 0.8, 2.6, 0.1));
  }

  /* ---- the court: the class leader's low stage, bamboo along its edges, and a stone lion's plinth for a bonsai each side of the porch ---- */
  k.timber.box(STAGE.w, STAGE.y, STAGE.d, STAGE.x, STAGE.y / 2, STAGE.z, 0xa8754a);
  k.timber.box(STAGE.w + 0.06, 0.04, STAGE.d + 0.06, STAGE.x, STAGE.y - 0.02, STAGE.z, 0x7c5232);
  k.colliders.push(boxCollider(STAGE.x, STAGE.y / 2, STAGE.z, STAGE.w, STAGE.y, STAGE.d));
  // the music: an old portable radio on a stool beside the stage
  k.timber.cyl(0.17, 0.17, 0.04, -21.6, 0.44, 27.6, 0x8a5b36, 14);
  for (const a of [0.4, 2.5, 4.6]) k.timber.beam([-21.6 + Math.cos(a) * 0.1, 0.45, 27.6 + Math.sin(a) * 0.1], [-21.6 + Math.cos(a) * 0.17, 0, 27.6 + Math.sin(a) * 0.17], 0.035, 0x6d4527);
  k.paint.box(0.16, 0.24, 0.44, -21.6, 0.6, 27.6, 0xb8bcc2, 0.2);
  for (const s of [-1, 1]) k.paint.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 14), -21.51 + s * 0.026, 0.6, 27.6 + s * 0.13, 0, 0.2, Math.PI / 2), 0x23272c);
  k.steel.beam([-21.63, 0.72, 27.45], [-21.63, 1.12, 27.36], 0.012, 0xc6cbd1);
  k.colliders.push(cylinderCollider(-21.6, 27.6, 0.25, 0.9));

  bamboo(k, -16.6, COURT.maxZ + 0.02, 0.9, false, 11);
  bamboo(k, -18.4, COURT.maxZ + 0.02, 1.8, false, 23);
  bamboo(k, COURT.maxX + 0.05, 31.9, 3.0, true, 37);
  bamboo(k, -16.75, COURT.minZ + 0.3, 1.0, false, 41);
}

/**
 * Everything overhead: both roofs with their gables and frames, the strip of glass, and the top of the front (its
 * beams, the band of lattice and the lanterns). It is lifted out of the picture while the student is under it, so it
 * must be the last thing added to every batch: see world/lid.ts.
 */
export function buildMedicineRoof(k: Fabric): void {
  const midZ = (H.minZ + H.maxZ) / 2;

  /* ---- the gables of the end walls ---- */
  for (const r of H.roofs) for (const z of [H.minZ, H.maxZ]) k.stone.add(gable(r, z), PLASTER);

  /* ---- the top of the front ---- */
  for (const x of [H.maxX, H.porch]) {
    k.timber.box(0.16, 0.26, H.maxZ - H.minZ, x, 3.12, midZ, BEAM, 0, 'turn');
    if (x === H.porch) k.timber.box(0.1, 0.08, H.maxZ - H.minZ, x, 2.72, midZ, BEAM, 0, 'turn');
  }
  // tie beams across the porch, and little brackets under the front beam
  for (const z of bays) k.timber.box(H.porch - H.maxX, 0.16, 0.12, (H.porch + H.maxX) / 2, 2.9, z, BEAM);
  for (const z of bays) for (const s of [-1, 1]) k.timber.beam([H.porch, 2.62, z + s * 0.12], [H.porch, 2.98, z + s * 0.48], 0.07, GOLD);
  // a band of lattice over the whole front, under the beam
  for (let i = 0; i < 3; i++) lattice(k, H.maxX, bays[i] + 0.14, bays[i + 1] - 0.14, 2.97, 2.6, false);

  /* ---- the roofs, with a strip of glass between them ---- */
  for (const r of H.roofs) {
    side(k, r.ridge, r.y, r.front, r.front_y);
    side(k, r.ridge, r.y, r.back, r.back_y);
    ridge(k, r.ridge, r.y);
    // the frame inside: a tie beam and a king post, three times along the roof
    for (const z of bays.slice(1, 3)) {
      const [a, b] = [Math.max(r.back + 0.1, H.minX), Math.min(r.front - 0.1, H.maxX)];
      k.timber.box(b - a, 0.2, 0.16, (a + b) / 2, 3.42, z, BEAM);
      k.timber.box(0.14, r.y - 3.62, 0.14, r.ridge, (r.y + 3.4) / 2 - 0.02, z, BEAM);
      k.timber.box((b - a) * 0.36, 0.14, 0.14, r.ridge, 4.12, z, BEAM);
      for (const s of [-1, 1]) k.timber.box(0.12, 0.6, 0.12, r.ridge + s * (b - a) * 0.15, 3.8, z, BEAM);
    }
    for (const u of [0.0, 0.5]) for (const s of u ? [-1, 1] : [1]) {
      const eave = s > 0 ? r.front : r.back;
      const ey = s > 0 ? r.front_y : r.back_y;
      k.timber.box(0.12, 0.14, H.maxZ - H.minZ, r.ridge + (eave - r.ridge) * u, slope(r.y, ey, u) - 0.2, midZ, BEAM, 0, 'turn');
    }
  }
  const [f, b] = H.roofs;
  k.glass.box(f.back - b.front + 0.3, 0.03, H.maxZ - H.minZ, (f.back + b.front) / 2, 3.42, midZ, 0xffffff);
  for (const x of [b.front - 0.02, f.back + 0.02]) k.timber.box(0.12, 0.2, H.maxZ - H.minZ, x, 3.28, midZ, BEAM, 0, 'turn');
  for (const z of [H.minZ, H.maxZ]) k.stone.box(f.back - b.front, 0.12, H.wall, (f.back + b.front) / 2, H.height + 0.06, z, PLASTER);

  /* ---- lanterns under the porch ---- */
  for (const z of [(bays[0] + bays[1]) / 2, H.door.from + 0.35, H.door.to - 0.35, (bays[2] + bays[3]) / 2]) {
    const g = new THREE.SphereGeometry(0.2, 12, 8);
    g.scale(1, 0.82, 1);
    k.paint.add(place(g, H.porch + 0.02, 2.3, z), RED);
    for (const y of [2.3 + 0.16, 2.3 - 0.16]) k.paint.cyl(0.085, 0.085, 0.05, H.porch + 0.02, y - 0.025, z, GOLD, 10);
    k.paint.beam([H.porch + 0.02, 2.48, z], [H.porch + 0.02, 2.7, z], 0.014, 0x3a2a1c);
    k.paint.beam([H.porch + 0.02, 2.12, z], [H.porch + 0.02, 1.9, z], 0.03, GOLD);
  }
}

/** The roofs' plain outline, to cast their shadow while they are out of the picture: the light in the hall stays the same. */
export function roofShade(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const long = H.maxZ - H.minZ + 2 * VERGE;
  const N = 6;
  for (const r of H.roofs) {
    for (const [eave, y] of [[r.front, r.front_y], [r.back, r.back_y]] as const) {
      const at = (i: number): [number, number] => [r.ridge + ((eave - r.ridge) * i) / N, slope(r.y, y, i / N) - 0.05];
      for (let i = 0; i < N; i++) {
        const [ax, ay] = at(i);
        const [bx, by] = at(i + 1);
        parts.push(place(new THREE.BoxGeometry(Math.hypot(bx - ax, by - ay), 0.08, long), (ax + bx) / 2, (ay + by) / 2, (H.minZ + H.maxZ) / 2, 0, 0, Math.atan2(by - ay, bx - ax)));
      }
    }
    for (const z of [H.minZ, H.maxZ]) parts.push(gable(r, z));
  }
  return merge(parts);
}
