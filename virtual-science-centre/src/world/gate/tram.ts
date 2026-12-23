// The stop: the tram the student has just stepped off, its shelter, and the mouth of the tunnel it came out of.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { shrub } from './green';
import type { Batch, Kit } from '../campus/base/kit';
import { SHELTER, STREET, TRAM } from './layout';

const TEAL = 0x15806c;
const CREAM = 0xf3efe4;
const DARK = 0x23272d;

/** A prism: an outline in the x-y plane (metres along the tram, metres up) drawn out across the tram's width. */
function prism(points: [number, number][], width: number, z: number): THREE.BufferGeometry {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 4 });
  return g.translate(0, 0, z - (width - 0.16) / 2);
}

export function buildTram(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const T = TRAM;
  const x0 = T.x - T.length / 2;
  const x1 = T.x + T.length / 2;
  const H = T.height;
  const W = T.width;
  const z = T.z;
  const near = z - W / 2; // the side at the stop
  const d0 = T.door - T.doorWidth / 2;
  const d1 = T.door + T.doorWidth / 2;
  const floor = 0.32;
  const sill = 1.12;
  const head = 2.45;

  /* ---- the body in bands: teal skirt, dark windows, cream roof. The door in the side at the stop stands open, so the bands stop at it ---- */
  // the slope of the two ends at a height
  const nose = (y: number) => (y < sill ? 0.1 * ((sill - y) / sill) : 0.62 * ((y - sill) / (H - sill)) ** 1.35);
  const band = (y0: number, y1: number, colour: number, batch: 'paint' | 'glass', width: number) => {
    const mid = (y0 + y1) / 2;
    const e0 = nose(y0);
    const em = nose(mid);
    const e1 = nose(y1);
    const pieces: [number, number, number, number][] = [
      // west of the door, east of the door, and behind it: [from, to, width, middle]
      [x0, d0, width, z],
      [d1, x1, width, z],
      [d0, d1, 0.35, z + width / 2 - 0.175],
    ];
    for (const [a, c, w, at] of pieces) {
      const l0 = a === x0 ? [e0, em, e1] : [0, 0, 0];
      const l1 = c === x1 ? [e0, em, e1] : [0, 0, 0];
      const i = 0.08;
      const g = prism([[a + l0[0] + i, y0 + i], [c - l1[0] - i, y0 + i], [c - l1[1] - i, mid], [c - l1[2] - i, y1 - i], [a + l0[2] + i, y1 - i], [a + l0[1] + i, mid]], w, at);
      b[batch].add(g, colour, batch === 'glass' ? 'keep' : 'box');
    }
  };
  band(0.16, sill, TEAL, 'paint', W);
  band(sill - 0.02, head, 0x9fb6c2, 'glass', W - 0.08);
  band(head - 0.02, H, CREAM, 'paint', W);
  // a cream line along the skirt, and pillars between the windows
  for (const s of [-1, 1]) {
    const at = z + s * (W / 2 + 0.005);
    for (const [a, c] of s < 0 ? [[x0 + 0.25, d0 - 0.05], [d1 + 0.05, x1 - 0.25]] : [[x0 + 0.25, x1 - 0.25]]) b.paint.box(c - a, 0.07, 0.02, (a + c) / 2, 0.98, at, 0xf2c230);
    for (let x = x0 + 1.5; x < x1 - 1; x += 1.72) if (s > 0 || x < d0 - 0.15 || x > d1 + 0.15) b.paint.box(0.11, head - sill, 0.05, x, (sill + head) / 2, z + s * (W / 2 - 0.03), DARK);
  }

  /* ---- the open door: a lit floor, a pole, two seats and the edges of the leaves ---- */
  b.paint.box(d1 - d0, 0.06, W - 0.4, T.door, floor, z - 0.12, 0x6c747c);
  b.steel.box(d1 - d0, 0.05, 0.14, T.door, floor + 0.01, near + 0.05, 0xe2a91a);
  for (const x of [d0 + 0.01, d1 - 0.01]) b.paint.box(0.03, head + 0.3 - floor, W - 0.4, x, (floor + head + 0.3) / 2, z - 0.12, 0xdfe6e4);
  b.lamp.box(d1 - d0 - 0.2, 0.04, W - 0.8, T.door, head + 0.3, z - 0.1, 0xfff3d8);
  b.paint.box(d1 - d0, H - head - 0.34, W - 0.3, T.door, (H + head + 0.34) / 2, z - 0.1, CREAM);
  b.steel.cyl(0.025, 0.025, head - floor + 0.3, T.door, floor, z + 0.1, 0xe2a91a, 8);
  for (const s of [-1, 1]) {
    b.paint.box(0.62, 0.09, 0.45, T.door + s * 0.4, 0.78, z + W / 2 - 0.58, 0x2f5fa8);
    b.paint.box(0.62, 0.55, 0.08, T.door + s * 0.4, 1.08, z + W / 2 - 0.4, 0x2f5fa8);
    // the two leaves, slid back along the outside
    const cx = s < 0 ? d0 - 0.4 : d1 + 0.4;
    b.paint.box(0.78, head - 0.2, 0.045, cx, (head + 0.2) / 2 + 0.05, near - 0.035, TEAL);
    b.glass.box(0.5, 1.25, 0.05, cx, 1.68, near - 0.04, 0xb8ccd6);
  }

  /* ---- ends: lamps, bumper, windscreen wiper; the front looks east ---- */
  for (const [x, s] of [[x1, 1], [x0, -1]]) {
    b.paint.box(0.16, 0.24, W - 0.3, x - s * 0.05, 0.34, z, DARK);
    for (const side of [-1, 1]) b[s > 0 ? 'lamp' : 'paint'].add(place(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14).rotateZ(Math.PI / 2), x, 0.78, z + side * 0.82), s > 0 ? 0xfff6df : 0xd8402f);
  }
  const board = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#15181c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffb52e';
    c.font = `800 ${h * 0.56}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Science Centre', w / 2, h * 0.54);
  };
  const lean = Math.atan2(nose(3.1) - nose(2.6), 0.5);
  b.paint.box(0.07, 0.42, 1.9, x1 - nose(2.8) + 0.03, 2.8, z, 0x15181c);
  b.plates.add(1.8, 0.34, [x1 - nose(2.8) + 0.075, 2.8, z], board, { ry: Math.PI / 2, rx: -lean * 0, px: 220 });
  b.plates.add(1.8, 0.3, [T.x - 2, 2.72, near - 0.012], board, { ry: Math.PI, px: 220 });

  /* ---- roof: equipment boxes and the arm that takes current from the wire ---- */
  b.paint.box(2.6, 0.26, 1.5, T.x - 3, H + 0.1, z, 0xc9cdd0);
  b.paint.box(1.8, 0.22, 1.5, T.x + 3.4, H + 0.09, z, 0xc9cdd0);
  const wire = 5.1;
  b.steel.beam([T.x - 0.9, H, z], [T.x + 0.5, H + 0.95, z], 0.05, DARK);
  b.steel.beam([T.x + 0.5, H + 0.95, z], [T.x - 0.4, wire - 0.04, z], 0.04, DARK);
  b.steel.box(0.08, 0.05, 1.3, T.x - 0.4, wire - 0.03, z, DARK);
  b.steel.box(x1 + 1.5 - STREET.minX, 0.025, 0.025, (x1 + 1.5 + STREET.minX) / 2, wire, z, DARK);
  // the wire hangs from two masts on the far pavement
  for (const x of [46.5, 57.4]) {
    b.steel.cyl(0.07, 0.09, 5.7, x, 0, STREET.maxZ + 0.55, DARK, 10);
    b.steel.beam([x, 5.45, STREET.maxZ + 0.55], [x, 5.3, z - 0.3], 0.05, DARK);
    b.steel.box(0.03, 0.2, 0.03, x, 5.2, z, DARK);
    colliders.push(boxCollider(x, 1.5, STREET.maxZ + 0.55, 0.2, 3, 0.2));
  }

  /* ---- what the student walks into: the two ends of the body and the far side of the door's lobby ---- */
  colliders.push(boxCollider((x0 + d0) / 2, H / 2, z, d0 - x0, H, W));
  colliders.push(boxCollider((d1 + x1) / 2, H / 2, z, x1 - d1, H, W));
  colliders.push(boxCollider(T.door, H / 2, z + W / 2 - 0.35, d1 - d0, H, 0.7));
  // up into the lobby: a short ramp under the sill
  colliders.push(place(new THREE.BoxGeometry(d1 - d0, 0.04, 1.0), T.door, floor / 2 - 0.02, near - 0.38, -Math.atan2(floor, 0.95), 0, 0));
  colliders.push(boxCollider(T.door, floor / 2, z - 0.05, d1 - d0, floor + 0.05, W - 0.1));
}

export function buildShelter(b: Batches, pane: Batch, colliders: THREE.BufferGeometry[]): void {
  const S = SHELTER;
  const back = S.z - S.depth / 2;
  const h = 2.55;
  // roof: a thin slab that leans back, on four posts, with a lit strip under its front edge
  b.paint.add(place(new THREE.BoxGeometry(S.width + 0.7, 0.12, S.depth + 0.9), S.x, h + 0.08, S.z + 0.12, 0.05), TEAL);
  b.timber.add(place(new THREE.BoxGeometry(S.width + 0.5, 0.03, S.depth + 0.7), S.x, h + 0.005, S.z + 0.12, 0.05), 0xc49762, 'box');
  b.lamp.box(S.width - 0.4, 0.04, 0.12, S.x, h - 0.03, S.z + 0.45, 0xfff3d8);
  for (const s of [-1, 1]) {
    b.steel.box(0.09, h, 0.09, S.x + s * (S.width / 2), h / 2, back, DARK);
    b.steel.box(0.09, h, 0.09, S.x + s * (S.width / 2), h / 2, back + 1.35, DARK);
    colliders.push(boxCollider(S.x + s * (S.width / 2), 1.3, back + 0.7, 0.12, 2.6, 1.5));
    // glass ends in steel frames
    pane.box(0.03, 1.7, 1.1, S.x + s * (S.width / 2), 1.3, back + 0.68);
  }
  // the back: glass over a timber bench, with the plan of the line in the middle
  for (const s of [-1, 1]) pane.box(1.7, 1.7, 0.03, S.x + s * 1.78, 1.35, back);
  for (const y of [0.45, 2.24]) b.steel.box(S.width, 0.07, 0.07, S.x, y, back, DARK);
  colliders.push(boxCollider(S.x, 1.3, back, S.width, 2.6, 0.14));
  for (let i = 0; i < 4; i++) b.timber.box(S.width - 0.9, 0.04, 0.095, S.x, 0.46, back + 0.24 + i * 0.115, 0xa67c50, 0, 'turn');
  for (const x of [-1.8, 0, 1.8]) b.steel.box(0.06, 0.44, 0.42, S.x + x, 0.22, back + 0.42, DARK);
  colliders.push(boxCollider(S.x, 0.3, back + 0.4, S.width - 0.9, 0.6, 0.5));
  b.paint.box(1.75, 1.15, 0.06, S.x, 1.5, back + 0.02, DARK);
  const face = (c: CanvasRenderingContext2D, w: number, h2: number) => {
    c.fillStyle = '#f6f3ea';
    c.fillRect(0, 0, w, h2);
    c.fillStyle = '#146b5a';
    c.fillRect(0, 0, w, h2 * 0.24);
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `800 ${h2 * 0.13}px ${FONT}`;
    c.fillText('Science Centre', w * 0.05, h2 * 0.125);
    // one line, with this stop at its end
    c.strokeStyle = '#146b5a';
    c.lineWidth = h2 * 0.035;
    c.beginPath();
    c.moveTo(w * 0.08, h2 * 0.5);
    c.lineTo(w * 0.9, h2 * 0.5);
    c.stroke();
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i === 4 ? '#f2c230' : '#ffffff';
      c.lineWidth = h2 * 0.02;
      c.beginPath();
      c.arc(w * (0.08 + i * 0.205), h2 * 0.5, h2 * (i === 4 ? 0.06 : 0.04), 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.fillStyle = '#14213a';
    c.textAlign = 'right';
    c.font = `700 ${h2 * 0.085}px ${BODY}`;
    c.fillText('You are here', w * 0.95, h2 * 0.65);
    c.textAlign = 'left';
    c.fillText('This is the last stop.', w * 0.05, h2 * 0.8);
    c.fillText('The way in is through the arch.', w * 0.05, h2 * 0.92);
  };
  b.plates.add(1.65, 1.05, [S.x, 1.5, back + 0.055], face, { px: 260 });
  // the stop's flag, on a post at the edge of the platform
  const px = S.x + S.width / 2 + 1.1;
  const pz = STREET.minZ - 0.75;
  b.steel.cyl(0.045, 0.05, 3, px, 0, pz, DARK, 10);
  b.paint.box(0.72, 0.72, 0.05, px, 2.62, pz, TEAL);
  const flag = (c: CanvasRenderingContext2D, w: number, h2: number) => {
    c.fillStyle = '#146b5a';
    c.fillRect(0, 0, w, h2);
    // a tram from the front
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.roundRect(w * 0.3, h2 * 0.12, w * 0.4, h2 * 0.5, w * 0.08);
    c.fill();
    c.fillStyle = '#146b5a';
    c.beginPath();
    c.roundRect(w * 0.355, h2 * 0.19, w * 0.29, h2 * 0.2, w * 0.03);
    c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(w * (0.5 + s * 0.12), h2 * 0.52, w * 0.035, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.font = `800 ${h2 * 0.2}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('TRAM', w / 2, h2 * 0.8);
  };
  for (const s of [-1, 1]) b.plates.add(0.68, 0.68, [px, 2.62, pz + s * 0.03], flag, { ry: s < 0 ? Math.PI : 0, px: 260 });
  colliders.push(boxCollider(px, 1.4, pz, 0.12, 2.8, 0.12));
}

