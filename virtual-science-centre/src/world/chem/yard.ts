// The plant yard behind the laboratory: a fractionating column several storeys tall with its trays, draw-off
// pipes and platforms, the furnace at its foot with a tall stack, a pipe rack, and the tank farm in the east
// strip. The column and the stack are the landmark of the Chemistry works. The crude oil station
// (chem-fractions) adds the valve wheel, the taps, the sight glasses and the thermometer strip to the column.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { AREA, COLUMN as C, FURNACE as F, LAB, RACK, TANKS } from './layout';

const CONCRETE = 0xbfc2c4;
const CLADDING = 0xd3d8dc;
const FLANGE = 0x8f99a3;
const PIPE = 0xaab2bb;
const RAIL = 0xd8a31c;
const DARK = 0x4a515a;
const BRICK = 0x9c5a44;
const BED = 0x6f9a57;

export function buildYard(far: Batches, near: Batches, detail: boolean): THREE.BufferGeometry[] {
  const colliders: THREE.BufferGeometry[] = [];
  const A = AREA;
  const back = LAB.minZ - LAB.wall;
  const front = LAB.maxZ + LAB.wall;
  const west = LAB.minX - LAB.wall;
  const east = LAB.maxX + LAB.wall;
  const flat = (w: number, d: number, x: number, z: number, y = 0.012) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);
  const purple = new THREE.Color(HALL_COLOURS.chem.main).getHex();

  /* ---- ground: concrete in the yard, a planted bed west of the laboratory, gravel under the tanks ---- */
  near.stone.add(flat(A.maxX - A.minX, back - A.minZ, (A.minX + A.maxX) / 2, (A.minZ + back) / 2), CONCRETE);
  near.paint.add(flat(west - A.minX, front - back, (A.minX + west) / 2, (front + back) / 2), BED);
  near.stone.add(flat(A.maxX - east, front - back, (A.maxX + east) / 2, (front + back) / 2), 0xa9a69c);
  // a yellow box on the concrete round the column and the furnace
  for (const [w, d, x, z] of [
    [10.4, 0.14, 5.4, C.z + 2.6],
    [10.4, 0.14, 5.4, -99.6],
    [0.14, 6.7, 0.2, -96.25],
    [0.14, 6.7, 10.6, -96.25],
  ])
    near.paint.add(flat(w, d, x, z, 0.02), RAIL);

  /* ---- fences out from the laboratory's back corners, each ending short of the edge of the ground like the walls in front ---- */
  for (const [x0, x1] of [
    [A.minX + 2.6, west],
    [east, A.maxX - 2.6],
  ]) {
    const xc = (x0 + x1) / 2;
    near.stone.box(x1 - x0, 0.5, 0.3, xc, 0.25, back + 0.15, 0x9aa0a8);
    near.steel.box(x1 - x0, 1.9, 0.06, xc, 1.45, back + 0.15, 0x9aa6b2);
    for (let x = x0 + 0.3; x < x1; x += 1.5) near.steel.box(0.12, 2.5, 0.12, x, 1.25, back + 0.15, DARK);
    colliders.push(boxCollider(xc, 2, back + 0.15, x1 - x0, 4, 0.4));
  }

  /* ---- the column: a skirt, the shell with a flange at every tray, a domed head and the vapour pipe ---- */
  const sides = detail ? 24 : 14;
  far.steel.cyl(C.radius + 0.06, C.radius + 0.1, 0.9, C.x, 0, C.z, 0x7f8891, sides);
  far.steel.cyl(C.radius, C.radius, C.top - 0.9, C.x, 0.9, C.z, CLADDING, sides);
  far.steel.add(place(new THREE.SphereGeometry(C.radius, sides, 5, 0, Math.PI * 2, 0, Math.PI / 2), C.x, C.top, C.z, 0, 0, 0, [1, 0.55, 1]), CLADDING);
  for (let i = 0; i <= C.levels.length; i++) {
    const y = i < C.levels.length ? C.levels[i] - 0.75 : C.top;
    if (y > 1) near.steel.cyl(C.radius + 0.04, C.radius + 0.04, 0.09, C.x, y - 0.045, C.z, FLANGE, sides);
  }
  colliders.push(cylinderCollider(C.x, C.z, C.radius + 0.12, 6));
  // each draw-off runs east from the shell to the riser, then up or down to the rack
  const rx = C.x + C.riser;
  C.levels.forEach((y, i) => {
    const z = C.z + (i - 3) * 0.24;
    const top = i === C.levels.length - 1;
    if (top) {
      // petroleum gas leaves the very top of the column and is piped down to its tap
      near.steel.beam([C.x, C.top + 0.6, C.z], [C.x, C.top + 1.25, C.z], 0.2, PIPE);
      near.steel.beam([C.x, C.top + 1.25, C.z], [C.x + C.radius + 0.5, C.top + 1.25, C.z], 0.2, PIPE);
      near.steel.beam([C.x + C.radius + 0.5, C.top + 1.25, C.z], [C.x + C.radius + 0.5, y, C.z], 0.2, PIPE);
    }
    near.steel.beam([C.x + C.radius - 0.05, y, C.z], [rx, y, C.z], 0.18, PIPE);
    if (i !== 3) near.steel.beam([rx, y, C.z], [rx, y, z], 0.14, PIPE);
    near.steel.beam([rx, Math.min(y, RACK.y), z], [rx, Math.max(y, RACK.y), z], 0.14, PIPE);
    // along the rack to the tank farm
    const px = RACK.x + (i - 3) * 0.24;
    near.steel.beam([rx, RACK.y, z], [px, RACK.y, z], 0.14, PIPE);
    near.steel.beam([px, RACK.y, z], [px, RACK.y, RACK.fromZ], 0.14, PIPE);
  });
  // the riser's frame
  for (const dz of [-1, 1]) near.steel.box(0.16, 11, 0.16, rx + 0.3, 5.5, C.z + dz, DARK);
  for (const y of [2.2, 5.4, 8.2, 11]) near.steel.box(0.12, 0.12, 2.16, rx + 0.3, y, C.z, DARK);
  colliders.push(boxCollider(rx + 0.15, 2, C.z, 0.7, 4, 2.3));

  /* ---- platforms round the north and west of the column, with handrails, and a ladder ---- */
  const platform = (y: number) => {
    const n = 7;
    const r0 = C.radius;
    const r1 = C.radius + 1.05;
    // from due west round the north to the north-east: the south side is left clear for the visitor's view
    const a0 = Math.PI;
    const a1 = Math.PI * 2 - 0.5;
    const pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([Math.cos(a), Math.sin(a)]);
    }
    for (let i = 0; i < n; i++) {
      const [ca, sa] = pts[i];
      const [cb, sb] = pts[i + 1];
      const deck = new THREE.BufferGeometry();
      const v = [
        [C.x + ca * r0, C.z + sa * r0],
        [C.x + ca * r1, C.z + sa * r1],
        [C.x + cb * r1, C.z + sb * r1],
        [C.x + cb * r0, C.z + sb * r0],
      ];
      const p: number[] = [];
      for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) p.push(v[k][0], y, v[k][1]);
      deck.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      deck.computeVertexNormals();
      near.steel.add(deck, 0x6c757f);
      near.steel.beam([v[1][0], y + 1.05, v[1][1]], [v[2][0], y + 1.05, v[2][1]], 0.05, RAIL);
      if (detail) near.steel.beam([v[1][0], y + 0.55, v[1][1]], [v[2][0], y + 0.55, v[2][1]], 0.035, RAIL);
    }
    for (const [c, s] of pts) near.steel.beam([C.x + c * r1, y, C.z + s * r1], [C.x + c * r1, y + 1.05, C.z + s * r1], 0.05, RAIL);
  };
  for (const y of [3.75, 6.75, 9.75]) platform(y);
  // the ladder, up the west side, a little towards the north
  const la = Math.PI + 0.45;
  const lx = C.x + Math.cos(la) * (C.radius + 0.14);
  const lz = C.z + Math.sin(la) * (C.radius + 0.14);
  const tx = -Math.sin(la) * 0.22;
  const tz = Math.cos(la) * 0.22;
  for (const s of [-1, 1]) near.steel.beam([lx + s * tx, 0, lz + s * tz], [lx + s * tx, 10.8, lz + s * tz], 0.04, RAIL);
  if (detail) for (let y = 0.35; y < 10.8; y += 0.35) near.steel.beam([lx - tx, y, lz - tz], [lx + tx, y, lz + tz], 0.025, RAIL);

  /* ---- the furnace: a brick-lined box on steel legs, its burner front facing the visitor, and the stack ---- */
  const fz = F.z + F.d / 2;
  near.stone.box(F.w, F.h - 0.5, F.d, F.x, 0.5 + (F.h - 0.5) / 2, F.z, BRICK);
  near.steel.box(F.w + 0.12, 0.16, F.d + 0.12, F.x, 0.5, F.z, DARK);
  near.steel.box(F.w + 0.12, 0.16, F.d + 0.12, F.x, F.h, F.z, DARK);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      near.steel.box(0.16, F.h, 0.16, F.x + (sx * F.w) / 2, F.h / 2, F.z + (sz * F.d) / 2, DARK);
    }
  // the burner's door, with a dark window that glows when the crude oil station lights the furnace
  near.steel.box(1.1, 1.0, 0.08, F.x, 1.5, fz + 0.04, 0x30363d);
  near.steel.cyl(0.07, 0.07, 0.5, F.x, 0.5, fz + 0.2, PIPE, 8);
  near.plates.add(
    1.9,
    0.34,
    [F.x, 2.6, fz + 0.012],
    (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.font = `800 ${Math.round(h * 0.7)}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('FURNACE', w / 2, h * 0.55, w * 0.96);
    },
    { px: 110 },
  );
  colliders.push(boxCollider(F.x, 2, F.z, F.w + 0.2, 4, F.d + 0.2));
  // hot crude oil goes from the furnace into the foot of the column
  near.steel.beam([F.x + F.w / 2, 1.1, F.z], [C.x - C.radius + 0.05, 1.1, C.z], 0.24, 0x8a6f58);
  // the flue and the stack
  near.steel.beam([F.stackX, F.h, F.z - 0.4], [F.stackX, F.h + 0.5, F.z - 0.4], 0.5, DARK);
  near.steel.beam([F.stackX, F.h + 0.5, F.z - 0.4], [F.stackX, F.h + 0.5, F.stackZ], 0.5, DARK);
  far.paint.cyl(0.36, 0.52, F.stackTop - 3, F.stackX, 0, F.stackZ, 0xc9ced3, detail ? 14 : 10);
  for (let i = 0; i < 3; i++) far.paint.cyl(0.36 - i * 0.012, 0.372 - i * 0.012, 1, F.stackX, F.stackTop - 3 + i, F.stackZ, i % 2 ? 0xf3f3ef : 0xc8463c, detail ? 14 : 10);
  colliders.push(cylinderCollider(F.stackX, F.stackZ, 0.6, 4));

  /* ---- the pipe rack: portal frames carrying the pipes from the riser to the tank farm ---- */
  for (let z = RACK.toZ + 1; z <= RACK.fromZ - 2.5; z += 3.6) {
    for (const s of [-1, 1]) {
      near.steel.box(0.18, RACK.y - 0.1, 0.18, RACK.x + s * 1.05, (RACK.y - 0.1) / 2, z, DARK);
      colliders.push(cylinderCollider(RACK.x + s * 1.05, z, 0.16, 4));
    }
    near.steel.box(2.3, 0.16, 0.16, RACK.x, RACK.y - 0.16, z, DARK);
  }

  /* ---- the tank farm: three storage tanks in a bund, each named for what it holds ---- */
  const names = ['DIESEL', 'KEROSENE', 'PETROL'];
  TANKS.zs.forEach((z, i) => {
    const tsides = detail ? 22 : 14;
    far.paint.cyl(TANKS.radius, TANKS.radius, TANKS.height, TANKS.x, 0, z, 0xe7eaec, tsides);
    far.paint.add(place(new THREE.ConeGeometry(TANKS.radius + 0.06, 0.6, tsides), TANKS.x, TANKS.height + 0.3, z), 0xd5d9dd);
    near.paint.cyl(TANKS.radius + 0.015, TANKS.radius + 0.015, 0.5, TANKS.x, TANKS.height - 0.9, z, purple, tsides);
    for (const [ry, dx] of [
      [Math.PI / 2, 1],
      [-Math.PI / 2, -1],
    ])
      near.plates.add(
        2.1,
        0.56,
        [TANKS.x + dx * (TANKS.radius + 0.05), 3.3, z],
        (c, w, h) => {
          c.fillStyle = '#1c2233';
          c.font = `800 ${Math.round(h * 0.8)}px ${FONT}`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(names[i], w / 2, h * 0.55, w * 0.96);
        },
        { ry, px: 70 },
      );
    // a pipe down from the rack's end
    near.steel.beam([RACK.x + (i - 1) * 0.48, RACK.y, RACK.fromZ], [RACK.x + (i - 1) * 0.48, RACK.y, z], 0.14, PIPE);
    near.steel.beam([RACK.x + (i - 1) * 0.48, RACK.y, z], [TANKS.x - TANKS.radius + 0.1, RACK.y, z], 0.14, PIPE);
  });
  const bz0 = back + 0.8;
  const bz1 = front - 0.8;
  for (const x of [east + 0.5, A.maxX - 0.5]) near.stone.box(0.25, 0.6, bz1 - bz0, x, 0.3, (bz0 + bz1) / 2, 0x9aa0a8);
  for (const z of [bz0, bz1]) near.stone.box(A.maxX - east - 1, 0.6, 0.25, (A.maxX + east) / 2, 0.3, z, 0x9aa0a8);

  /* ---- trees: a row along the back of the yard and its west side, and a few in the bed beside the laboratory ---- */
  const crown = new THREE.LatheGeometry(
    [
      [0.05, 1.1],
      [1.0, 1.6],
      [1.45, 3.2],
      [1.3, 5.0],
      [0.8, 6.4],
      [0, 7.1],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    detail ? 7 : 6,
  );
  const GREENS = [0x2f6b3a, 0x39783f, 0x2a6136];
  let planted = 0;
  const tree = (x: number, z: number) => {
    const size = 0.9 + ((planted * 37) % 11) / 50;
    near.paint.add(place(crown.clone(), x, 0, z, 0, planted * 1.3, 0, size), GREENS[planted % 3]);
    near.timber.cyl(0.13, 0.18, 1.5, x, 0, z, 0x6b4a2f, 5);
    colliders.push(cylinderCollider(x, z, 0.3, 3));
    planted++;
  };
  for (let x = A.minX + 1.6; x < A.maxX - 1; x += 3.7) tree(x, A.minZ + 1.5);
  for (let z = A.minZ + 5.2; z < back - 1; z += 3.9) tree(A.minX + 1.6, z);
  for (let z = back + 3; z < front - 2; z += 4.6) tree(A.minX + 3.2 + (planted % 2) * 2.4, z);
  crown.dispose();

  /* ---- drums on a pallet, in the west of the yard ---- */
  if (detail) {
    near.timber.box(2.6, 0.14, 1.4, -8.5, 0.07, -84.5, 0xb98a54);
    for (let i = 0; i < 6; i++) {
      const x = -9.4 + (i % 3) * 0.9;
      const z = -84.85 + Math.floor(i / 3) * 0.7;
      near.paint.cyl(0.3, 0.3, 0.88, x, 0.14, z, [0x2e6fa8, 0xc8463c, 0x2e6fa8][i % 3], 10);
    }
    colliders.push(boxCollider(-8.5, 0.6, -84.5, 2.7, 1.2, 1.5));
  }
  return colliders;
}
