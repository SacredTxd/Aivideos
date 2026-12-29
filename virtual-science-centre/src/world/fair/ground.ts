// The fair's lawn: paths, the ticket kiosk, striped stalls, poles with strings of lamps and bunting, and the
// two boards that show a ride's figures once it has been ridden. Everything here stands still and goes into
// the part's shared batches; only the boards' picture changes.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import { BODY, FONT } from '../campus/base/signs';
import { closed } from '../edges';
import type { Batches } from '../hall';
import { FAIR, strut } from './coaster';
import { AREA, BOARDS, FENCE_Z, KIOSK, PLATFORM, SQUARE, TOWER_AT } from './layout';
import { coasterBoard, towerBoard, type BoardText } from './boards.text';
import type { CoasterRun, TowerRun } from './rides.model';

export type P3 = [number, number, number];
const BULBS = [0xffd34d, 0xff6b5a, 0x4dc3ff, 0x7be08a, 0xffffff];
const FLAGS = [FAIR.purple, FAIR.yellow, FAIR.red, FAIR.teal, FAIR.cream];

/** A cord hung between two points, sagging in the middle, with lamps or flags along it. */
export function string(b: Batches, a: P3, c: P3, kind: 'lamps' | 'flags', sag = 0.55): void {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const at = (t: number): P3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
  const segs = Math.max(4, Math.round(len / 2.2));
  for (let i = 0; i < segs; i++) strut(b, at(i / segs), at((i + 1) / segs), 0.025, FAIR.dark);
  const dx = (c[0] - a[0]) / len;
  const dz = (c[2] - a[2]) / len;
  if (kind === 'lamps') {
    const n = Math.max(3, Math.round(len / 0.95));
    for (let i = 1; i < n; i++) {
      const p = at(i / n);
      b.paint.add(place(new THREE.OctahedronGeometry(0.085), p[0], p[1] - 0.1, p[2]), BULBS[i % BULBS.length]);
    }
  } else {
    const n = Math.max(4, Math.round(len / 0.5));
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5) / n);
      // a pennant: a triangle hanging from the cord, seen from both sides
      const w = 0.17;
      const g = new THREE.BufferGeometry();
      const l: P3 = [p[0] - dx * w, p[1], p[2] - dz * w];
      const r: P3 = [p[0] + dx * w, p[1], p[2] + dz * w];
      const tip: P3 = [p[0], p[1] - 0.34, p[2]];
      g.setAttribute('position', new THREE.Float32BufferAttribute([...l, ...tip, ...r, ...l, ...r, ...tip], 3));
      g.computeVertexNormals();
      b.paint.add(g, FLAGS[i % FLAGS.length]);
    }
  }
}

/** A tall striped pole with a ball on top. Returns the point strings are tied to. */
export function pole(b: Batches, colliders: THREE.BufferGeometry[], x: number, z: number, height = 5.2): P3 {
  const bands = Math.round(height / 0.87);
  for (let i = 0; i < bands; i++) {
    const g = new THREE.CylinderGeometry(0.07, 0.07, height / bands, 6, 1, true);
    b.paint.add(place(g, x, ((i + 0.5) * height) / bands, z), i % 2 ? FAIR.cream : FAIR.purple);
  }
  b.paint.add(place(new THREE.IcosahedronGeometry(0.15, 1), x, height + 0.12, z), FAIR.yellow);
  b.stone.cyl(0.22, 0.26, 0.16, x, 0, z, 0xcfc9bc, 8);
  colliders.push(cylinderCollider(x, z, 0.2, 2.4));
  return [x, height - 0.1, z];
}

