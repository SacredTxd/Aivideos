// The dock above water: the two sheds and the wet lab's veranda, the quay, the pier with its bays, the dive
// platform with its lifting gantry, and the research ship. Everything here stands still, so it all goes into
// batches. `land` and `sea` are seen from the campus; the two detail sets are drawn only from near by.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { BAY_N, BAY_S, DECK, HATCH, PIER, PLATFORM, QUAY, RAMP, SEA, SHED_N, SHED_S, SHIP, SUB, VERANDA_X, AREA } from './layout';
import { LADDER } from './swim.model';

export interface DockSets {
  /** the sheds and the quay yard */
  land: Batches;
  /** the pier, the platform, the gantry and the ship */
  sea: Batches;
  /** small things on the quay and under the veranda */
  landDetail: Batches;
  /** rails and fittings on the pier and the platform */
  pierDetail: Batches;
}

const C = {
  wall: 0xe9e5da,
  wallDark: 0xcfcabd,
  band: 0x1d4f86,
  roof: 0x5d7f8f,
  door: 0x9fb4c2,
  concrete: 0xbdb8ad,
  deck: 0xb98f5e,
  deckDark: 0x8d6a45,
  steel: 0x8b959d,
  rail: 0xdfe3e6,
  yellow: 0xf0b323,
  hullBlue: 0x24486e,
  white: 0xf3f1ea,
  orange: 0xe0662a,
  rope: 0xc9b58a,
  dark: 0x2e3438,
};

type Box = { minX: number; maxX: number; minZ: number; maxZ: number };

function flat(b: Batches['slabs'], a: Box, y: number, colour: number): void {
  const g = new THREE.PlaneGeometry(a.maxX - a.minX, a.maxZ - a.minZ);
  g.rotateX(-Math.PI / 2);
  b.add(place(g, (a.minX + a.maxX) / 2, y, (a.minZ + a.maxZ) / 2), colour);
}

/** A deck on piles: planks on top, a concrete edge, and a floor to walk on. */
function deck(s: Batches, colliders: THREE.BufferGeometry[], a: Box, colour = C.deck): void {
  const w = a.maxX - a.minX;
  const d = a.maxZ - a.minZ;
  const cx = (a.minX + a.maxX) / 2;
  const cz = (a.minZ + a.maxZ) / 2;
  s.timber.box(w, 0.12, d, cx, DECK - 0.06, cz, colour, 0, d > w ? 'box' : 'turn');
  s.stone.box(w, 0.42, d, cx, DECK - 0.33, cz, C.concrete);
  colliders.push(boxCollider(cx, DECK - 0.4, cz, w, 0.8, d));
  // piles down into the sea
  const nx = Math.max(1, Math.round(w / 6));
  const nz = Math.max(1, Math.round(d / 5));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    if (i > 0 && i < nx && j > 0 && j < nz) continue;
    s.stone.cyl(0.26, 0.26, 3.4, a.minX + 0.4 + ((w - 0.8) * i) / nx, -3.5, a.minZ + 0.4 + ((d - 0.8) * j) / nz, 0x8f8a80, 8);
  }
}

/** A guard rail along one straight edge, with a wall the student cannot climb. `skip` leaves posts and rails out of a stretch. */
function rail(s: Batches, colliders: THREE.BufferGeometry[], x0: number, z0: number, x1: number, z1: number, y = DECK, skip?: [number, number]): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  if (len < 0.2) return;
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  colliders.push(boxCollider((x0 + x1) / 2, y + 0.75, (z0 + z1) / 2, alongX ? len : 0.16, 1.5, alongX ? 0.16 : len));
  const runs: [number, number][] = skip ? [[0, skip[0]], [skip[1], len]] : [[0, len]];
  for (const [a, b] of runs) {
    if (b - a < 0.3) continue;
    const at = (t: number): [number, number] => [x0 + ((x1 - x0) * t) / len, z0 + ((z1 - z0) * t) / len];
    const n = Math.max(1, Math.round((b - a) / 2.2));
    for (let i = 0; i <= n; i++) {
      const [x, z] = at(a + ((b - a) * i) / n);
      s.steel.box(0.07, 1.08, 0.07, x, y + 0.54, z, C.rail);
    }
    const [mx, mz] = at((a + b) / 2);
    for (const h of [1.08, 0.58]) s.steel.box(alongX ? b - a : 0.05, 0.05, alongX ? 0.05 : b - a, mx, y + h, mz, C.rail);
  }
}

