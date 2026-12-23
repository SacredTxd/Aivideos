// The plaza's ground: the paved ways and their stone edges, the round place with its compass, and the street with
// its kerbs, tram track and road markings.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { AREA, CAMP_GAP, HOTEL_GAP, KIOSK, STREET, SUNDIAL, TRAM } from './layout';

const PALE = 0xd8d4cb;
const EDGE = 0xa9a59b;
const KERB = 0xc9c5bb;
const ASPHALT = 0x4a4e54;
const WHITE = 0xf2f1ea;
const YELLOW = 0xe6b422;

type P = [number, number];
interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** the pavement along the stop */
const STOP: Rect = { minX: 39.2, maxX: 65.8, minZ: 50.6, maxZ: STREET.minZ };
const TO_HOTEL: Rect = { minX: 56, maxX: AREA.maxX + 1.25, minZ: HOTEL_GAP.from - 0.3, maxZ: HOTEL_GAP.to + 0.6 };
const TO_CAMP: Rect = { minX: CAMP_GAP.from - 0.4, maxX: CAMP_GAP.to + 0.4, minZ: 50.6, maxZ: AREA.maxZ + 1.25 };
/** the pavement south of the street */
const SOUTH: Rect = { minX: 39.2, maxX: 65.8, minZ: STREET.maxZ, maxZ: 62.5 };
/** the walk along the wall of sizes, and the link from it to the way to the hotel */
const WALK: Rect = { minX: 51, maxX: AREA.maxX - 0.6, minZ: 31.0, maxZ: 33.6 };
const LINK: Rect = { minX: 74.4, maxX: AREA.maxX - 0.6, minZ: 33.6, maxZ: 43.8 };
/** from the round place to the arch and on to the opening */
const FUNNEL: P[] = [[39.0, 30.4], [51.8, 30.4], [52.6, 33.6], [57.6, 41.4], [52, 46], [43.2, 46], [39.0, 44.6]];
const RECTS = [STOP, TO_HOTEL, TO_CAMP, SOUTH, WALK, LINK];

/** the pad the kiosk stands on: a rectangle in its own turn */
const PAD = { w: 5.4, d: 5.6, ahead: 0.7 };

function inPolygon(poly: P[], x: number, z: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}
const inRect = (r: Rect, x: number, z: number, m: number): boolean => x > r.minX - m && x < r.maxX + m && z > r.minZ - m && z < r.maxZ + m;

/** True on the plaza's paving or its street, with a margin in metres. */
export function paved(x: number, z: number, margin = 0): boolean {
  if (RECTS.some((r) => inRect(r, x, z, margin))) return true;
  if (Math.hypot(x - SUNDIAL.x, z - SUNDIAL.z) < SUNDIAL.round + margin) return true;
  if (x < STREET.maxX + 4 && z > STREET.minZ - margin && z < STREET.maxZ + margin) return true;
  for (const [dx, dz] of margin ? [[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]] : [[0, 0]]) if (inPolygon(FUNNEL, x + dx, z + dz)) return true;
  const [s, c] = [Math.sin(KIOSK.yaw), Math.cos(KIOSK.yaw)];
  const [dx, dz] = [x - KIOSK.x, z - KIOSK.z];
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c - PAD.ahead;
  return Math.abs(lx) < PAD.w / 2 + margin && Math.abs(lz) < PAD.d / 2 + margin;
}