/** A stall: a counter under a striped awning, open at the front. Built facing +z, then turned. */
export function stall(b: Batches, colliders: THREE.BufferGeometry[], x: number, z: number, yaw: number, c0: number, c1: number, goods: number[]): void {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const all = [b.paint, b.timber, b.stone];
  for (const k of all) k.xf = m;
  const W = 3.2;
  const D = 2.1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.paint.box(0.09, 2.5, 0.09, (sx * W) / 2, 1.25, (sz * D) / 2, FAIR.cream);
  // counter on three sides and a back wall
  b.timber.box(W, 0.07, 0.42, 0, 1.0, D / 2 - 0.1, 0xb98a5a, 0, 'turn');
  b.paint.box(W, 0.96, 0.06, 0, 0.48, D / 2 - 0.1, c0);
  for (const sx of [-1, 1]) b.paint.box(0.06, 0.96, D, (sx * W) / 2, 0.48, 0, c0);
  b.paint.box(W, 2.4, 0.06, 0, 1.2, -D / 2, c1);
  // shelves of prizes on the back wall
  for (const y of [1.25, 1.75]) b.timber.box(W - 0.3, 0.04, 0.24, 0, y, -D / 2 + 0.15, 0xb98a5a, 0, 'turn');
  goods.forEach((colour, i) => b.paint.add(place(new THREE.IcosahedronGeometry(0.11, 0), -W / 2 + 0.4 + (i % 6) * 0.48, i < 6 ? 1.38 : 1.88, -D / 2 + 0.15), colour));
  // the awning: stripes that slope down to the front, and a scalloped edge
  const strips = 8;
  for (let i = 0; i < strips; i++) {
    const sx = -W / 2 - 0.15 + (i + 0.5) * ((W + 0.3) / strips);
    b.paint.add(place(new THREE.BoxGeometry((W + 0.3) / strips, 0.05, D + 0.9), sx, 2.62, 0.2, 0.16, 0, 0), i % 2 ? c1 : FAIR.cream);
    b.paint.box((W + 0.3) / strips, 0.22, 0.03, sx, 2.32, D / 2 + 0.64, i % 2 ? FAIR.cream : c1);
  }
  for (const k of all) k.xf = null;
  colliders.push(boxCollider(x, 1.2, z, W + 0.1, 2.4, D + 0.1, yaw));
}