function shed(s: Batches, d: Batches, colliders: THREE.BufferGeometry[], a: Box, doors: boolean): void {
  const w = a.maxX - a.minX;
  const len = a.maxZ - a.minZ;
  const cx = (a.minX + a.maxX) / 2;
  const cz = (a.minZ + a.maxZ) / 2;
  s.paint.box(w, 4.2, len, cx, 2.1, cz, C.wall);
  s.paint.box(w + 0.06, 0.5, len + 0.06, cx, 3.75, cz, C.band);
  s.stone.box(w + 0.1, 0.3, len + 0.1, cx, 0.15, cz, C.concrete);
  s.steel.box(w + 0.9, 0.16, len + 0.7, cx, 4.28, cz, C.roof);
  colliders.push(boxCollider(cx, 2.2, cz, w, 4.4, len));
  if (doors) {
    // roller doors on the side that faces the quay
    for (const z of [a.minZ + len * 0.3, a.minZ + len * 0.72]) {
      d.paint.box(0.08, 3.1, 4.6, a.minX - 0.03, 1.55, z, C.door);
      for (let i = 1; i < 8; i++) d.paint.box(0.1, 0.03, 4.6, a.minX - 0.04, i * 0.38, z, 0x8399a8);
      d.steel.box(0.12, 3.2, 0.14, a.minX - 0.03, 1.6, z - 2.37, C.steel);
      d.steel.box(0.12, 3.2, 0.14, a.minX - 0.03, 1.6, z + 2.37, C.steel);
    }
  }
}