export function buildGround(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const flat = (w: number, d: number, x: number, z: number, y: number, ry = 0) => place(place(new THREE.PlaneGeometry(w, d), 0, 0, 0, -Math.PI / 2), x, y, z, 0, ry, 0);
  const rect = (r: Rect, y: number) => flat(r.maxX - r.minX, r.maxZ - r.minZ, (r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, y);
  const polygon = (poly: P[], y: number) => {
    // a shape stands in the x-y plane; laid down, its y runs along -z
    const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))));
    return g.rotateX(-Math.PI / 2).translate(0, y, 0);
  };
  const ring = (r0: number, r1: number, y: number) => place(new THREE.RingGeometry(r0, r1, 72, 1).rotateX(-Math.PI / 2), SUNDIAL.x, y, SUNDIAL.z);

  /* ---- paving. Where two pieces lie over each other they have the same height, colour and pattern, so nothing shows ---- */
  for (const r of [TO_HOTEL, TO_CAMP, SOUTH, WALK, LINK]) b.slabs.add(rect(r, 0.012), PALE);
  b.slabs.add(polygon(FUNNEL, 0.012), PALE);
  b.pavers.add(rect(STOP, 0.016), 0xf4efe6);
  b.slabs.add(flat(PAD.w, PAD.d, KIOSK.x + Math.sin(KIOSK.yaw) * PAD.ahead, KIOSK.z + Math.cos(KIOSK.yaw) * PAD.ahead, 0.0125, KIOSK.yaw), PALE);

  // the round place: a dark ring, warm pavers, a second ring and pale slabs in the middle
  const R = SUNDIAL.round;
  b.slabs.add(ring(R - 0.5, R, 0.024), 0x8f8b84);
  b.pavers.add(ring(4.6, R - 0.5, 0.022), 0xffffff);
  b.slabs.add(ring(4.2, 4.6, 0.024), 0x8f8b84);
  b.slabs.add(ring(0, 4.2, 0.022), 0xefece4);
  // a compass let into the slabs round the sundial
  b.plates.add(
    8, 8, [SUNDIAL.x, 0.03, SUNDIAL.z],
    (c, w) => {
      c.translate(w / 2, w / 2);
      const u = w / 8;
      c.strokeStyle = c.fillStyle = '#6d6a64';
      c.lineWidth = 0.05 * u;
      c.beginPath();
      c.arc(0, 0, 3.0 * u, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 72; i++) {
        c.save();
        c.rotate((i * Math.PI) / 36);
        const long = i % 18 === 0 ? 0 : i % 9 === 0 ? 0.42 : i % 3 === 0 ? 0.26 : 0.14;
        if (long) c.fillRect(-0.02 * u, -3.0 * u, 0.04 * u, long * u);
        c.restore();
      }
      c.font = `800 ${0.62 * u}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      ['N', 'E', 'S', 'W'].forEach((letter, i) => {
        c.save();
        c.rotate((i * Math.PI) / 2);
        c.fillText(letter, 0, -3.42 * u);
        c.beginPath();
        c.moveTo(0, -2.96 * u);
        c.lineTo(0.2 * u, -2.45 * u);
        c.lineTo(-0.2 * u, -2.45 * u);
        c.fill();
        c.restore();
      });
    },
    { rx: -Math.PI / 2, px: 90 },
  );

  /* ---- a stone edge wherever the paving meets a lawn: walked round in short steps, drawn where only one side is paved ---- */
  const edge = (from: P, to: P) => {
    const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.6));
    const [dx, dz] = [(to[0] - from[0]) / n, (to[1] - from[1]) / n];
    const len = Math.hypot(dx, dz);
    const side: P = [(-dz / len) * 0.12, (dx / len) * 0.12];
    let run: P | null = null;
    for (let i = 0; i <= n; i++) {
      const at: P = [from[0] + dx * (i + 0.5), from[1] + dz * (i + 0.5)];
      const lawn = i < n && paved(at[0] + side[0], at[1] + side[1]) !== paved(at[0] - side[0], at[1] - side[1]);
      const here: P = [from[0] + dx * i, from[1] + dz * i];
      if (lawn && !run) run = here;
      if (!lawn && run) {
        const l = Math.hypot(here[0] - run[0], here[1] - run[1]);
        b.stone.box(l + 0.02, 0.07, 0.14, (run[0] + here[0]) / 2, 0.02, (run[1] + here[1]) / 2, EDGE, Math.atan2(-(here[1] - run[1]), here[0] - run[0]));
        run = null;
      }
    }
  };
  for (const r of [TO_HOTEL, TO_CAMP, WALK, LINK, SOUTH, STOP]) {
    edge([r.minX, r.minZ], [r.maxX, r.minZ]);
    edge([r.maxX, r.minZ], [r.maxX, r.maxZ]);
    edge([r.maxX, r.maxZ], [r.minX, r.maxZ]);
    edge([r.minX, r.maxZ], [r.minX, r.minZ]);
  }
  FUNNEL.forEach((p, i) => edge(p, FUNNEL[(i + 1) % FUNNEL.length]));
  for (let i = 0; i < 60; i++) {
    const at = (k: number): P => [SUNDIAL.x + Math.cos((k * Math.PI) / 30) * R, SUNDIAL.z + Math.sin((k * Math.PI) / 30) * R];
    edge(at(i), at(i + 1));
  }

  /* ---- the street ---- */
  const S = STREET;
  const half = (S.maxZ - S.minZ) / 2;
  const mid = (S.minZ + S.maxZ) / 2;
  const road = new THREE.Shape();
  road.moveTo(S.minX, -S.minZ);
  road.lineTo(S.maxX, -S.minZ);
  road.absarc(S.maxX, -mid, half, Math.PI / 2, -Math.PI / 2, true);
  road.lineTo(S.minX, -S.maxZ);
  b.stone.add(new THREE.ShapeGeometry(road, 24).rotateX(-Math.PI / 2).translate(0, 0.022, 0), ASPHALT);
  // the paving between the rounded end of the street and the way to the camp
  const corner = new THREE.Shape();
  corner.moveTo(S.maxX, -S.minZ);
  corner.lineTo(65.8, -S.minZ);
  corner.lineTo(65.8, -S.maxZ);
  corner.lineTo(S.maxX, -S.maxZ);
  corner.absarc(S.maxX, -mid, half, -Math.PI / 2, Math.PI / 2, false);
  b.slabs.add(new THREE.ShapeGeometry(corner, 24).rotateX(-Math.PI / 2).translate(0, 0.012, 0), PALE);
  // kerbs, dropped where the crossing meets them
  const CROSS = { from: 58.1, to: 60.9 };
  for (const z of [S.minZ - 0.06, S.maxZ + 0.06])
    for (const [a, c, h] of [[S.minX, CROSS.from, 0.1], [CROSS.from, CROSS.to, 0.035], [CROSS.to, S.maxX, 0.1]]) b.stone.box(c - a, h, 0.2, (a + c) / 2, h / 2, z, KERB);
  for (let i = 0; i < 14; i++) {
    const a0 = -Math.PI / 2 + (i * Math.PI) / 14;
    const a1 = a0 + Math.PI / 14;
    const r = half + 0.06;
    b.stone.beam([S.maxX + Math.cos(a0) * r, 0.0, mid + Math.sin(a0) * r], [S.maxX + Math.cos(a1) * r, 0.0, mid + Math.sin(a1) * r], 0.2, KERB);
  }
  // bollards round the end, so that no one drives on to the plaza
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + 0.25 + (i * (Math.PI - 0.5)) / 6;
    const [x, z] = [S.maxX + Math.cos(a) * (half + 0.4), mid + Math.sin(a) * (half + 0.4)];
    b.steel.cyl(0.07, 0.08, 0.85, x, 0, z, 0x262a30, 10);
    b.steel.cyl(0.075, 0.075, 0.08, x, 0.68, z, 0xe2a91a, 10);
    colliders.push(boxCollider(x, 0.5, z, 0.16, 1, 0.16));
  }

  /* ---- road markings: painted flat on the street ---- */
  const paint = (w: number, d: number, x: number, z: number, colour: number) => b.stone.add(flat(w, d, x, z, 0.029), colour);
  for (let x = S.minX + 3; x < CROSS.from - 3; x += 3) paint(1.5, 0.1, x, mid, WHITE);
  // double yellow lines along the far kerb
  for (const z of [S.maxZ - 0.28, S.maxZ - 0.46]) paint(CROSS.from - 1.6 - S.minX, 0.08, (S.minX + CROSS.from - 1.6) / 2, z, YELLOW);
  // a zebra crossing between the stop and the far pavement, with the lines where traffic gives way
  for (let z = S.minZ + 0.45; z < S.maxZ - 0.3; z += 1.02) paint(CROSS.to - CROSS.from - 0.3, 0.52, (CROSS.from + CROSS.to) / 2, z + 0.06, WHITE);
  for (let z = S.minZ + 0.3; z < mid - 0.3; z += 0.5) paint(0.12, 0.3, CROSS.from - 0.45, z + 0.12, WHITE);
  for (let z = mid + 0.3; z < S.maxZ - 0.2; z += 0.5) paint(0.12, 0.3, CROSS.to + 0.45, z + 0.12, WHITE);
  // an arrow in the lane that leaves
  const arrow = new THREE.Shape();
  for (const [i, [x, z]] of ([[0, 0], [0.9, 0.42], [0.9, 0.1], [2.6, 0.1], [2.6, -0.1], [0.9, -0.1], [0.9, -0.42]] as P[]).entries()) if (i) arrow.lineTo(x, z); else arrow.moveTo(x, z);
  for (const x of [44, 52.5]) b.stone.add(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2).translate(x, 0.029, S.minZ + half * 1.5 - 0.1), WHITE);

  /* ---- the tram's track, let into its lane, with a stop block at the end ---- */
  const end = TRAM.x + TRAM.length / 2 + 1.1;
  for (const s of [-1, 1]) {
    const z = TRAM.z + s * 0.72;
    b.steel.add(flat(end - S.minX, 0.07, (S.minX + end) / 2, z, 0.031), 0xc9ced3);
    b.stone.add(flat(end - S.minX, 0.05, (S.minX + end) / 2, z - s * 0.06, 0.03), 0x23262b);
    b.paint.box(0.22, 0.3, 0.24, end, 0.15, z, YELLOW);
  }
  colliders.push(boxCollider(end, 0.4, TRAM.z, 0.24, 0.8, 1.7));
}