function buildKiosk(b: Batches, colliders: THREE.BufferGeometry[]): P3 {
  const { x, z } = KIOSK;
  const W = 2.4;
  const strips = 8;
  for (let i = 0; i < strips; i++) {
    const sx = x - W / 2 + (i + 0.5) * (W / strips);
    const c = i % 2 ? FAIR.cream : FAIR.red;
    b.paint.box(W / strips, 1.05, 0.06, sx, 0.525, z + 1.0, c);
    b.paint.box(W / strips, 2.5, 0.06, sx, 1.25, z - 1.0, c);
    for (const s of [-1, 1]) b.paint.box(0.06, i < 4 ? 1.05 : 2.5, 2 / strips, x + (s * W) / 2, i < 4 ? 0.525 : 1.25, z - 1 + (i + 0.5) * (2 / strips), c);
  }
  for (const s of [-1, 1]) b.paint.box(0.09, 2.5, 0.09, x + (s * W) / 2, 1.25, z + 1.0, FAIR.cream);
  b.timber.box(W + 0.2, 0.06, 0.4, x, 1.08, z + 1.05, 0xb98a5a, 0, 'turn');
  // a pointed roof with a ball
  b.paint.add(place(new THREE.ConeGeometry(2.0, 1.1, 8, 1), x, 3.05, z, 0, Math.PI / 8, 0), FAIR.purple);
  b.paint.box(W + 0.5, 0.1, 2.5, x, 2.52, z, FAIR.yellow);
  b.paint.add(place(new THREE.IcosahedronGeometry(0.17, 1), x, 3.72, z), FAIR.yellow);
  b.plates.add(1.9, 0.42, [x, 2.2, z + 1.06], (c, w, h) => {
    c.fillStyle = '#5a1c66';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd34d';
    c.font = `800 ${h * 0.62}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('RIDES', w / 2, h * 0.54);
  }, { px: 300 });
  colliders.push(boxCollider(x, 1.3, z, W + 0.2, 2.6, 2.3));
  // a bunch of balloons tied to the corner
  const tie: P3 = [x - W / 2 - 0.1, 1.1, z + 1.05];
  [[-0.25, 2.5, 0.1, 0xff6b5a], [0.1, 2.75, -0.05, 0xffd34d], [-0.05, 2.35, 0.3, 0x4dc3ff], [0.3, 2.45, 0.2, 0x7be08a], [-0.4, 2.8, -0.15, FAIR.purple]].forEach(([dx, y, dz, colour]) => {
    b.paint.add(place(new THREE.IcosahedronGeometry(0.2, 1), tie[0] + dx, y, tie[2] + dz, 0, 0, 0, [1, 1.18, 1]), colour);
    strut(b, tie, [tie[0] + dx, y - 0.22, tie[2] + dz], 0.014, FAIR.dark);
  });
  return [x, 3.6, z];
}

/** A sign over a way in: two posts and a board with the ride's name on both faces. */
function rideSign(b: Batches, colliders: THREE.BufferGeometry[], a: [number, number], c: [number, number], text: string): void {
  const cx = (a[0] + c[0]) / 2;
  const cz = (a[1] + c[1]) / 2;
  const w = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
  for (const [x, z] of [a, c]) {
    b.paint.box(0.14, 3.5, 0.14, x, 1.75, z, FAIR.purple);
    colliders.push(cylinderCollider(x, z, 0.16, 2.4));
  }
  b.paint.box(w + 0.3, 0.74, 0.08, cx, 3.1, cz, FAIR.deep, yaw);
  const draw = (c2: CanvasRenderingContext2D, pw: number, ph: number) => {
    c2.fillStyle = '#5a1c66';
    c2.fillRect(0, 0, pw, ph);
    c2.strokeStyle = '#ffd34d';
    c2.lineWidth = ph * 0.06;
    c2.strokeRect(ph * 0.08, ph * 0.08, pw - ph * 0.16, ph - ph * 0.16);
    c2.fillStyle = '#ffffff';
    c2.font = `800 ${ph * 0.5}px ${FONT}`;
    c2.textAlign = 'center';
    c2.textBaseline = 'middle';
    c2.fillText(text, pw / 2, ph * 0.54, pw * 0.88);
  };
  const off = 0.046;
  b.plates.add(w + 0.2, 0.66, [cx + Math.sin(yaw) * off, 3.1, cz + Math.cos(yaw) * off], draw, { ry: yaw, px: 170 });
  b.plates.add(w + 0.2, 0.66, [cx - Math.sin(yaw) * off, 3.1, cz - Math.cos(yaw) * off], draw, { ry: yaw + Math.PI, px: 170 });
}

function bench(b: Batches, colliders: THREE.BufferGeometry[], x: number, z: number, yaw: number): void {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  b.timber.xf = b.paint.xf = m;
  b.timber.box(1.7, 0.06, 0.42, 0, 0.45, 0, 0xb98a5a, 0, 'turn');
  b.timber.box(1.7, 0.36, 0.05, 0, 0.78, -0.2, 0xb98a5a, 0, 'turn');
  for (const s of [-1, 1]) b.paint.box(0.06, 0.95, 0.44, s * 0.75, 0.475, -0.02, FAIR.purple);
  b.timber.xf = b.paint.xf = null;
  colliders.push(boxCollider(x, 0.5, z, 1.8, 1, 0.5, yaw));
}

/**
 * A clipped hedge where the ground lies on the museum's outer edge, in the thickness of the unseen wall there, and a row
 * of trees inside it on the three sides away from the museum, so the rides do not stand against an empty lawn.
 */
export function buildEdge(green: Batch, trunks: Batch, colliders: THREE.BufferGeometry[]): void {
  const A = AREA;
  const H = 2.1;
  const shade = (v: THREE.Vector3, c: THREE.Color) => {
    const t = 0.8 + 0.2 * Math.sin(v.x * 0.9) * Math.sin(v.z * 0.8 + 1.3);
    c.setRGB(t * 0.92, t, t * 0.86).multiplyScalar(0.55 + 0.45 * Math.min(1, Math.max(0, v.y / 1.6)));
  };
  const hedge = (x0: number, z0: number, x1: number, z1: number) => {
    const w = Math.abs(x1 - x0) + 1;
    const d = Math.abs(z1 - z0) + 1;
    green.add(place(new THREE.BoxGeometry(w, H, d, Math.max(1, Math.round(w / 6)), 1, Math.max(1, Math.round(d / 6))), (x0 + x1) / 2, H / 2, (z0 + z1) / 2), 0xffffff, 'box', shade);
  };
  for (const c of closed(A)) {
    const at = c.at + (c.side === 'n' || c.side === 'w' ? -0.5 : 0.5);
    if (c.side === 'n' || c.side === 's') hedge(c.from - 0.5, at, c.to + 0.5, at);
    else hedge(at, c.from - 0.5, at, c.to + 0.5);
  }
  // trees: tall and narrow, standing just inside the hedge
  const tree = (x: number, z: number, i: number) => {
    const tall = 6.5 + ((i * 37) % 10) * 0.32;
    const wide = 1.25 + ((i * 53) % 7) * 0.07;
    trunks.cyl(0.13, 0.19, 1.5, x, 0, z, 0x6b4a33, 5);
    colliders.push(cylinderCollider(x, z, 0.25, 3));
    green.add(place(new THREE.SphereGeometry(1, 8, 6), x, 1.1 + tall / 2, z, 0, i * 1.3, 0, [wide, tall / 2, wide]), 0xffffff, 'box', (v, c) => {
      const t = 0.72 + 0.28 * Math.min(1, Math.max(0, (v.y - 1) / tall));
      c.setRGB(t * 0.8, t * 0.95, t * 0.72);
    });
  };
  let i = 0;
  for (let x = A.minX + 4; x < A.maxX - 2; x += 7.4) tree(x, A.minZ + 1.9, i++);
  // (none beside the carnival's square: the benches of the food court stand there)
  for (let z = A.minZ + 9; z < SQUARE.minZ - 1; z += 7.4) tree(A.minX + 1.9, z, i++);
  for (let z = A.minZ + 9; z < A.maxZ - 14; z += 7.4) tree(A.maxX - 1.9, z, i++);
}

export function buildGround(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const T = TOWER_AT;
  /* ---- paths: from the way in to the foot of the ramp, and east to the drop tower ---- */
  const flat = (x0: number, x1: number, z0: number, z1: number) => b.pavers.box(x1 - x0, 0.03, z1 - z0, (x0 + x1) / 2, 0.015, (z0 + z1) / 2, 0xffffff);
  flat(23, 29, -122.3, AREA.maxZ + 0.4);
  flat(PLATFORM.maxX + PLATFORM.rampLength - 1.5, 31, FENCE_Z, -122.3);
  flat(29, T.x + 2.4, -114, -111.2);
  flat(T.x - 2, T.x + 2, T.z + T.fence - 0.6, -114);

  /* ---- the kiosk, three stalls and two benches ---- */
  const kiosk = buildKiosk(b, colliders);
  stall(b, colliders, -14, -113.2, 1.1, FAIR.teal, FAIR.yellow, [0xff6b5a, 0xffd34d, 0x4dc3ff, 0x7be08a, 0xffffff, FAIR.purple, 0xffd34d, 0x4dc3ff, 0xff6b5a]);
  stall(b, colliders, 9.5, -110.6, Math.PI, FAIR.red, FAIR.purple, [0x7be08a, 0xffffff, 0xffd34d, 0xff6b5a, 0x4dc3ff, FAIR.yellow, 0xffffff, 0x7be08a]);
  stall(b, colliders, 39.5, -109.2, Math.PI, FAIR.purple, FAIR.teal, [0xffd34d, 0x4dc3ff, 0xff6b5a, 0xffffff, 0x7be08a, FAIR.red, 0x4dc3ff]);
  bench(b, colliders, 21.3, -112.4, Math.PI / 2);
  bench(b, colliders, 47.2, -110.2, Math.PI);

  /* ---- poles, strings of lamps and bunting ---- */
  const p1 = pole(b, colliders, 22.3, -115.2);
  const p2 = pole(b, colliders, 29.7, -115.2);
  const p3 = pole(b, colliders, 22.3, -121.6);
  const p4 = pole(b, colliders, 29.7, -121.6);
  const p5 = pole(b, colliders, 7.6, -123.6);
  const p6 = pole(b, colliders, 6, -111.5);
  const p7 = pole(b, colliders, 49, -110.4);
  const p8 = pole(b, colliders, -11.5, -124.2);
  string(b, p1, p2, 'flags', 0.4);
  string(b, p3, p4, 'flags', 0.4);
  string(b, p1, p3, 'lamps');
  string(b, p2, p4, 'lamps');
  string(b, p3, p5, 'lamps', 0.9);
  string(b, p5, p6, 'lamps', 0.7);
  string(b, p2, kiosk, 'flags', 0.3);
  // (nothing is strung across the front of an exhibit: the stations' cameras look in from the south)
  string(b, p7, [T.x - 2, 3.4, T.z + 4.8], 'flags', 0.6);
  string(b, p7, [47.2, 1.0, -110.2], 'lamps', 0.2);
  string(b, p5, p8, 'flags', 1.1);
  string(b, p8, [-14, 2.6, -113.2], 'lamps', 0.7);
  // a banner over the path
  b.paint.box(7.2, 1.0, 0.06, 26, 4.25, -115.2, FAIR.deep);
  for (const face of [1, -1]) {
    b.plates.add(
      7.0,
      0.86,
      [26, 4.25, -115.2 + face * 0.04],
      (c, w, h) => {
        c.fillStyle = '#8c2a98';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffd34d';
        for (let i = 0; i < 26; i++) {
          c.beginPath();
          c.arc((i + 0.5) * (w / 26), h * 0.1, h * 0.045, 0, Math.PI * 2);
          c.arc((i + 0.5) * (w / 26), h * 0.9, h * 0.045, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#ffffff';
        c.font = `800 ${h * 0.56}px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(face === 1 ? 'FUN FAIR' : 'SEE YOU AGAIN', w / 2, h * 0.53, w * 0.9);
      },
      // (all the fair's plates share one texture: these two long ones are kept to half its width each)
      { ry: face === 1 ? 0 : Math.PI, px: 145 },
    );
  }

  /* ---- the names of the two rides, over their ways in ---- */
  rideSign(b, colliders, [PLATFORM.maxX + PLATFORM.rampLength, FENCE_Z], [PLATFORM.landingMaxX, FENCE_Z], 'ROLLER COASTER');
  const half = (0.5 * Math.PI * 2) / 8;
  rideSign(b, colliders, [T.x - Math.sin(half) * T.fence, T.z + Math.cos(half) * T.fence], [T.x + Math.sin(half) * T.fence, T.z + Math.cos(half) * T.fence], 'DROP TOWER');

  /* ---- the posts and frames of the two boards ---- */
  for (const at of [BOARDS.coaster, BOARDS.tower]) {
    const m = new THREE.Matrix4().makeRotationY(at.yaw).setPosition(at.x, 0, at.z);
    b.paint.xf = b.steel.xf = m;
    for (const s of [-1, 1]) b.steel.box(0.08, 2.45, 0.08, s * (BOARD.w / 2 - 0.1), 1.225, -0.06, FAIR.dark);
    b.paint.box(BOARD.w + 0.12, BOARD.h + 0.12, 0.05, 0, BOARD.y, -0.005, FAIR.deep);
    b.paint.xf = b.steel.xf = null;
    colliders.push(boxCollider(at.x, 1.2, at.z, BOARD.w + 0.2, 2.4, 0.3, at.yaw));
  }
}

