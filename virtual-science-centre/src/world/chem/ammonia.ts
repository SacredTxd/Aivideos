// The ammonia plant in the yard: a compressor, a tall converter with beds of iron, a cooler and a tank of liquid ammonia,
// joined by pipes in a ring. Beads run through the pipes and show the way of the gas: nitrogen and hydrogen in, ammonia out
// as a liquid, and what did not react back round to the compressor. The game "Run the ammonia plant" drives it; while
// nobody plays it runs quietly by itself.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, tint } from '../../core/geo';
import { FONT } from '../campus/base/signs';
import { Puppet, type Piece } from '../body/puppet';
import type { Batches } from '../hall';
import { AMMONIA } from './layout';

export const AMMONIA_RIG = 'ammonia-plant';
type P3 = [number, number, number];
const STEEL = 0xc9d0d6;
const DARK = 0x4a515a;
const RAIL = 0xd8a31c;
export const LIQUID = 0x4fb6d6;
const [N2, H2, NH3] = [0x2f6fd8, 0xffffff, 0x35c08a];

/** in the plant's own space: x to the right, z to the front, the origin on the slab's middle */
export const PLANT = {
  compressor: { x: -1.95, z: 1.0, y: 0.75 },
  converter: { x: -0.15, z: -0.55, r: 0.62, low: 0.7, high: 5.0 },
  cooler: { x: 1.75, z: -0.55, y: 3.1, w: 1.15, h: 1.15, d: 0.9 },
  tank: { x: 1.75, z: 0.85, r: 0.62, low: 0.35, h: 1.75 },
  dial: { x: -1.95, y: 2.05, z: 1.35 },
} as const;
const P = PLANT;
/** the ways of the gas and of the liquid */
const WAYS = {
  feed: [[-2.6, 0.75, -1.7], [-2.6, 0.75, 1.0], [-2.25, 0.75, 1.0]],
  hot: [[-1.6, 0.75, 1.0], [-0.15, 0.4, 1.0], [-0.15, 0.4, -0.55], [-0.15, 0.7, -0.55]],
  up: [[-0.15, 5.0, -0.55], [-0.15, 5.55, -0.55], [1.75, 5.55, -0.55], [1.75, 3.7, -0.55]],
  down: [[1.75, 2.5, -0.55], [1.75, 2.35, 0.85], [1.75, 2.1, 0.85]],
  back: [[1.2, 1.7, 0.85], [0.7, 1.7, 1.55], [0.7, 0.22, 1.75], [-1.95, 0.22, 1.75], [-1.95, 0.6, 1.3]],
} satisfies Record<string, P3[]>;
type Way = keyof typeof WAYS;

/** what the plant shows */
export interface PlantView {
  atm: number;
  celsius: number;
  /** share of ammonia in the gas that leaves the converter */
  share: number;
  /** how full the tank is, 0 to 1 */
  level: number;
  /** false: the beads stand still */
  running: boolean;
}
export interface AmmoniaRig {
  root: THREE.Object3D;
  /** null: nobody plays, and the plant shows its usual setting */
  view: PlantView | null;
}

class Route {
  readonly length: number;
  private readonly legs: { a: THREE.Vector3; b: THREE.Vector3; from: number; len: number }[] = [];
  constructor(pts: P3[]) {
    let sum = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [new THREE.Vector3(...pts[i - 1]), new THREE.Vector3(...pts[i])];
      const len = a.distanceTo(b);
      this.legs.push({ a, b, from: sum, len });
      sum += len;
    }
    this.length = sum;
  }
  at(s: number, out: THREE.Vector3): THREE.Vector3 {
    const l = this.legs.find((x) => s <= x.from + x.len) ?? this.legs[this.legs.length - 1];
    return out.lerpVectors(l.a, l.b, Math.min(1, (s - l.from) / l.len));
  }
}

