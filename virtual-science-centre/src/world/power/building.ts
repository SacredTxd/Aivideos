// The outside of the Power station: the turbine hall's brick shed and roof, the chimney, and the switchyard's
// full-size transformers, gantry, pylons and fence. Everything here is in world coordinates.
//
// Two sets of batches are filled. `far` holds what is seen from across the museum (the shed, the chimney, the
// pylons and the ground) in four draw calls; `kit` holds the yard's smaller things, which the hall hides when
// the student is a long way off.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { AREA, CHIMNEY, COMPOUND, HALL, NAME, PYLONS } from './layout';

const BRICK = 0xa7634c;
const BRICK_DARK = 0x8f513d;
const PLINTH = 0x77706a;
const BAND = 0xd9d3c7;
const ROOF = 0x56616c;
const GLASS = 0x9fc4d8;
const DARK = 0x2c3138;
const GALVANISED = 0x9aa3ab;
const TANK = 0x6f7f8a;
const PORCELAIN = 0x7c4630;
const WIRE = 0x2a2d31;

type P3 = [number, number, number];

/** A flat piece of ground. */
const ground = (minX: number, maxX: number, minZ: number, maxZ: number, y: number): THREE.BufferGeometry =>
  place(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ).rotateX(-Math.PI / 2), (minX + maxX) / 2, y, (minZ + maxZ) / 2);

/** A lattice pylon: four legs that lean in, a mast, two cross-arms along z and the bracing between the legs. */
function pylon(b: Batches, x: number, z: number): { arms: P3[]; top: P3 } {
  const s = b.steel;
  const foot = 1.3;
  const waist = 0.4;
  const waistY = 8.4;
  const topY = 11.6;
  const at = (k: number, y: number): P3 => {
    const half = foot + ((waist - foot) * y) / waistY;
    return [x + (k & 1 ? half : -half), y, z + (k & 2 ? half : -half)];
  };
  for (let k = 0; k < 4; k++) {
    s.beam(at(k, 0), at(k, waistY), 0.13, GALVANISED);
    s.beam(at(k, waistY), [x + (k & 1 ? 0.22 : -0.22), topY, z + (k & 2 ? 0.22 : -0.22)], 0.1, GALVANISED);
  }
  // bracing: a zigzag up each face
  const levels = [0, 2.6, 4.8, 6.7, waistY];
  for (const [p, q] of [[0, 1], [1, 3], [3, 2], [2, 0]] as const)
    for (let i = 0; i + 1 < levels.length; i++) {
      s.beam(at(i % 2 ? q : p, levels[i]), at(i % 2 ? p : q, levels[i + 1]), 0.06, GALVANISED);
      s.beam(at(p, levels[i + 1]), at(q, levels[i + 1]), 0.06, GALVANISED);
    }
  const arms: P3[] = [];
  for (const [y, reach] of [[8.4, 2.9], [10.3, 2.1]] as const) {
    s.box(0.16, 0.16, reach * 2, x, y, z, GALVANISED);
    for (const side of [-1, 1]) {
      s.beam([x, y + 0.9, z], [x, y + 0.08, z + side * reach], 0.06, GALVANISED);
      // an insulator string hangs from the tip of each arm
      s.cyl(0.09, 0.09, 0.7, x, y - 0.78, z + side * reach, PORCELAIN, 8);
      arms.push([x, y - 0.8, z + side * reach]);
    }
  }
  s.box(0.5, 0.25, 0.5, x, topY + 0.1, z, GALVANISED);
  b.stone.box(3.2, 0.24, 3.2, x, 0.12, z, 0xb9b4ab);
  return { arms, top: [x, topY + 0.2, z] };
}

/** A conductor between two points, hanging a little: four straight pieces. */
function conductor(steel: Batches['steel'], a: P3, c: P3, sag: number, thick = 0.035): void {
  let last = a;
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    const p: P3 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
    steel.beam(last, p, thick, WIRE);
    last = p;
  }
}

/** A full-size transformer: tank, cooling radiators, oil conservator and three bushings. Returns the tops of its bushings. */
function transformer(b: Batches, x: number, z: number): P3[] {
  b.stone.box(3.4, 0.4, 2.5, x, 0.2, z, 0xb9b4ab);
  b.paint.box(2.6, 2.1, 1.7, x, 1.45, z, TANK);
  b.paint.box(2.74, 0.12, 1.84, x, 2.52, z, 0x596873);
  for (const side of [-1, 1]) for (const dz of [-0.42, 0.42]) b.paint.box(0.34, 1.6, 0.7, x + side * 1.5, 1.4, z + dz, 0x5d6b75);
  b.paint.add(place(new THREE.CylinderGeometry(0.3, 0.3, 1.9, 12), x, 3.15, z - 0.55, 0, 0, Math.PI / 2), 0x62717c);
  for (const dx of [-0.6, 0.6]) b.steel.box(0.08, 0.5, 0.08, x + dx, 2.8, z - 0.55, DARK);
  const tops: P3[] = [];
  for (const dx of [-0.8, 0, 0.8]) {
    b.paint.cyl(0.07, 0.13, 1.1, x + dx, 2.56, z + 0.4, PORCELAIN, 8);
    for (const y of [2.8, 3.05, 3.3]) b.paint.cyl(0.17, 0.17, 0.06, x + dx, y, z + 0.4, PORCELAIN, 8);
    tops.push([x + dx, 3.66, z + 0.4]);
  }
  return tops;
}