export function buildDock(b: DockSets, colliders: THREE.BufferGeometry[]): void {
  const { land, sea, landDetail, pierDetail } = b;

  /* ---- the quay yard and the path in from the campus ---- */
  flat(land.slabs, { minX: QUAY, maxX: AREA.maxX, minZ: AREA.minZ, maxZ: AREA.maxZ }, 0.012, 0xd8d4cb);
  flat(land.pavers, { minX: RAMP.fromX, maxX: -39.3, minZ: -2.65, maxZ: 4.65 }, 0.02, 0xffffff);

  shed(land, landDetail, colliders, SHED_N, false);
  shed(land, landDetail, colliders, SHED_S, true);

  // the wet lab: a veranda along the north shed's west wall, with three places for exhibits under it
  const vx0 = VERANDA_X - 0.3;
  const vx1 = SHED_N.minX;
  const vLen = Math.hypot(vx1 - vx0, 0.75);
  const vTilt = Math.atan2(0.75, vx1 - vx0);
  const vz = (SHED_N.minZ + SHED_N.maxZ) / 2;
  const vd = SHED_N.maxZ - SHED_N.minZ - 0.6;
  land.steel.add(place(new THREE.BoxGeometry(vLen, 0.1, vd), (vx0 + vx1) / 2, 3.42, vz, 0, 0, vTilt), C.roof);
  colliders.push(place(new THREE.BoxGeometry(vLen, 0.3, vd), (vx0 + vx1) / 2, 3.5, vz, 0, 0, vTilt));
  flat(land.slabs, { minX: VERANDA_X, maxX: SHED_N.minX, minZ: SHED_N.minZ + 0.3, maxZ: SHED_N.maxZ - 0.3 }, 0.02, 0xbfc8cc);
  // posts at the two ends and midway between the three stations, so none stands in front of an exhibit
  for (const z of [SHED_N.minZ + 0.6, -21.25, -13.75, SHED_N.maxZ - 0.6]) {
    land.steel.cyl(0.07, 0.07, 3.02, VERANDA_X, 0, z, C.steel, 8);
    colliders.push(cylinderCollider(VERANDA_X, z, 0.1, 3));
  }
  landDetail.steel.box(0.1, 0.12, vd, VERANDA_X, 3.02, vz, C.steel);
  // windows and lamps on the wall between the exhibits
  for (const z of [-13.75, -21.25, -28.4, -6.6]) {
    landDetail.glass.box(0.06, 1.2, 1.5, SHED_N.minX - 0.03, 2.1, z, 0x9fc4d6);
    landDetail.paint.box(0.1, 1.36, 0.08, SHED_N.minX - 0.03, 2.1, z - 0.79, C.white);
    landDetail.paint.box(0.1, 1.36, 0.08, SHED_N.minX - 0.03, 2.1, z + 0.79, C.white);
    landDetail.paint.box(0.1, 0.08, 1.66, SHED_N.minX - 0.03, 2.74, z, C.white);
    landDetail.paint.box(0.14, 0.08, 1.7, SHED_N.minX - 0.05, 1.46, z, C.white);
  }
  for (const z of [-10, -17.5, -25]) {
    landDetail.steel.box(0.5, 0.05, 1.3, -47.4, 3.36, z, C.dark);
    landDetail.paint.box(0.42, 0.03, 1.2, -47.4, 3.325, z, 0xfff4d6);
  }

  // the hall's name on the end of the north shed, facing the path
  const sign = HALL_COLOURS.ocean;
  landDetail.plates.add(
    4.6,
    1.3,
    [(SHED_N.minX + SHED_N.maxX) / 2, 2.55, SHED_N.maxZ + 0.02],
    (c, w, h) => {
      c.fillStyle = sign.dark;
      c.fillRect(0, 0, w, h);
      c.fillStyle = sign.main;
      c.fillRect(0, h * 0.86, w, h * 0.14);
      c.fillStyle = '#f6f1e4';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${Math.round(h * 0.4)}px ${FONT}`;
      c.fillText('DEEP SEA DOCK', w / 2, h * 0.36);
      c.font = `500 ${Math.round(h * 0.17)}px ${BODY}`;
      c.fillStyle = sign.light;
      c.fillText('Research submarine · wet lab · dive platform', w / 2, h * 0.68);
    },
    { px: 300 },
  );

  // the quay edge: a rail with a gap where the ramp climbs to the pier
  rail(landDetail, colliders, QUAY + 0.42, AREA.minZ + 0.4, QUAY + 0.42, PIER.minZ - 0.05, 0);
  rail(landDetail, colliders, QUAY + 0.42, PIER.maxZ + 0.05, QUAY + 0.42, AREA.maxZ - 0.4, 0);
  for (const z of [-26, -17, -8, 10, 19, 28]) {
    landDetail.steel.cyl(0.2, 0.26, 0.5, QUAY + 1.2, 0, z, C.dark, 10);
    landDetail.steel.cyl(0.3, 0.3, 0.1, QUAY + 1.2, 0.5, z, C.dark, 10);
    colliders.push(cylinderCollider(QUAY + 1.2, z, 0.3, 0.6));
  }
  // crates and drums by the south shed
  const crate = (x: number, z: number, s: number, colour: number, y = 0, ry = 0) => {
    landDetail.timber.box(s, s, s, x, y + s / 2, z, colour, ry);
    if (y === 0) colliders.push(boxCollider(x, s / 2, z, s + 0.05, s, s + 0.05, ry));
  };
  crate(-47.2, 30.2, 1.1, 0xb8935f, 0, 0.2);
  crate(-48.6, 30.6, 0.9, 0xa98452, 0, -0.1);
  crate(-47.4, 30.3, 0.7, 0xc19c68, 1.1, 0.5);
  for (const [x, z, colour] of [[-55.2, 8.2, C.orange], [-55.4, 9.3, C.yellow], [-54.4, 8.9, C.orange]] as const) {
    landDetail.paint.add(place(new THREE.SphereGeometry(0.42, 12, 8), x, 0.42, z), colour);
    landDetail.steel.cyl(0.05, 0.05, 0.5, x, 0.8, z, C.dark, 6);
    colliders.push(cylinderCollider(x, z, 0.42, 0.9));
  }

  /* ---- the ramp, the pier and its two bays ---- */
  const rise = DECK;
  const run = RAMP.fromX - RAMP.toX;
  const slope = Math.atan2(rise, run);
  const rampLen = Math.hypot(run, rise);
  const rw = PIER.maxZ - PIER.minZ;
  const rcz = (PIER.minZ + PIER.maxZ) / 2;
  const nx = Math.sin(slope);
  const ny = Math.cos(slope);
  const rcx = (RAMP.fromX + RAMP.toX) / 2;
  sea.timber.add(place(new THREE.BoxGeometry(rampLen, 0.1, rw), rcx - nx * 0.05, rise / 2 - ny * 0.05, rcz, 0, 0, -slope), C.deckDark, 'turn');
  colliders.push(place(new THREE.BoxGeometry(rampLen + 0.3, 0.5, rw), rcx - nx * 0.25, rise / 2 - ny * 0.25, rcz, 0, 0, -slope));
  for (const z of [PIER.minZ, PIER.maxZ]) {
    sea.stone.box(run, 0.34, 0.16, rcx, 0.16, z, C.concrete);
    colliders.push(boxCollider(rcx, 0.75, z, run, 1.5, 0.16));
    pierDetail.steel.beam([RAMP.fromX, 1.0, z], [RAMP.toX, 1.0 + rise, z], 0.05, C.rail);
    pierDetail.steel.box(0.07, 1.0, 0.07, RAMP.fromX, 0.5, z, C.rail);
  }

  deck(sea, colliders, PIER);
  deck(sea, colliders, BAY_N, C.deckDark);
  deck(sea, colliders, BAY_S, C.deckDark);
  for (const p of [PLATFORM.east, PLATFORM.north, PLATFORM.south]) deck(sea, colliders, p, 0x9aa3a8);

  // pier rails: the winch of the depth gauge stands in the gap on the north side
  rail(pierDetail, colliders, PIER.maxX, PIER.minZ, BAY_N.maxX, PIER.minZ, DECK, [7.2, 9.6]);
  rail(pierDetail, colliders, BAY_N.minX, PIER.minZ, PIER.minX, PIER.minZ);
  rail(pierDetail, colliders, PIER.maxX, PIER.maxZ, BAY_S.maxX, PIER.maxZ);
  rail(pierDetail, colliders, BAY_S.minX, PIER.maxZ, PIER.minX, PIER.maxZ);
  for (const [bay, edge] of [[BAY_N, BAY_N.minZ], [BAY_S, BAY_S.maxZ]] as const) {
    const inner = bay === BAY_N ? bay.maxZ : bay.minZ;
    rail(pierDetail, colliders, bay.minX, edge, bay.maxX, edge);
    rail(pierDetail, colliders, bay.minX, edge, bay.minX, inner);
    rail(pierDetail, colliders, bay.maxX, edge, bay.maxX, inner);
  }
  // the platform's outer edges
  const P = PLATFORM;
  rail(pierDetail, colliders, P.east.maxX, P.east.minZ, P.east.maxX, PIER.minZ);
  rail(pierDetail, colliders, P.east.maxX, PIER.maxZ, P.east.maxX, P.east.maxZ);
  // the north arm's outer rail opens at the divers' ladder (the way down is the ladder's own: see swim.ts)
  rail(pierDetail, colliders, P.north.minX, P.north.minZ, P.east.maxX, P.north.minZ, DECK, [LADDER.x - 0.55 - P.north.minX, LADDER.x + 0.55 - P.north.minX]);
  for (const sx of [-1, 1]) {
    const x = LADDER.x + sx * 0.26;
    // each side rail comes up out of the water, over the edge and down to the deck as a handhold
    sea.steel.cyl(0.028, 0.028, DECK + 1 - (SEA - 0.1), x, SEA - 0.1, LADDER.z - 0.12, C.rail, 6);
    sea.steel.cyl(0.028, 0.028, 1, x, DECK, LADDER.z + 0.45, C.rail, 6);
    sea.steel.box(0.056, 0.056, 0.63, x, DECK + 1, LADDER.z + 0.165, C.rail);
  }
  for (let y = DECK - 0.12; y > SEA; y -= 0.3) sea.steel.box(0.52, 0.035, 0.035, LADDER.x, y, LADDER.z - 0.12, C.rail);
  sea.paint.box(1.3, 0.02, 1, LADDER.x, DECK + 0.01, LADDER.z + 0.62, C.yellow);
  rail(pierDetail, colliders, P.south.minX, P.south.maxZ, P.east.maxX, P.south.maxZ);
  rail(pierDetail, colliders, P.north.minX, P.north.minZ, P.north.minX, P.north.maxZ);
  rail(pierDetail, colliders, P.south.minX, P.south.minZ, P.south.minX, P.south.maxZ);
  rail(pierDetail, colliders, P.east.minX, P.north.maxZ, P.east.minX, P.south.minZ);
  // yellow toe boards where the arms meet the submarine, and the gangway to the hatch
  sea.paint.box(P.north.maxX - P.north.minX, 0.14, 0.14, (P.north.minX + P.north.maxX) / 2, DECK + 0.07, P.north.maxZ - 0.07, C.yellow);
  const gx0 = HATCH.minX - 0.25;
  const gx1 = HATCH.maxX + 0.25;
  sea.paint.box(gx0 - P.south.minX, 0.14, 0.14, (P.south.minX + gx0) / 2, DECK + 0.07, P.south.minZ + 0.07, C.yellow);
  sea.paint.box(P.south.maxX - gx1, 0.14, 0.14, (gx1 + P.south.maxX) / 2, DECK + 0.07, P.south.minZ + 0.07, C.yellow);
  sea.steel.box(gx1 - gx0, 0.1, 1.5, (gx0 + gx1) / 2, DECK - 0.05, P.south.minZ - 0.6, 0x7d868c);

  // the lifting gantry over the submarine
  const top = 8.6;
  const cols: [number, number][] = [
    [-103.4, P.north.minZ + 0.6],
    [-103.4, P.south.maxZ - 0.6],
    [-93, P.north.minZ + 0.6],
    [-93, P.south.maxZ - 0.6],
  ];
  for (const [x, z] of cols) {
    sea.paint.box(0.5, top - DECK, 0.5, x, (top + DECK) / 2, z, C.yellow);
    sea.steel.box(0.9, 0.12, 0.9, x, DECK + 0.06, z, C.dark);
    colliders.push(boxCollider(x, 2, z, 0.6, 4, 0.6));
  }
  const span = P.south.maxZ - P.north.minZ - 1.2;
  for (const x of [-103.4, -93]) {
    sea.paint.box(0.5, 0.6, span + 0.5, x, top + 0.3, SUB.z, C.yellow);
    sea.steel.box(0.8, 0.5, 1.1, x, top - 0.25, SUB.z, C.dark);
    for (const dz of [-0.35, 0.35]) sea.steel.box(0.05, top - 0.5 - (SUB.y + SUB.b), 0.05, x, (top - 0.5 + SUB.y + SUB.b) / 2, SUB.z + dz, C.dark);
  }
  for (const z of [P.north.minZ + 0.6, P.south.maxZ - 0.6]) sea.paint.box(10.4, 0.4, 0.4, -98.2, top + 0.3, z, C.yellow);
  // the cradle the submarine rests on
  for (const x of [-105.5, -100, -94.5]) {
    sea.steel.box(0.5, 0.5, SUB.a * 2 + 1.4, x, SUB.y - SUB.b - 0.05, SUB.z, C.dark);
    for (const side of [-1, 1]) sea.steel.box(0.5, 1.5, 0.4, x, SUB.y - SUB.b + 0.6, SUB.z + side * (SUB.a + 0.3), C.dark);
  }

  // pier fittings: lamp posts, life rings and a bench or two
  for (const [x, z] of [[-61, PIER.maxZ - 0.25], [-70.5, PIER.minZ + 0.25], [-82, PIER.maxZ - 0.25], [-95, P.south.maxZ - 0.3], [-95, P.north.minZ + 0.3]] as const) {
    pierDetail.steel.cyl(0.05, 0.07, 3.6, x, DECK, z, C.dark, 8);
    pierDetail.steel.box(0.5, 0.08, 0.22, x, DECK + 3.6, z + (z > 1 ? -0.2 : 0.2), C.dark);
    pierDetail.paint.box(0.36, 0.03, 0.16, x, DECK + 3.55, z + (z > 1 ? -0.22 : 0.22), 0xfff4d6);
    colliders.push(cylinderCollider(x, z, 0.1, 2.4, DECK));
  }
  for (const [x, z, ry] of [[-68, PIER.maxZ - 0.06, 0], [-84.06, 7, Math.PI / 2], [-90, P.north.minZ + 0.06, 0]] as const) {
    const ring = new THREE.TorusGeometry(0.3, 0.08, 6, 14);
    pierDetail.paint.add(place(ring, x, DECK + 0.72, z, 0, ry, 0), C.orange);
  }
  for (const [x, z] of [[-78.6, BAY_S.minZ + 1.2], [-73.4, BAY_N.maxZ - 1.2]] as const) {
    pierDetail.timber.box(0.5, 0.06, 1.6, x, DECK + 0.45, z, 0xa07848);
    pierDetail.steel.box(0.4, 0.42, 0.06, x, DECK + 0.21, z - 0.6, C.dark);
    pierDetail.steel.box(0.4, 0.42, 0.06, x, DECK + 0.21, z + 0.6, C.dark);
    colliders.push(boxCollider(x, DECK + 0.25, z, 0.5, 0.5, 1.6));
  }

  /* ---- the research ship, moored along the south quay with her bow to the south ---- */
  const sx = (SHIP.minX + SHIP.maxX) / 2;
  const hb = (SHIP.maxX - SHIP.minX) / 2;
  const len = SHIP.maxZ - SHIP.minZ;
  const outline = new THREE.Shape();
  // drawn with y = -z, because the extrusion is then stood upright
  outline.moveTo(-hb * 0.82, 0);
  outline.lineTo(hb * 0.82, 0);
  outline.quadraticCurveTo(hb, -len * 0.08, hb, -len * 0.3);
  outline.quadraticCurveTo(hb, -len * 0.75, 0, -len);
  outline.quadraticCurveTo(-hb, -len * 0.75, -hb, -len * 0.3);
  outline.quadraticCurveTo(-hb, -len * 0.08, -hb * 0.82, 0);
  const hull = new THREE.ExtrudeGeometry(outline, { depth: 3.6, bevelEnabled: false, curveSegments: 8 });
  hull.rotateX(-Math.PI / 2);
  sea.paint.add(place(hull, sx, SEA - 0.5, SHIP.minZ), C.hullBlue);
  const rim = new THREE.ExtrudeGeometry(outline, { depth: 0.5, bevelEnabled: false, curveSegments: 8 });
  rim.rotateX(-Math.PI / 2);
  sea.paint.add(place(rim, sx, SEA + 3.1, SHIP.minZ, 0, 0, 0, [1.02, 1, 1.004]), C.white);
  const deckY = SEA + 3.6;
  sea.paint.box(6.4, 2.6, 7.4, sx, deckY + 1.3, SHIP.minZ + 9.2, C.white);
  sea.paint.box(5.4, 2.3, 4, sx, deckY + 3.75, SHIP.minZ + 10.4, C.white);
  sea.glass.box(5.46, 0.9, 3.2, sx, deckY + 4.1, SHIP.minZ + 10.86, 0x8fb7c9);
  sea.steel.box(6, 0.14, 4.6, sx, deckY + 4.97, SHIP.minZ + 10.4, C.roof);
  sea.paint.cyl(0.75, 0.85, 2.1, sx, deckY + 2.6, SHIP.minZ + 6.6, C.orange, 12);
  sea.steel.cyl(0.06, 0.09, 4.6, sx, deckY + 5, SHIP.minZ + 10.4, C.dark, 6);
  sea.steel.box(2.2, 0.06, 0.06, sx, deckY + 8.6, SHIP.minZ + 10.4, C.dark);
  // the A-frame at her stern, for lifting gear over the side
  for (const side of [-1, 1]) sea.paint.beam([sx + side * 2.9, deckY, SHIP.minZ + 1.6], [sx + side * 2.2, deckY + 5.2, SHIP.minZ - 0.6], 0.34, C.orange);
  sea.paint.box(4.9, 0.34, 0.34, sx, deckY + 5.2, SHIP.minZ - 0.6, C.orange);
  sea.steel.box(0.05, 2.4, 0.05, sx, deckY + 3.9, SHIP.minZ - 0.6, C.dark);
  // a deck crane and cargo on the foredeck
  sea.paint.cyl(0.3, 0.38, 2.2, sx - 1.6, deckY, SHIP.minZ + 15.4, C.orange, 10);
  sea.paint.beam([sx - 1.6, deckY + 2.1, SHIP.minZ + 15.4], [sx + 1.4, deckY + 3.6, SHIP.minZ + 18.2], 0.26, C.orange);
  sea.timber.box(1.5, 1.1, 2.2, sx + 1.7, deckY + 0.55, SHIP.minZ + 14.6, 0xb8935f);
  sea.steel.box(2.2, 1.3, 1.3, sx - 0.4, deckY + 0.65, SHIP.minZ + 17.6, 0x6f8894);
  // mooring lines
  for (const z of [SHIP.minZ + 1.5, SHIP.maxZ - 6]) sea.timber.beam([SHIP.maxX - 0.3, deckY - 0.1, z], [QUAY + 1.2, 0.45, z < 20 ? 10 : 28], 0.05, C.rope);
}
