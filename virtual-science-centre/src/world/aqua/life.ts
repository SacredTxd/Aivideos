// Behind the tanks: the life-support room's plant (filters, pumps, pipes, the carbon dioxide line, the dosing bench),
// the stairs and the catwalk to the rim of the reef tank where the fish are fed, and the display of the tank's health.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { clamp, damp, rng } from '../../core/math';
import type { Plates } from '../hall';
import { BODY, FONT } from '../campus/base/signs';
import { CATWALK, LIFE, REEF, TANK_HEALTH } from './layout';
import { UNDER } from './stairs.model';
import { COLOURS, healthFrame, type Kit } from './rooms';
import { board, words } from './signs';

const BLUE = 0x2b86c5;
const GREEN = 0x3b9b62;
const YELLOW = 0xe6b32c;

/** A run of pipe through points, with round joints. */
function pipe(k: Kit, points: [number, number, number][], r: number, colour: number): void {
  for (let i = 0; i < points.length; i++) {
    const a = new THREE.Vector3(...points[i]);
    if (i) {
      const b = new THREE.Vector3(...points[i - 1]);
      const d = new THREE.Vector3().subVectors(a, b);
      const len = d.length();
      const g = new THREE.CylinderGeometry(r, r, len, 10, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      k.b.paint.add(g, colour);
    }
    if (i && i < points.length - 1) k.b.paint.add(new THREE.SphereGeometry(r * 1.22, 10, 7).translate(a.x, a.y, a.z), colour);
  }
}

export function buildLifeSupport(k: Kit, signs: Plates): void {
  const { b, glow } = k;
  const F = LIFE;
  const steel = COLOURS.steel;

  /* two sand filters: tall steel vessels in the corner by the staff door, with sight glasses that show the sand */
  for (const [i, z] of [58.75, 60.75].entries()) {
    const x = -41.55;
    b.steel.cyl(0.8, 0.8, 2.3, x, 0.35, z, 0xc3ced2, 22);
    b.steel.add(new THREE.SphereGeometry(0.8, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).translate(x, 2.65, z), 0xc3ced2);
    for (const a of [0.6, 2.6, 4.4, 5.6]) b.steel.cyl(0.06, 0.06, 0.36, x + Math.cos(a) * 0.62, 0, z + Math.sin(a) * 0.62, 0x6d7a80, 6);
    for (const y of [0.6, 1.5, 2.45]) b.steel.cyl(0.825, 0.825, 0.06, x, y, z, 0x8d9ba1, 22);
    // the sight glass: layers of gravel and sand seen from the side
    b.steel.box(0.06, 1.3, 0.3, x - 0.8, 1.55, z, 0x4a565c);
    for (const [y, t, c] of [[1.02, 0.2, 0x8a7a66], [1.2, 0.16, 0xa8987c], [1.52, 0.48, 0xdcc48c], [1.96, 0.4, 0x3f93b8]]) b.paint.box(0.02, t, 0.2, x - 0.836, y, z, c);
    k.colliders.push(cylinderCollider(x, z, 0.84, 3));
    pipe(k, [[x, 2.95, z], [x, 5.5 - i * 0.35, z], [-49.2, 5.5 - i * 0.35, z], [-50.6, 5.5 - i * 0.35, z], [-50.6, 4.9, z]], 0.11, GREEN);
    pipe(k, [[x + 0.7, 0.3, z], [-40.63, 0.3, z], [-40.63, 0.3, 66.6]], 0.1, BLUE);
  }
  signs.add(1.5, 0.3, [-42.37, 3.15, 59.75], words('Sand filters', '#123240'), { ry: -Math.PI / 2, px: 300 });
  b.paint.box(0.03, 0.36, 1.6, -42.35, 3.15, 59.75, 0xeaf4f6);
  b.steel.box(0.05, 0.4, 0.05, -42.33, 2.95, 59.75, steel);

  /* pumps under the stairs */
  for (const z of [67.4, 69, 70.6]) {
    b.paint.box(0.95, 0.14, 0.85, -41.35, 0.07, z, 0x55666e);
    b.paint.add(place(new THREE.CylinderGeometry(0.23, 0.23, 0.62, 16), -41.5, 0.42, z, 0, 0, Math.PI / 2), 0x2c6fa6);
    b.steel.add(place(new THREE.CylinderGeometry(0.29, 0.29, 0.16, 18), -41.08, 0.42, z, 0, 0, Math.PI / 2), steel);
    for (let i = 0; i < 6; i++) b.paint.add(place(new THREE.CylinderGeometry(0.245, 0.245, 0.02, 16), -41.74 + i * 0.085, 0.42, z, 0, 0, Math.PI / 2), 0x245d8c);
    glow.box(0.03, 0.03, 0.03, -41.82, 0.6, z, 0x69ff9a);
  }
  pipe(k, [[-40.63, 0.3, 66.5], [-40.8, 0.42, 66.9], [-40.8, 0.42, 71.6], [-40.8, 1.3, 71.6]], 0.1, BLUE);
  // nobody can walk in among them: solid under the stairs, in steps that stay below the treads
  const { minX, maxX } = CATWALK.stairs;
  for (const u of UNDER) k.colliders.push(boxCollider((minX + maxX) / 2, u.height / 2, (u.z0 + u.z1) / 2, maxX - minX, u.height, u.z1 - u.z0));

  /* the carbon dioxide line: two grey cylinders chained to the wall, and a thin yellow pipe that runs over to the tank */
  for (const x of [-46.62, -46.22]) {
    b.paint.cyl(0.13, 0.13, 1.25, x, 0.02, 57.6, 0x8e979b, 14);
    b.paint.add(new THREE.SphereGeometry(0.13, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 1.27, 57.6), 0x8e979b);
    b.steel.cyl(0.03, 0.03, 0.16, x, 1.38, 57.6, 0xc9a54a, 8);
  }
  b.steel.box(0.9, 0.05, 0.04, -46.42, 0.95, 57.75, 0x3a474d);
  signs.add(0.95, 0.2, [-46.42, 1.86, 57.415], words('Carbon dioxide', '#e6f4f8'), { px: 420 });
  k.colliders.push(boxCollider(-46.42, 0.7, 57.6, 0.85, 1.4, 0.4));
  pipe(k, [[-46.62, 1.5, 57.6], [-46.62, 1.62, 57.5], [-47, 1.62, 57.5], [-47, 6.4, 57.5], [-47, 6.4, 62.35], [-50.4, 6.4, 62.35], [-50.4, 4.9, 62.35]], 0.03, YELLOW);

  /* the dosing bench, along the wall to the lobby: jars, flasks and measuring cylinders in a rack */
  const [bx0, bx1, bz] = [-49.55, -47.1, 57.75];
  b.paint.box(bx1 - bx0, 0.05, 0.64, (bx0 + bx1) / 2, 0.92, bz, 0xf0f4f5);
  for (const x of [bx0 + 0.42, (bx0 + bx1) / 2, bx1 - 0.42]) b.paint.box(0.72, 0.86, 0.56, x, 0.46, bz, 0x2b7f97);
  k.colliders.push(boxCollider((bx0 + bx1) / 2, 0.6, bz, bx1 - bx0, 1.2, 0.7));
  const r = rng(12);
  for (let i = 0; i < 5; i++) {
    const x = bx0 + 0.25 + i * 0.25;
    const h = 0.16 + 0.05 * (i % 3);
    b.paint.cyl(0.075, 0.075, h, x, 0.945, bz - 0.14, [0xf3f3ee, 0xdfe9ee, 0xf6e7c8][i % 3], 14);
    b.paint.cyl(0.08, 0.08, 0.035, x, 0.945 + h, bz - 0.14, [0x2b7f97, 0xc9542f, 0x3b9b62][i % 3], 14);
  }
  for (let i = 0; i < 4; i++) {
    const x = bx1 - 0.2 - i * 0.22;
    const h = 0.3 + 0.03 * i;
    b.glass.cyl(0.035, 0.035, h, x, 0.945, bz - 0.05, 0xffffff, 12);
    b.paint.cyl(0.03, 0.03, h * (0.35 + 0.4 * r()), x, 0.95, bz - 0.05, [0x7fc8e8, 0x9fe0c0, 0xf2d27a, 0xe8a0b0][i], 12);
    b.paint.cyl(0.055, 0.06, 0.015, x, 0.942, bz - 0.05, 0xe8eef0, 12);
  }
  b.paint.box(2.2, 0.04, 0.24, (bx0 + bx1) / 2, 1.72, 57.54, 0xe0e8ea);
  for (let i = 0; i < 6; i++) b.paint.cyl(0.06 + 0.02 * r(), 0.07, 0.16 + 0.1 * r(), bx0 + 0.35 + i * 0.32, 1.74, 57.54, [0x6aa6b8, 0xe8d9a8, 0xb9d8c2][i % 3], 10);
  signs.add(1.7, 0.26, [(bx0 + bx1) / 2, 2.25, 57.415], words('Dosing bench', '#e6f4f8'), { px: 300 });

  /* the stairs to the catwalk, against the east wall */
  const S = CATWALK.stairs;
  const Y = CATWALK.y;
  const run = S.to - S.from;
  const steps = 21;
  for (let i = 0; i < steps; i++) b.steel.box(S.maxX - S.minX - 0.1, 0.035, run / steps + 0.03, (S.minX + S.maxX) / 2, ((i + 1) / steps) * Y - 0.02, S.from + ((i + 0.5) / steps) * run, 0x9aa8ae);
  for (const x of [S.minX + 0.03, S.maxX - 0.03]) {
    b.steel.beam([x, 0.05, S.from], [x, Y - 0.1, S.to], 0.09, 0x55666e);
    b.steel.beam([x, 1.0, S.from], [x, Y + 1.0, S.to], 0.045, YELLOW);
    for (let i = 0; i <= 6; i++) {
      const y = (Y * i) / 6;
      b.steel.box(0.035, 1, 0.035, x, y + 0.5, S.from + (run * i) / 6, 0x55666e);
    }
  }
  const slope = Math.atan2(Y, run);
  const long = Math.hypot(Y, run);
  const mid: [number, number, number] = [(S.minX + S.maxX) / 2, Y / 2, (S.from + S.to) / 2];
  k.colliders.push(place(new THREE.BoxGeometry(S.maxX - S.minX, 0.2, long + 0.2), mid[0], mid[1] - 0.1 / Math.cos(slope), mid[2], -slope, 0, 0));
  for (const x of [S.minX, S.maxX + 0.02]) k.colliders.push(place(new THREE.BoxGeometry(0.1, 1.2, long), x, mid[1] + 0.6, mid[2], -slope, 0, 0));
  /* the catwalk: grating over the display, up to the rim of the tank */
  const C = CATWALK;
  const [x0, x1] = [F.minX, S.maxX + 0.1];
  b.steel.box(x1 - x0, 0.06, C.maxZ - C.minZ, (x0 + x1) / 2, Y - 0.03, (C.minZ + C.maxZ) / 2, 0x9aa8ae);
  b.steel.box(x1 - x0, 0.14, 0.07, (x0 + x1) / 2, Y - 0.12, C.minZ + 0.04, 0x55666e);
  b.steel.box(S.maxX - S.minX, 0.06, C.minZ - S.to + 0.02, (S.minX + S.maxX) / 2, Y - 0.03, (C.minZ + S.to) / 2, 0x9aa8ae);
  k.colliders.push(boxCollider((x0 + x1) / 2, Y - 0.1, (C.minZ + C.maxZ) / 2, x1 - x0, 0.2, C.maxZ - C.minZ), boxCollider((S.minX + S.maxX) / 2, Y - 0.1, (C.minZ + S.to) / 2, S.maxX - S.minX, 0.2, C.minZ - S.to + 0.06));
  b.steel.box(S.minX - x0, 0.045, 0.045, (x0 + S.minX) / 2, Y + 1.05, C.minZ + 0.04, YELLOW);
  b.steel.box(S.minX - x0, 0.03, 0.03, (x0 + S.minX) / 2, Y + 0.55, C.minZ + 0.04, 0x55666e);
  for (let i = 0; i <= 5; i++) b.steel.box(0.035, 1.05, 0.035, x0 + 0.1 + ((S.minX - x0 - 0.1) * i) / 5, Y + 0.53, C.minZ + 0.04, 0x55666e);
  k.colliders.push(boxCollider((x0 + S.minX) / 2, Y + 0.6, C.minZ + 0.02, S.minX - x0, 1.2, 0.08));
  // the rim of the reef tank, padded, and the buckets of feed
  b.paint.box(0.5, 0.08, REEF.maxZ - REEF.minZ + 0.1, -50, 4.88, (REEF.minZ + REEF.maxZ) / 2, 0x2b7f97);
  k.colliders.push(boxCollider(-50, 5.4, (REEF.minZ + REEF.maxZ) / 2, 0.3, 1.1, REEF.maxZ - REEF.minZ));
  for (const [x, z, c] of [[-48.2, 75.05, 0x3f8fd0], [-47.7, 75.1, 0xe8f0f2]]) {
    b.paint.cyl(0.17, 0.13, 0.3, x, Y, z, c, 16);
    b.paint.cyl(0.155, 0.155, 0.02, x, Y + 0.26, z, 0xa0522e, 16);
  }
  signs.add(1.5, 0.75, [-46.2, Y + 1.55, 75.38], board('Feeding platform', ['One handful is enough. Food that nobody eats makes the water dirty.']), { ry: Math.PI, px: 420 });
  for (const z of [63, 64.8]) b.steel.box(0.05, 1.86, 0.05, -42.24, 0.93, z, 0x55666e);
  b.paint.box(0.05, 0.4, 2, -42.24, 1.65, 63.9, 0x123240);
  k.colliders.push(boxCollider(-42.24, 0.95, 63.9, 0.12, 1.9, 2));
  signs.add(1.8, 0.29, [-42.268, 1.65, 63.9], words('Up to the tank', '#ffe08a'), { ry: -Math.PI / 2, px: 260 });

  healthFrame(k);
}

/* ---------------------------------------------------------------- the display of the tank's health */

/** the three gauges, in the order of the stations; each is red until its station has its stamp */
export const GAUGES = [
  { station: 'aqua-filter', name: 'Clear water', bad: 'Too cloudy', good: 'Clear' },
  { station: 'aqua-ph', name: 'pH', bad: 'Too low', good: 'Steady' },
  { station: 'aqua-minerals', name: 'Minerals', bad: 'Too few', good: 'Enough' },
] as const;
/** how much of the tank's look each brings back, in the same order */
export const WEIGHT = [0.6, 0.2, 0.2] as const;
/** the tank's health, 0..1, from which of the three are done */
export const healthOf = (done: readonly boolean[]): number => WEIGHT.reduce((s, w, i) => s + (done[i] ? w : 0), 0);

export class HealthDisplay {
  readonly object = new THREE.Group();
  private readonly canvas = document.createElement('canvas');
  private readonly texture: THREE.CanvasTexture;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly needles = [0.14, 0.14, 0.14];
  private done: boolean[] = [false, false, false];
  private painted = '';
  private since = 0;

  constructor(places: { x: number; y: number; z: number; yaw: number; w: number; h: number }[]) {
    this.canvas.width = 1024;
    this.canvas.height = 556;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.material = new THREE.MeshBasicMaterial({ map: this.texture });
    this.object.name = TANK_HEALTH.id;
    const all = places.map((p) => new THREE.PlaneGeometry(p.w, p.h).rotateY(p.yaw).translate(p.x, p.y, p.z));
    // one mesh for both screens: they show the same
    const g = all[0].toNonIndexed();
    for (const x of all.slice(1)) {
      const o = x.toNonIndexed();
      for (const key of ['position', 'normal', 'uv']) {
        const [a, c] = [g.attributes[key], o.attributes[key]];
        const arr = new Float32Array(a.array.length + c.array.length);
        arr.set(a.array as Float32Array);
        arr.set(c.array as Float32Array, a.array.length);
        g.setAttribute(key, new THREE.BufferAttribute(arr, a.itemSize));
      }
    }
    this.object.add(new THREE.Mesh(g, this.material));
    this.paint(0);
  }

  set(done: boolean[]): void {
    this.done = done;
  }

  update(dt: number, t: number): void {
    this.since += dt;
    this.needles.forEach((v, i) => (this.needles[i] = v + ((this.done[i] ? 0.8 : 0.14) - v) * damp(1.2, dt)));
    if (this.since < 0.1) return;
    this.since = 0;
    this.paint(t);
  }

  private paint(t: number): void {
    // a small tremble keeps the needles alive; nothing is painted when nothing would change
    const at = this.needles.map((v, i) => v + 0.008 * Math.sin(t * 1.1 + i * 2.1));
    const key = at.map((v) => Math.round(v * 220)).join() + this.done.join();
    if (key === this.painted) return;
    this.painted = key;
    const c = this.canvas.getContext('2d')!;
    const [w, h] = [this.canvas.width, this.canvas.height];
    c.fillStyle = '#0a2430';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#7fe0f2';
    c.font = `800 50px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillText('Reef tank health', 40, 72);
    const all = this.done.every(Boolean);
    c.textAlign = 'right';
    c.font = `700 34px ${BODY}`;
    c.fillStyle = all ? '#7dffb0' : '#ffb3a0';
    c.fillText(all ? 'All good' : `${this.done.filter(Boolean).length} of 3 put right`, w - 40, 70);
    GAUGES.forEach((g, i) => {
      const x = w * (0.18 + 0.32 * i);
      const y = 320;
      const R = 136;
      const ok = this.done[i];
      const a0 = Math.PI * 0.85;
      const span = Math.PI * 1.3;
      c.lineWidth = 30;
      c.lineCap = 'butt';
      for (const [f, to, col] of [[0, 0.42, '#d8412f'], [0.42, 0.6, '#e6b32c'], [0.6, 1, '#2ea86a']] as [number, number, string][]) {
        c.strokeStyle = col;
        c.globalAlpha = (ok ? f >= 0.6 : f === 0) ? 1 : 0.4;
        c.beginPath();
        c.arc(x, y, R, a0 + span * f, a0 + span * to);
        c.stroke();
      }
      c.globalAlpha = 1;
      const a = a0 + span * clamp(at[i], 0, 1);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 10;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - Math.cos(a) * 22, y - Math.sin(a) * 22);
      c.lineTo(x + Math.cos(a) * (R - 26), y + Math.sin(a) * (R - 26));
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(x, y, 17, 0, 7);
      c.fill();
      c.textAlign = 'center';
      c.font = `700 42px ${BODY}`;
      c.fillText(g.name, x, 462);
      c.font = `700 36px ${BODY}`;
      c.fillStyle = ok ? '#7dffb0' : '#ff9c86';
      c.fillText(ok ? g.good : g.bad, x, 512);
    });
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
    this.material.dispose();
  }
}

/* ---------------------------------------------------------------- a handful of feed */

const N = 70;
/** Pellets that fly over the rim in an arc, land on the water, drift apart and sink until they are eaten. */
export class Feed {
  readonly mesh: THREE.InstancedMesh;
  private readonly from = new THREE.Vector3(CATWALK.feed.x, CATWALK.y + 1.25, CATWALK.feed.z);
  private readonly bits: { x: number; z: number; up: number; late: number; sink: number }[] = [];
  private at = -99;
  private landed = true;

  constructor(private readonly to: { x: number; z: number }) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.018, 0), new THREE.MeshStandardMaterial({ color: 0xb4622c, roughness: 0.8 }), N);
    this.mesh.name = 'aqua-feed';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    const r = rng(77);
    for (let i = 0; i < N; i++) {
      const [a, d] = [r() * 6.28, Math.sqrt(r()) * 0.75];
      this.bits.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, up: 0.55 + 0.35 * r(), late: 0.22 * r(), sink: 0.05 + 0.09 * r() });
    }
  }

  get ready(): boolean {
    return !this.mesh.visible;
  }

  throw(t: number): void {
    this.at = t;
    this.landed = false;
    this.mesh.visible = true;
  }

  /** Returns true in the moment the handful reaches the water. */
  update(t: number): boolean {
    if (!this.mesh.visible) return false;
    const m = new THREE.Matrix4();
    const age = t - this.at;
    const FLIGHT = 0.75;
    this.bits.forEach((b, i) => {
      const u = clamp((age - b.late) / FLIGHT, 0, 1);
      const [tx, tz] = [this.to.x + b.x, this.to.z + b.z];
      let y = this.from.y + (REEF.water - this.from.y) * u + b.up * 4 * u * (1 - u);
      const wet = Math.max(0, age - b.late - FLIGHT);
      y -= Math.min(b.sink * wet, 1.2);
      // eaten one after another
      const left = wet > 1.5 + (i / N) * 8 ? 0 : 1;
      m.makeScale(left, left, left).setPosition(this.from.x + (tx - this.from.x) * u + 0.05 * Math.sin(wet + i), y, this.from.z + (tz - this.from.z) * u + 0.05 * Math.cos(wet * 0.8 + i));
      this.mesh.setMatrixAt(i, m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (age > 11) this.mesh.visible = false;
    if (!this.landed && age > FLIGHT) {
      this.landed = true;
      return true;
    }
    return false;
  }
}