/** The mouth of the tunnel in the west: a concrete frame against the launch pad's grass bank, dark inside, with shrubs on top. */
export function buildTunnel(b: Batches, k: Kit, colliders: THREE.BufferGeometry[]): void {
  const S = STREET;
  const x0 = 39.05;
  const x1 = 41.1;
  const top = 5.9;
  const clear = 5.35;
  const wall = 0.7;
  const cx = (x0 + x1) / 2;
  const [z0, z1] = [S.minZ - 0.25, S.maxZ + 0.25];
  const zc = (z0 + z1) / 2;
  for (const z of [z0 - wall / 2, z1 + wall / 2]) {
    b.stone.box(x1 - x0, clear, wall, cx, clear / 2, z, 0xcfcbc2);
    colliders.push(boxCollider(cx, clear / 2, z, x1 - x0, clear, wall));
  }
  b.stone.box(x1 - x0, top - clear, z1 - z0 + wall * 2, cx, (top + clear) / 2, zc, 0xcfcbc2);
  b.stone.box(x1 - x0 + 0.2, 0.18, z1 - z0 + wall * 2 + 0.2, cx, top + 0.09, zc, 0xb7b3aa);
  // inside it is dark: walls, roof and back painted black, a little lighter at the mouth
  const dark = 0x0b0d10;
  b.paint.box(0.05, clear, z1 - z0, x0 + 0.1, clear / 2, zc, dark);
  for (const [z, s] of [[z0, 1], [z1, -1]]) b.paint.box(x1 - x0 - 0.35, clear, 0.03, cx - 0.17, clear / 2, z + s * 0.02, 0x14171b);
  b.paint.box(x1 - x0 - 0.35, 0.03, z1 - z0, cx - 0.17, clear - 0.02, zc, 0x14171b);
  b.paint.box(x1 - x0 - 0.35, 0.02, z1 - z0, cx - 0.17, 0.034, zc, 0x1d2126);
  for (const z of [z0 + 0.6, z1 - 0.6]) b.lamp.box(0.5, 0.08, 0.14, x0 + 0.9, clear - 0.12, z, 0xfff0cc);
  colliders.push(boxCollider(x0 + 0.5, clear / 2, zc, 1, clear, z1 - z0));
  b.plates.add(
    3.4, 0.4, [x1 + 0.012, (top + clear) / 2, zc],
    (c, w, h) => {
      c.fillStyle = 'rgba(207,203,194,0.004)';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#3d4349';
      c.font = `800 ${h * 0.66}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('CITY LINE', w / 2, h * 0.55);
    },
    { ry: Math.PI / 2, px: 160 },
  );
  for (let z = z0; z < z1 + 0.4; z += 1.05) shrub(k, cx - 0.1 + (k.rnd() - 0.5) * 0.4, top + 0.12, z, 0.62 + k.rnd() * 0.2);
}