/* ----------------------------------------------------------------------------------------------------------
 * The two boards
 * -------------------------------------------------------------------------------------------------------- */

const BOARD = { w: 2.5, h: 1.6, y: 1.6 };
const PX = 400;

/** How many lines the text takes at the font now set. */
function lines(c: CanvasRenderingContext2D, text: string, width: number): number {
  let n = 0;
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > width && line) {
      n += 1;
      line = word;
    } else line = next;
  }
  return n + (line ? 1 : 0);
}

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number): number {
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > width && line) {
      c.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else line = next;
  }
  if (line) c.fillText(line, x, y);
  return y + lineHeight;
}

export class RideBoards {
  readonly object: THREE.Mesh;
  private canvas = document.createElement('canvas');
  private c: CanvasRenderingContext2D;
  private map: THREE.CanvasTexture;
  private w = Math.round(BOARD.w * PX);
  private h = Math.round(BOARD.h * PX);

  constructor() {
    this.canvas.width = this.w;
    this.canvas.height = this.h * 2;
    this.c = this.canvas.getContext('2d')!;
    const parts: THREE.BufferGeometry[] = [];
    [BOARDS.coaster, BOARDS.tower].forEach((at, i) => {
      const g = new THREE.PlaneGeometry(BOARD.w, BOARD.h);
      const uv = g.attributes.uv;
      // the top half of the picture is the roller coaster's, the bottom half the drop tower's
      for (let k = 0; k < uv.count; k++) uv.setY(k, (uv.getY(k) + (1 - i)) / 2);
      g.translate(0, BOARD.y, 0.024);
      g.rotateY(at.yaw);
      g.translate(at.x, 0, at.z);
      parts.push(g.toNonIndexed());
    });
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv'] as const) {
      const size = name === 'uv' ? 2 : 3;
      const data = new Float32Array(parts.reduce((n, p) => n + p.attributes[name].count * size, 0));
      let o = 0;
      for (const p of parts) {
        data.set(p.attributes[name].array as Float32Array, o);
        o += p.attributes[name].count * size;
      }
      g.setAttribute(name, new THREE.BufferAttribute(data, size));
    }
    for (const p of parts) p.dispose();
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.object = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: this.map, roughness: 0.6, metalness: 0 }));
    this.object.name = 'fair-boards';
    this.object.receiveShadow = true;
    this.coaster(null);
    this.tower(null);
  }

  coaster(run: CoasterRun | null): void {
    this.draw(0, coasterBoard(run));
  }

  tower(run: TowerRun | null): void {
    this.draw(1, towerBoard(run));
  }

  private draw(slot: number, t: BoardText): void {
    const c = this.c;
    const { w, h } = this;
    c.save();
    c.translate(0, slot * h);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    c.fillStyle = '#f6f3ea';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5a1c66';
    c.fillRect(0, 0, w, h * 0.15);
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `800 ${h * 0.085}px ${FONT}`;
    c.fillText(t.title, w * 0.04, h * 0.08);
    let y = h * 0.22;
    const tight = t.rows.length > 2;
    const rowH = tight ? h * 0.098 : h * 0.15;
    for (const r of t.rows) {
      c.fillStyle = '#5b6577';
      c.font = `700 ${h * 0.05}px ${BODY}`;
      c.fillText(r.name, w * 0.04, y);
      c.fillStyle = '#14213a';
      c.font = `800 ${h * 0.068}px ${BODY}`;
      c.fillText(r.value, w * 0.36, y);
      if (r.where) {
        c.fillStyle = '#5b6577';
        c.font = `600 ${h * 0.04}px ${BODY}`;
        // (a long line is set a little smaller, so that it ends inside the board)
        const fit = Math.min(1, (w * 0.6) / c.measureText(r.where).width);
        if (fit < 1) c.font = `600 ${h * 0.04 * fit}px ${BODY}`;
        c.fillText(r.where, w * 0.36, y + h * 0.058);
      }
      // where the rows are close together, one with a second line is given the room for it
      y += rowH + (tight && r.where ? h * 0.04 : 0);
      const rule = y - rowH * 0.36;
      c.strokeStyle = '#d8d2c2';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(w * 0.04, rule);
      c.lineTo(w * 0.96, rule);
      c.stroke();
    }
    y = Math.max(y, h * 0.56) + h * 0.02;
    if (t.note) {
      c.fillStyle = '#8c2a98';
      c.font = `800 ${h * 0.055}px ${BODY}`;
      c.fillText(t.note, w * 0.04, y);
      y += h * 0.075;
    }
    c.fillStyle = '#14213a';
    // the lines underneath are set as large as will fit in what is left of the board
    for (let size = 0.042; size > 0.024; size -= 0.002) {
      c.font = `500 ${h * size}px ${BODY}`;
      if (y + lines(c, t.foot, w * 0.92) * h * size * 1.33 <= h * 0.985 || size - 0.002 <= 0.024) {
        wrap(c, t.foot, w * 0.04, y, w * 0.92, h * size * 1.33);
        break;
      }
    }
    c.restore();
    this.map.needsUpdate = true;
  }

  dispose(): void {
    this.object.geometry.dispose();
    (this.object.material as THREE.Material).dispose();
    this.map.dispose();
  }
}