export function buildAmmonia(b: Batches, colliders: THREE.BufferGeometry[]): { object: THREE.Object3D; rig: AmmoniaRig; update(dt: number): void; dispose(): void } {
  const A = AMMONIA;
  const xf = new THREE.Matrix4().makeTranslation(A.x, 0, A.z);
  const all = [b.stone, b.steel, b.paint, b.glass, b.plates];
  for (const k of all) k.xf = xf;
  b.stone.box(A.w, 0.1, A.d, 0, 0.05, 0, 0xcfd2d4);
  /* ---- the compressor: two cylinders on a skid with a motor, and the big dial over it ---- */
  const c = P.compressor;
  b.steel.box(1.5, 0.22, 0.9, c.x, 0.21, c.z, DARK);
  b.paint.add(place(new THREE.CylinderGeometry(0.3, 0.3, 0.66, 20), c.x - 0.02, c.y, c.z, 0, 0, Math.PI / 2), 0x2f6fa8);
  b.paint.add(place(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 20), c.x + 0.42, c.y, c.z, 0, 0, Math.PI / 2), 0x3f84c2);
  for (const x of [-0.36, 0.2, 0.62]) b.steel.add(place(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 20), c.x + x, c.y, c.z, 0, 0, Math.PI / 2), DARK);
  b.steel.box(0.08, 1.2, 0.08, P.dial.x, 1.5, P.dial.z - 0.2, DARK);
  b.paint.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 36).rotateX(Math.PI / 2).translate(P.dial.x, P.dial.y, P.dial.z - 0.08), 0x30363d);
  b.plates.add(0.76, 0.76, [P.dial.x, P.dial.y, P.dial.z - 0.025], (g, W, H) => {
    g.fillStyle = '#f7f8f6';
    g.beginPath();
    g.arc(W / 2, H / 2, W * 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#14213a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let v = 0; v <= 400; v += 50) {
      const a = dialAngle(v);
      const [s, k] = [-Math.sin(a), -Math.cos(a)];
      g.beginPath();
      g.arc(W / 2 + s * W * 0.43, H / 2 + k * H * 0.43, W * (v % 100 ? 0.012 : 0.022), 0, Math.PI * 2);
      g.fill();
      if (v % 100 === 0) {
        g.font = `700 ${H * 0.11}px ${FONT}`;
        g.fillText(String(v), W / 2 + s * W * 0.31, H / 2 + k * H * 0.31);
      }
    }
    g.font = `700 ${H * 0.1}px ${FONT}`;
    g.fillText('atm', W / 2, H * 0.72);
  }, { px: 300 });
  /* ---- the converter: thick steel in rings, on a skirt, with a ladder ---- */
  const v = P.converter;
  b.steel.cyl(v.r + 0.06, v.r + 0.14, v.low, v.x, 0.05, v.z, 0x7f8891, 24);
  b.steel.cyl(v.r, v.r, v.high - v.low - 0.25, v.x, v.low, v.z, STEEL, 28);
  b.steel.add(place(new THREE.SphereGeometry(v.r, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), v.x, v.high - 0.25, v.z, 0, 0, 0, [1, 0.45, 1]), STEEL);
  for (let y = v.low + 0.05; y < v.high - 0.2; y += 0.72) b.steel.cyl(v.r + 0.06, v.r + 0.06, 0.1, v.x, y, v.z, 0x8f99a3, 28);
  for (const s of [-1, 1]) b.steel.beam([v.x - v.r - 0.16, 0.1, v.z + s * 0.18], [v.x - v.r - 0.16, v.high, v.z + s * 0.18], 0.04, RAIL);
  for (let y = 0.4; y < v.high; y += 0.35) b.steel.beam([v.x - v.r - 0.16, y, v.z - 0.18], [v.x - v.r - 0.16, y, v.z + 0.18], 0.025, RAIL);
  /* ---- the cooler: a box of fins on four legs ---- */
  const k = P.cooler;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.steel.box(0.09, k.y - k.h / 2, 0.09, k.x + (sx * k.w) / 2, (k.y - k.h / 2) / 2, k.z + (sz * k.d) / 2, DARK);
  b.paint.box(k.w * 0.84, k.h * 0.9, k.d * 0.84, k.x, k.y, k.z, 0x2b7fa3);
  for (let i = 0; i < 9; i++) b.steel.box(k.w + 0.08, 0.035, k.d + 0.08, k.x, k.y - k.h / 2 + (i + 0.5) * (k.h / 9), k.z, 0xbfd3dc);
  /* ---- the tank, on legs, with a sight glass down its front ---- */
  const t = P.tank;
  for (let i = 0; i < 4; i++) b.steel.box(0.08, t.low + 0.1, 0.08, t.x + Math.cos(i * 1.571 + 0.785) * t.r * 0.8, (t.low + 0.1) / 2, t.z + Math.sin(i * 1.571 + 0.785) * t.r * 0.8, DARK);
  b.paint.cyl(t.r, t.r, t.h - 0.3, t.x, t.low + 0.12, t.z, 0xeef2f4, 28);
  b.paint.add(place(new THREE.SphereGeometry(t.r, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), t.x, t.low + t.h - 0.18, t.z, 0, 0, 0, [1, 0.35, 1]), 0xeef2f4);
  b.paint.box(0.26, t.h - 0.42, 0.05, t.x, t.low + 0.18 + (t.h - 0.42) / 2, t.z + t.r, 0x30363d);
  /* ---- the pipes ---- */
  const colours: Record<Way, number> = { feed: 0x9fb4cc, hot: 0xc98a6a, up: 0xc98a6a, down: 0x7fb3c4, back: 0x9fb4cc };
  for (const w of Object.keys(WAYS) as Way[]) {
    const pts = WAYS[w] as P3[];
    for (let i = 1; i < pts.length; i++) b.glass.beam(pts[i - 1], pts[i], 0.17, 0xffffff);
    pts.forEach((p, i) => i && b.steel.add(place(new THREE.SphereGeometry(0.115, 12, 8), ...p), colours[w]));
  }
  /* ---- the names ---- */
  const sign = (text: string, x: number, y: number, z: number, w: number, h = 0.24, back = '#3c2560'): void => {
    b.paint.box(w + 0.05, h + 0.05, 0.03, x, y, z - 0.02, 0x2a1b45);
    b.plates.add(w, h, [x, y, z], (g, W, H) => {
      g.fillStyle = back;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffffff';
      g.font = `800 ${H * 0.6}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, W / 2, H * 0.54, W * 0.94);
    }, { px: 190 });
  };
  sign('Compressor', c.x, 0.2, c.z + 0.48, 1.2);
  sign('Converter', v.x, 1.32, v.z + v.r + 0.1, 1.1);
  sign('Cooler', k.x, k.y + k.h / 2 + 0.2, k.z + k.d / 2, 0.8);
  sign('Liquid ammonia', t.x, t.low - 0.08, t.z + t.r + 0.06, 1.25);
  for (const f of all) f.xf = null;
  colliders.push(boxCollider(A.x + c.x, 0.8, A.z + c.z, 1.6, 1.6, 1.0), cylinderCollider(A.x + v.x, A.z + v.z, v.r + 0.15, 4), boxCollider(A.x + k.x, 1.5, A.z + k.z, k.w + 0.1, 3, k.d + 0.1), cylinderCollider(A.x + t.x, A.z + t.z, t.r + 0.1, 2.2), boxCollider(A.x - 0.6, 0.3, A.z + 1.75, 2.8, 0.6, 0.25));

  /* ---- what moves: the needle, the beds that glow, the liquid, and the beads ---- */
  const parts: Record<string, Piece[]> = {
    needle: [[new THREE.BoxGeometry(0.03, 0.3, 0.02).translate(0, 0.12, 0), 0xc2452a], [new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14).rotateX(Math.PI / 2), 0x30363d]],
    liquid: [[new THREE.BoxGeometry(0.17, 1, 0.03).translate(0, 0.5, 0), LIQUID]],
  };
  const works = new Puppet('ammonia-works', parts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  // four windows in the converter's front, one to each bed of iron
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const windows = new THREE.InstancedMesh(tint(new THREE.BoxGeometry(0.5, 0.34, 0.1), 0xffffff), glow, 4);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) windows.setMatrixAt(i, m.makeTranslation(v.x, 1.9 + i * 0.72, v.z + v.r - 0.02));
  const shade = new THREE.Color();
  const BEADS = 64;
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.35 }), BEADS);
  beads.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 5);
  const object = new THREE.Group();
  object.name = 'ammonia-plant';
  object.position.set(A.x, 0, A.z);
  object.add(works.mesh, windows, beads);
  const routes = Object.fromEntries((Object.keys(WAYS) as Way[]).map((w) => [w, new Route(WAYS[w] as P3[])])) as Record<Way, Route>;
  const share: Record<Way, number> = { feed: 8, hot: 12, up: 20, down: 8, back: 16 };
  const list: { way: Way; at: number; i: number }[] = [];
  for (const w of Object.keys(share) as Way[]) for (let i = 0; i < share[w]; i++) list.push({ way: w, at: i / share[w], i });
  const usual: PlantView = { atm: 250, celsius: 450, share: 0.25, level: 0.45, running: true };
  const rig: AmmoniaRig = { root: object, view: null };
  let clock = 0;
  const p = new THREE.Vector3();
  const update = (dt: number): void => {
    const s = rig.view ?? usual;
    if (s.running) clock += dt;
    works.at('needle', P.dial.x, P.dial.y, P.dial.z, 0, 0, dialAngle(s.atm));
    works.at('liquid', t.x, t.low + 0.2, t.z + t.r + 0.025, 0, 0, 0, 1, Math.max(0.01, s.level * (t.h - 0.46)), 1);
    const hot = (s.celsius - 300) / 300;
    for (let i = 0; i < 4; i++) {
      // each bed is a little hotter than the one before it
      const x = Math.min(1, Math.max(0, hot + i * 0.05 - 0.05 + 0.03 * Math.sin(clock * 3 + i)));
      windows.setColorAt(i, shade.setHSL(0.02 + x * 0.09, 1, 0.12 + x * 0.42));
    }
    windows.instanceColor!.needsUpdate = true;
    list.forEach((d, i) => {
      const r = routes[d.way];
      const at = (d.at + (clock * 0.9) / r.length) % 1;
      r.at(at * r.length, p);
      beads.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
      // of the beads that leave the converter as many are ammonia as the gas holds; in the pipe down to the tank all are
      const made = d.way === 'down' || (d.way === 'up' && ((d.i * 7) % share.up) / share.up < s.share);
      beads.setColorAt(i, shade.setHex(made ? NH3 : d.i % 4 ? H2 : N2));
    });
    beads.instanceMatrix.needsUpdate = true;
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
  };
  update(0);
  return {
    object,
    rig,
    update,
    dispose() {
      works.dispose();
      windows.geometry.dispose();
      glow.dispose();
      beads.geometry.dispose();
      (beads.material as THREE.Material).dispose();
    },
  };
}

/** the needle's turn for a pressure: 0 atm at the lower left, 400 at the lower right */
export function dialAngle(atm: number): number {
  return 2.35 - (atm / 400) * 4.7;
}