export function buildOutside(far: Batches, kit: Batches): { colliders: THREE.BufferGeometry[] } {
  const colliders: THREE.BufferGeometry[] = [];
  const H = HALL;
  const T = H.wall;
  const midX = (H.minX + H.maxX) / 2;
  const midZ = (H.minZ + H.maxZ) / 2;
  const lenX = H.maxX - H.minX;
  const lenZ = H.maxZ - H.minZ;
  const D = H.door;
  const doorX = (D.from + D.to) / 2;

  /* ---- ground: the yard's paving, the way from the gap to the door, the compound's gravel, the hall's floor ---- */
  far.slabs.add(ground(AREA.minX, AREA.maxX, AREA.minZ, AREA.maxZ, 0.012), 0xd6d1c7);
  far.slabs.add(ground(D.from - 0.6, D.to + 0.6, H.maxZ, AREA.maxZ, 0.02), 0xf3efe6);
  far.stone.add(ground(COMPOUND.minX, COMPOUND.maxX, COMPOUND.minZ, COMPOUND.maxZ, 0.02), 0x9a958d);
  far.stone.add(ground(H.minX + T, H.maxX - T, H.minZ + T, H.maxZ - T, 0.024), 0xb4b8bc);
  far.stone.add(ground(D.from, D.to, H.maxZ - T, H.maxZ + 0.05, 0.026), 0x8d9297);

  /* ---- walls ---- */
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number, solid = true) => {
    far.stone.box(w, h, d, x, y, z, BRICK);
    if (solid) colliders.push(boxCollider(x, y, z, w, h, d));
  };
  const southZ = H.maxZ - T / 2;
  const northZ = H.minZ + T / 2;
  wall(D.from - H.minX, H.eave, T, (H.minX + D.from) / 2, H.eave / 2, southZ);
  wall(H.maxX - D.to, H.eave, T, (D.to + H.maxX) / 2, H.eave / 2, southZ);
  wall(D.to - D.from, H.eave - D.height, T, doorX, (H.eave + D.height) / 2, southZ, false);
  wall(lenX, H.eave, T, midX, H.eave / 2, northZ);
  wall(T, H.eave, lenZ - T * 2, H.minX + T / 2, H.eave / 2, midZ);
  wall(T, H.eave, lenZ - T * 2, H.maxX - T / 2, H.eave / 2, midZ);
  // gables: a triangle of brick over the south and north walls
  for (const z of [H.maxZ - T, H.minZ]) {
    const tri = new THREE.Shape();
    tri.moveTo(-lenX / 2, 0);
    tri.lineTo(lenX / 2, 0);
    tri.lineTo(0, H.ridge - H.eave);
    tri.closePath();
    far.stone.add(place(new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false }), midX, H.eave, z), BRICK);
  }
  // plinth, brick piers and a pale band under the eaves
  for (const [w, d, x, z] of [
    [D.from - H.minX + 0.1, 0.12, (H.minX + D.from) / 2 - 0.05, H.maxZ + 0.02],
    [H.maxX - D.to + 0.1, 0.12, (D.to + H.maxX) / 2 + 0.05, H.maxZ + 0.02],
    [lenX + 0.2, 0.12, midX, H.minZ - 0.02],
    [0.12, lenZ + 0.2, H.minX - 0.02, midZ],
    [0.12, lenZ + 0.2, H.maxX + 0.02, midZ],
  ] as const) {
    far.stone.box(w, 1.1, d, x, 0.55, z, PLINTH);
    far.stone.box(w, 0.34, d, x, H.eave - 0.2, z, BAND);
  }
  const frames = [-97.5, -90.5, -83.5, -76.5, -69.5];
  for (const z of frames) for (const x of [H.minX - 0.08, H.maxX + 0.08]) far.stone.box(0.3, H.eave - 0.4, 0.8, x, (H.eave - 0.4) / 2, z, BRICK_DARK);
  for (const x of [H.minX + 0.4, 86.6, 96.4, H.maxX - 0.4]) far.stone.box(0.8, H.eave - 0.4, 0.3, x, (H.eave - 0.4) / 2, H.maxZ + 0.08, BRICK_DARK);

  /* ---- long windows: mirrored glass, so neither side sees through them ---- */
  for (const z of [-94, -87, -80, -73])
    for (const x of [H.minX + T / 2, H.maxX - T / 2]) {
      far.glass.box(T + 0.06, 5.4, 2.6, x, 5.9, z, GLASS);
      far.stone.box(T + 0.16, 0.16, 2.9, x, 3.12, z, BAND);
    }
  for (const x of [81.3, 101.7]) {
    far.glass.box(2.6, 5.4, T + 0.06, x, 5.9, southZ, GLASS);
    far.stone.box(2.9, 0.16, T + 0.16, x, 3.12, southZ, BAND);
  }
  far.glass.box(4.6, 1.7, T + 0.06, doorX, 8.5, southZ, GLASS);
  for (const x of [84, 92, 100]) far.glass.box(2.6, 4.2, T + 0.06, x, 6.5, northZ, GLASS);

  /* ---- the door: a steel frame with its shutter rolled up above it ---- */
  for (const x of [D.from, D.to]) far.steel.box(0.3, D.height, T + 0.14, x, D.height / 2, southZ, DARK);
  far.steel.box(D.to - D.from + 0.6, 0.34, T + 0.14, doorX, D.height + 0.17, southZ, DARK);
  far.steel.box(D.to - D.from, 0.5, 0.5, doorX, D.height + 0.6, H.maxZ + 0.1, 0x6b747d);

  /* ---- roof: two slopes, a ridge and a long ventilator on top ---- */
  const run = lenX / 2;
  const rise = H.ridge - H.eave;
  const tilt = Math.atan2(rise, run);
  const slope = Math.hypot(run, rise) + 0.8;
  for (const side of [-1, 1]) {
    const g = new THREE.BoxGeometry(slope, 0.24, lenZ + 1.2);
    far.steel.add(place(g, midX + side * Math.cos(tilt) * (slope / 2), H.ridge - Math.sin(tilt) * (slope / 2) + 0.14, midZ, 0, 0, -side * tilt), ROOF);
  }
  far.steel.box(0.7, 0.22, lenZ + 1.2, midX, H.ridge + 0.2, midZ, 0x49535d);
  far.steel.box(2.4, 0.9, lenZ - 9, midX, H.ridge + 0.55, midZ, 0x6b747d);
  far.steel.box(3.3, 0.16, lenZ - 8.4, midX, H.ridge + 1.08, midZ, ROOF);

  /* ---- chimney, with the flue that joins it to the hall ---- */
  const C = CHIMNEY;
  far.stone.box(4.6, 1.2, 4.6, C.x, 0.6, C.z, PLINTH);
  far.stone.cyl(C.top, C.base, C.height, C.x, 0, C.z, 0xbcb6ac, 20);
  for (const y of [C.height - 7, C.height - 3.4]) {
    const r = C.base + ((C.top - C.base) * (y + 0.8)) / C.height;
    far.stone.cyl(r + 0.04, r + 0.09, 1.6, C.x, y, C.z, 0xb4402f, 20);
  }
  far.steel.cyl(C.top + 0.1, C.top + 0.1, 0.4, C.x, C.height - 0.3, C.z, DARK, 20);
  far.steel.box(H.minX - C.x - 0.6, 1.5, 1.5, (H.minX + C.x + 1.4) / 2, 4.6, C.z, 0x6b747d);
  colliders.push(boxCollider(C.x, 2, C.z, 4.6, 4, 4.6));

  /* ---- the switchyard compound: two transformers, a gantry over them, and the line across the yard ---- */
  const bushings = [...transformer(kit, 77.4, -60.6), ...transformer(kit, 82.6, -60.6)];
  for (const x of [77.4, 82.6]) colliders.push(boxCollider(x, 1.4, -60.6, 3.6, 2.8, 2.6));
  const gantryZ = -56.4;
  const gantryY = 6.6;
  for (const x of [74.2, 85.2]) {
    far.steel.box(0.3, gantryY, 0.3, x, gantryY / 2, gantryZ, GALVANISED);
    far.steel.beam([x, gantryY - 1.4, gantryZ], [x + (x < 80 ? 1.4 : -1.4), gantryY, gantryZ], 0.1, GALVANISED);
    colliders.push(cylinderCollider(x, gantryZ, 0.3, 3));
  }
  far.steel.box(11.4, 0.34, 0.34, 79.7, gantryY, gantryZ, GALVANISED);
  const drops: P3[] = [];
  for (const x of [77.4, 80, 82.6]) {
    kit.paint.cyl(0.09, 0.09, 0.7, x, gantryY - 0.9, gantryZ, PORCELAIN, 8);
    drops.push([x, gantryY - 0.9, gantryZ]);
  }
  // each transformer's middle bushing and one outer bushing go up to the gantry
  kit.steel.beam(bushings[0], drops[0], 0.03, WIRE);
  kit.steel.beam(bushings[1], drops[0], 0.03, WIRE);
  kit.steel.beam(bushings[2], drops[1], 0.03, WIRE);
  kit.steel.beam(bushings[3], drops[1], 0.03, WIRE);
  kit.steel.beam(bushings[4], drops[2], 0.03, WIRE);
  kit.steel.beam(bushings[5], drops[2], 0.03, WIRE);

  const a = pylon(far, PYLONS[0].x, PYLONS[0].z);
  const c = pylon(far, PYLONS[1].x, PYLONS[1].z);
  for (const p of PYLONS) colliders.push(boxCollider(p.x, 1.5, p.z, 2.8, 3, 2.8));
  // from the gantry up to the first pylon, then across the yard, over the way in, to the second
  conductor(far.steel, drops[0], a.arms[0], 0.3);
  conductor(far.steel, drops[1], a.arms[2], 0.3);
  conductor(far.steel, drops[2], a.arms[1], 0.3);
  for (const i of [0, 1, 2]) conductor(far.steel, a.arms[i], c.arms[i], 1.5);
  conductor(far.steel, a.top, c.top, 1.1, 0.025);
  // at the far pylon the line comes down to a kiosk, and a cable runs along the ground to the model town
  const kiosk: P3 = [110.4, 0, -52.6];
  kit.stone.box(2.2, 0.2, 1.8, kiosk[0], 0.1, kiosk[2], 0xb9b4ab);
  kit.paint.box(1.7, 2.0, 1.3, kiosk[0], 1.2, kiosk[2], 0x5f7480);
  kit.paint.box(1.86, 0.1, 1.46, kiosk[0], 2.25, kiosk[2], 0x49565f);
  for (const [i, dx] of [[0, -0.5], [1, 0.5], [2, 0]] as const) {
    kit.paint.cyl(0.06, 0.1, 0.5, kiosk[0] + dx, 2.3, kiosk[2], PORCELAIN, 8);
    kit.steel.beam(c.arms[i], [kiosk[0] + dx, 2.8, kiosk[2]], 0.03, WIRE);
  }
  kit.steel.beam([kiosk[0] - 0.85, 0.08, kiosk[2] - 0.3], [107.2, 0.08, -56.5], 0.09, DARK);
  colliders.push(boxCollider(kiosk[0], 1.1, kiosk[2], 1.9, 2.2, 1.5));

  /* ---- the compound's fence, all the way round: these are high-voltage transformers, so this is one exhibit that is looked at from outside ---- */
  const K = COMPOUND;
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) kit.steel.box(0.08, 2.1, 0.08, x0 + ((x1 - x0) * i) / n, 1.05, z0 + ((z1 - z0) * i) / n, GALVANISED);
    for (const y of [0.25, 1.1, 1.95]) kit.steel.beam([x0, y, z0], [x1, y, z1], 0.045, GALVANISED);
    colliders.push(boxCollider((x0 + x1) / 2, 1.1, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.2, 2.2, Math.abs(z1 - z0) + 0.2));
  };
  fence(K.maxX, K.minZ, K.maxX, K.maxZ);
  fence(K.minX, K.maxZ, K.maxX, K.maxZ);
  fence(K.minX, K.minZ, K.minX, K.maxZ);
  fence(K.minX, K.minZ, K.maxX, K.minZ);
  // the gate, shut, picked out in yellow
  for (const z of [K.gate.from, K.gate.to]) kit.paint.box(0.14, 2.2, 0.14, K.maxX, 1.1, z, 0xdba51e);

  /* ---- lettering: the hall's name over the door, and a warning on the fence ---- */
  const colour = HALL_COLOURS.power;
  kit.plates.add(7.6, 1.05, [doorX, 6.6, H.maxZ + 0.03], (g, w, h) => {
    g.fillStyle = colour.dark;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.62}px ${FONT}`;
    g.fillText(NAME.toUpperCase(), w / 2, h * 0.54);
  }, { px: 200 });
  kit.plates.add(1.5, 0.9, [K.maxX + 0.05, 1.45, -50.4], (g, w, h) => {
    g.fillStyle = '#f2c230';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1c1c1c';
    g.lineWidth = h * 0.05;
    g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
    g.fillStyle = '#1c1c1c';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.26}px ${FONT}`;
    g.fillText('DANGER', w / 2, h * 0.3);
    g.font = `700 ${h * 0.17}px ${BODY}`;
    g.fillText('High voltage', w / 2, h * 0.58);
    g.fillText('Keep out', w / 2, h * 0.8);
  }, { ry: Math.PI / 2 });

  return { colliders };
}
