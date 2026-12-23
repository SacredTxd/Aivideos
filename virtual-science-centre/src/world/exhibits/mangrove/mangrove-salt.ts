// The salt bench, over the creek beside the shelter. From left to right: a pressure pump that drives seawater
// through a cut piece of root, with a dial, a lever and a tube for the sap; two leaves and a lens on a stand; and a
// tank of mud under a bakau bough, where seedlings hang ready to drop, with a gate that lets the tide in. The screen
// in the middle shows how much salt came through and what the lens sees.
// Built around its own origin: the visitor stands on the +z side and looks up the creek.
import * as THREE from 'three';
import { place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { PUMP, SAP, SEAWATER, TREE_NAME, TREES, keptOut, type Tree } from '../../../stations/sims/mangrove/mangrove-salt.model';
import { clearGlass, Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { bench, leafBlade, SCREEN as S, text, tube } from '../../mangrove/benchwork';
import type { V } from '../../mangrove/creatures';
import { Loose, type Piece } from '../../mangrove/loose';
import { block, line, nameplate } from '../../mangrove/signs';

/** Where things are, in the exhibit's own space (metres). */
export const BRINE = {
  top: 0.8,
  back: -0.72,
  carryZ: -0.14,
  pump: { x: -1.2, z: -0.3, collar: 1.06 },
  lever: { x: -1.38, y: 0.94, long: 0.3, up: 1.2, down: 0.2 },
  sap: { x: -1.0, z: -0.3, high: 0.13 },
  dial: { x: -1.36, y: 1.42, r: 0.23 },
  /** the block the two root pieces stand in */
  rack: { apiapi: -0.84, bakau: -0.72 } as Record<Tree, number>,
  rackZ: -0.24,
  lens: { x: -0.25, y: 0.96, z: -0.2 },
  leaves: { apiapi: -0.52, bakau: 0.03 } as Record<Tree, number>,
  leafY: 0.83,
  leafZ: -0.187,
  /** a little further forward under the lens, whose stand is nearer */
  lensZ: -0.176,
  tank: { x: 1.03, half: 0.5, mud: 0.99, rim: 1.27, z: -0.27 },
  high: 0.19,
  gate: { x: 1.67, travel: 0.22 },
  /** where a seedling hangs, by its top, and how long it is */
  bough: { x: 0.98, y: 1.6, z: -0.3 },
  dart: 0.25,
  screen: { x: -0.25, y: 1.36, w: 1.24, h: 0.56 },
} as const;
/** how many fallen seedlings are kept in the tank */
export const DARTS = 5;

export interface SaltView {
  sap: Partial<Record<Tree, number>>;
  /** the root in the pump, and how full its tube is */
  root: Tree | null;
  tube: number;
  leaf: Tree | null;
}
export interface SaltRig {
  root: THREE.Object3D;
  roots: Record<Tree, THREE.Object3D>;
  lever: THREE.Object3D;
  leaves: Record<Tree, THREE.Object3D>;
  dart: THREE.Object3D;
  gate: THREE.Object3D;
  setRoot(t: Tree, x: number, y: number, z: number): void;
  setLever(angle: number): void;
  setDial(pressure: number): void;
  setSap(part: number): void;
  setLeaf(t: Tree, x: number, y: number, z: number): void;
  /** seedling i by its top and its turn about z (0 hangs or stands with the pointed end down); null puts it away */
  setDart(i: number, at: V | null, turn?: number): void;
  /** the ripe seedling on the bough: its size, and the height of its top */
  setRipe(size: number, y: number): void;
  setWater(level: number): void;
  setGate(level: number): void;
  draw(view: SaltView): void;
}
export const IDLE_SALT: SaltView = { sap: {}, root: null, tube: 0, leaf: null };
export const rootHome = (t: Tree): V => [BRINE.rack[t], BRINE.top + 0.05, BRINE.rackZ];
export const leafHome = (t: Tree): V => [BRINE.leaves[t], BRINE.leafY, BRINE.leafZ];


/** What the lens shows: the top of the leaf above, and the leaf cut through below. w is 590 pixels, h 560. */
function lensPicture(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: Tree): void {
  const api = t === 'apiapi';
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 14);
  c.clip();
  c.fillStyle = '#e9f2ee';
  c.fillRect(x, y, w, h);
  text(c, `${TREE_NAME[t]} leaf`, x + 18, y + 36, 46, 300, S.ink, { title: true });
  text(c, 'cut through', x + w - 18, y + 37, 38, 220, '#4f5a48', { align: 'right' });
  const L = x + 24;
  const R = x + w - 24;
  const top = y + (api ? 192 : 178);
  // the cells: upper skin, storing or feeding cells, lower skin
  const row = (y0: number, high: number, n: number, fill: string, edge: string): void => {
    const k = (R - L) / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = fill;
      c.strokeStyle = edge;
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(L + i * k + 1, y0, k - 2, high, 9);
      c.fill();
      c.stroke();
    }
  };
  const wax = api ? 9 : 22;
  c.fillStyle = '#e0b83c';
  c.fillRect(L, top - wax, R - L, wax);
  row(top, 34, 15, '#d6e8c0', '#6f9a55');
  if (!api) row(top + 36, 62, 9, '#cfe3f3', '#7fa6c4');
  const g0 = top + (api ? 36 : 100);
  row(g0, api ? 104 : 74, 24, '#7fb65c', '#4d8437');
  row(g0 + (api ? 106 : 76), 32, 15, '#d6e8c0', '#6f9a55');
  const under = g0 + (api ? 138 : 108);
  c.fillStyle = '#e0b83c';
  c.fillRect(L, under, R - L, api ? 5 : 13);
  if (api) {
    // salt glands in the upper skin, with the salt they have pushed out drying into crystals
    for (const f of [0.2, 0.5, 0.8]) {
      const gx = L + (R - L) * f;
      c.fillStyle = '#f0a35e';
      c.strokeStyle = '#9a5a1f';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(gx - 27, top - 16, 54, 46, 14);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(gx, top - 16);
      c.lineTo(gx, top + 30);
      c.stroke();
      c.strokeStyle = c.fillStyle = '#c0392b';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(gx, top + 56);
      c.lineTo(gx, top + 8);
      c.stroke();
      c.beginPath();
      c.moveTo(gx, top - 10);
      c.lineTo(gx - 13, top + 12);
      c.lineTo(gx + 13, top + 12);
      c.fill();
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#2f4355';
      c.lineWidth = 4;
      for (const [dx, dy, s] of [[-38, -40, 24], [-12, -48, 30], [18, -40, 24], [-26, -66, 20], [4, -72, 22]]) {
        c.save();
        c.translate(gx + dx + s / 2, top + dy + s / 2);
        c.rotate(dx * 0.05);
        c.fillRect(-s / 2, -s / 2, s, s);
        c.strokeRect(-s / 2, -s / 2, s, s);
        c.restore();
      }
    }
    text(c, 'salt crystals', x + w / 2 - 12, y + 86, 42, 260, '#33475b', { align: 'center', weight: 700 });
    // hairs on the lower side
    c.strokeStyle = '#a9ad96';
    c.lineWidth = 4;
    for (let i = 0; i < 38; i++) {
      const hx = L + 6 + (i * (R - L - 12)) / 37;
      c.beginPath();
      c.moveTo(hx, under + 5);
      c.lineTo(hx + (i % 2 ? 6 : -6), under + 32);
      c.stroke();
    }
    text(c, 'glands push salt out', x + 18, h + y - 78, 44, w - 36, '#a8321f', { weight: 700 });
    text(c, 'hairs trap moist air', x + 18, h + y - 30, 40, w - 36, '#4f5a48');
  } else {
    // stomata sunk into the lower skin
    for (const f of [0.24, 0.52, 0.8]) {
      const gx = L + (R - L) * f;
      c.fillStyle = '#e9f2ee';
      c.fillRect(gx - 17, under - 34, 34, 50);
      c.fillStyle = '#f3fbf0';
      c.fillRect(gx - 26, under - 84, 52, 44);
      c.fillStyle = '#4d8437';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(gx + s * 13, under - 38, 9, 13, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    text(c, 'thick waxy layer, no salt', x + 18, y + 104, 42, w - 36, '#8a6410', { weight: 700 });
    text(c, 'cells that store water', x + w / 2, top + 67, 36, w - 80, '#24506e', { align: 'center', weight: 700 });
    text(c, 'stomata sunk in the lower side', x + 18, h + y - 54, 42, w - 36, '#2c5c23', { weight: 700 });
  }
  c.restore();
}

export function build(kit: ExhibitKit): Exhibit<SaltRig> {
  const object = new THREE.Group();
  const B = BRINE;
  const T = B.top;
  const K = B.tank;

  /* ---- what never moves ---- */
  bench(kit, 3.52, 0.6, T, B.back);
  const face = B.back + 0.092;
  // the board behind the pump and the screen
  kit.paint.box(1.98, 0.62, 0.04, -0.62, 1.36, B.back + 0.07, 0x30463a);
  for (const x of [-1.52, 0.28]) kit.timber.box(0.07, 0.3, 0.06, x, T + 0.14, B.back + 0.07, 0x7b674b);
  // the pump: a base, a collar the root is held in, and the pivot of its lever
  kit.paint.box(0.36, 0.05, 0.2, -1.26, T + 0.025, B.pump.z, 0x2f3b45);
  kit.steel.cyl(0.066, 0.066, 0.022, B.pump.x, T + 0.05, B.pump.z, 0x8f989e, 20);
  kit.steel.cyl(0.066, 0.066, 0.03, B.pump.x, B.pump.collar - 0.03, B.pump.z, 0x8f989e, 20);
  for (const dx of [-0.055, 0.055]) kit.steel.cyl(0.006, 0.006, 0.19, B.pump.x + dx, T + 0.06, B.pump.z + 0.036, 0x5c666d, 6);
  kit.steel.box(0.03, 0.12, 0.05, B.lever.x, T + 0.1, B.pump.z, 0x5c666d);
  kit.steel.beam([B.lever.x, T + 0.075, B.pump.z], [B.pump.x - 0.06, T + 0.075, B.pump.z], 0.022, 0x5c666d);
  // the dial
  const P = B.dial;
  kit.plates.add(P.r * 2, P.r * 2, [P.x, P.y, face], (c, w) => {
    const r = w / 2;
    c.translate(r, r);
    c.fillStyle = '#f7f4ea';
    c.strokeStyle = '#2c3035';
    c.lineWidth = r * 0.07;
    c.beginPath();
    c.arc(0, 0, r * 0.95, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    const a = (p: number): number => Math.PI * (0.75 + (1.5 * p) / PUMP.max);
    c.strokeStyle = '#3b8fd0';
    c.lineWidth = r * 0.13;
    c.beginPath();
    c.arc(0, 0, r * 0.8, a(PUMP.need), a(PUMP.max));
    c.stroke();
    c.lineWidth = r * 0.035;
    c.strokeStyle = '#1f2a1c';
    for (let p = 0; p <= PUMP.max; p += 5) {
      c.beginPath();
      c.moveTo(Math.cos(a(p)) * r * 0.86, Math.sin(a(p)) * r * 0.86);
      c.lineTo(Math.cos(a(p)) * r * (p % 10 ? 0.77 : 0.7), Math.sin(a(p)) * r * (p % 10 ? 0.77 : 0.7));
      c.stroke();
      if (p % 10 === 0) line(c, `${p}`, Math.cos(a(p)) * r * 0.52, Math.sin(a(p)) * r * 0.52, { size: r * 0.24, max: r * 0.4, align: 'center', weight: 700, colour: '#1f2a1c' });
    }
    line(c, '× air pressure', 0, r * 0.72, { size: r * 0.19, max: r * 1.02, align: 'center', weight: 700, colour: '#1f2a1c' });
  }, { px: 900 });
  // the block for the root pieces, the tiles the leaves lie on and the lens's stand
  kit.timber.box(0.26, 0.05, 0.09, (B.rack.apiapi + B.rack.bakau) / 2, T + 0.025, B.rackZ, 0x6b583f);
  for (const t of TREES) kit.paint.add(place(new THREE.BoxGeometry(0.15, 0.17, 0.012), B.leaves[t], T + 0.07, -0.24, -0.75, 0, 0), 0xf1efe6);
  kit.paint.add(place(new THREE.BoxGeometry(0.17, 0.18, 0.012), B.lens.x, T + 0.07, B.lens.z - 0.03, -0.75, 0, 0), 0x2f3b45);
  kit.steel.cyl(0.007, 0.007, 0.3, B.lens.x + 0.125, T, B.lens.z - 0.02, 0x8f989e, 8);
  kit.steel.beam([B.lens.x + 0.125, B.lens.y + 0.05, B.lens.z - 0.02], [B.lens.x + 0.085, B.lens.y + 0.02, B.lens.z + 0.05], 0.012, 0x8f989e);
  kit.steel.add(place(new THREE.TorusGeometry(0.088, 0.008, 6, 26), B.lens.x, B.lens.y, B.lens.z + 0.06, -0.6, 0, 0), 0x3a4147);
  // the tank of mud
  const deep = 0.36;
  const front = K.z + 0.055;
  const backZ = K.z - 0.03 - deep;
  kit.stone.box(K.half * 2, K.mud - T - 0.014, deep + 0.06, K.x, (T + K.mud - 0.014) / 2, (front + backZ) / 2, 0x201d1a);
  kit.stone.box(K.half * 2, 0.014, deep + 0.06, K.x, K.mud - 0.007, (front + backZ) / 2, 0x5d4730);
  for (const x of [K.x - K.half - 0.012, K.x + K.half + 0.012]) for (const z of [front + 0.02, backZ]) kit.steel.box(0.024, K.rim - T, 0.024, x, (K.rim + T) / 2, z, 0x5c666d);
  for (const y of [T + 0.012, K.rim]) {
    for (const z of [front + 0.02, backZ]) kit.steel.box(K.half * 2 + 0.048, 0.024, 0.024, K.x, y, z, 0x5c666d);
    for (const x of [K.x - K.half - 0.012, K.x + K.half + 0.012]) kit.steel.box(0.024, 0.024, deep + 0.1, x, y, (front + backZ) / 2, 0x5c666d);
  }
  for (const dx of [-0.065, 0.065]) kit.steel.box(0.02, 0.62, 0.03, B.gate.x + dx, T + 0.31, K.z - 0.05, 0x5c666d);
  kit.steel.box(0.16, 0.024, 0.034, B.gate.x, T + 0.62, K.z - 0.05, 0x5c666d);
  // the bough the seedlings hang from, on a post at the back
  const U = B.bough;
  kit.timber.box(0.06, 0.95, 0.06, 1.56, T + 0.47, B.back + 0.07, 0x7b674b);
  kit.timber.add(tube([[1.56, 1.6, B.back + 0.08], [1.36, 1.655, -0.44], [1.1, 1.645, U.z - 0.02], [0.78, 1.625, U.z], [0.62, 1.6, U.z + 0.02]], 0.024, 0.008, 7), 0x8c7f70, 'keep');
  for (const [x, dy, yaw, k] of [[0.62, 0.0, 1.4, 1], [0.68, 0.02, 0.5, 0.9], [0.66, 0.01, 2.4, 0.95], [1.2, 0.02, 0.9, 1], [1.24, 0.03, -0.7, 0.9], [1.18, 0.02, 2.2, 0.85], [0.86, 0.02, -0.5, 0.8], [1.4, 0.03, 0.3, 0.9]])
    kit.paint.add(place(leafBlade(0.13 * k, 0.062 * k), x, U.y + 0.035 + dy, U.z, 1.15, yaw * 1.3, 0.2), k > 0.92 ? 0x3f7f3a : 0x4d8f42);
  // two more seedlings that stay on the bough
  for (const [x, long] of [[1.2, 0.19], [0.76, 0.15]]) {
    kit.paint.add(place(new THREE.SphereGeometry(0.017, 8, 6), x, U.y + 0.022, U.z, 0, 0, 0, [1, 1.25, 1]), 0x7a5230);
    kit.paint.add(tube([[x, U.y + 0.01, U.z], [x + 0.002, U.y - long * 0.6, U.z], [x, U.y - long, U.z]], 0.007, 0.004, 7), 0x7f9a45, 'keep');
  }
  /* ---- printed plates ---- */
  kit.plates.add(3.2, 0.15, [0, T - 0.17, B.back + 0.572], (c, w, h) => nameplate(c, w, h, 'LIVING IN SALT WATER', 'Model values. The bakau seedlings are smaller than life'), { px: 420 });
  const tag = (s: string, x: number, y: number, z: number, w: number, rx = 0): void =>
    kit.plates.add(w, 0.045, [x, y, z], (c, pw, ph) => {
      c.fillStyle = '#f4efdf';
      c.beginPath();
      c.roundRect(0, 0, pw, ph, ph * 0.2);
      c.fill();
      block(c, s, pw / 2, ph * 0.54, ph * 0.94, { size: ph * 0.72, max: pw * 0.92, align: 'center', weight: 700, colour: '#1f2a1c' });
    }, { px: 900, rx });
  tag('Seawater', B.pump.x, T + 0.026, B.pump.z + 0.103, 0.17);
  tag('Sap', B.sap.x, T + 0.022, B.sap.z + 0.05, 0.09);
  tag('Roots', (B.rack.apiapi + B.rack.bakau) / 2, T + 0.026, B.rackZ + 0.048, 0.13);
  for (const t of TREES) tag(TREE_NAME[t], B.leaves[t], T + 0.022, -0.14, 0.15);
  tag('Tide gate', B.gate.x - 0.03, T + 0.03, K.z + 0.09, 0.19);

  /* ---- glass and water ---- */
  const glassMat = clearGlass(0.3);
  const glass = new Loose(
    [[
      [place(new THREE.CylinderGeometry(0.052, 0.052, B.pump.collar - T - 0.09, 20, 1, true), B.pump.x, (B.pump.collar + T + 0.04) / 2, B.pump.z), 0xffffff],
      [place(new THREE.CylinderGeometry(0.017, 0.017, B.sap.high + 0.02, 14, 1, true), B.sap.x, T + 0.02 + B.sap.high / 2, B.sap.z), 0xffffff],
      [place(new THREE.CircleGeometry(0.083, 26), B.lens.x, B.lens.y, B.lens.z + 0.06, -0.6, 0, 0), 0xffffff],
    ]],
    glassMat,
  ).mesh;
  glass.renderOrder = 3;
  object.add(glass);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x7fb7ae, transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false });
  const water = new THREE.Mesh(new THREE.BoxGeometry(K.half * 2 - 0.004, 1, deep + 0.09).translate(0, 0.5, 0), waterMat);
  water.position.set(K.x, K.mud, (front + backZ) / 2);
  water.renderOrder = 2;
  water.visible = false;
  object.add(water);

  /* ---- what moves ---- */
  const partMat = partMaterial(0.5);
  const parts: Piece[][] = [];
  const add = (p: Piece[]): number => parts.push(p) - 1;
  // each root piece: cut at the top, where the sap comes out, with its thin roots below
  const rootPiece = (colour: number, thick: number): Piece[] => {
    const out: Piece[] = [[new THREE.CylinderGeometry(thick, thick * 1.08, 0.13, 10).translate(0, 0.07, 0), colour], [new THREE.CylinderGeometry(thick * 0.82, thick * 0.82, 0.003, 10).translate(0, 0.1365, 0), 0xe9d7b4]];
    for (const [x, z] of [[-0.018, 0.004], [-0.007, -0.01], [0.006, 0.011], [0.018, -0.002]]) out.push([tube([[x * 0.4, 0.012, z * 0.4], [x, -0.03, z], [x * 1.4, -0.075, z]], 0.005, 0.0015, 5), colour]);
    return out;
  };
  const ROOT = { apiapi: add(rootPiece(0xb59a72, 0.015)), bakau: add(rootPiece(0x8a4f38, 0.019)) };
  // the sea in the pump's glass, and the sap in its tube
  add([[place(new THREE.CylinderGeometry(0.048, 0.048, 0.13, 18), B.pump.x, T + 0.135, B.pump.z), 0x7fb7ae]]);
  const SAPWATER = add([[new THREE.CylinderGeometry(0.0145, 0.0145, B.sap.high, 12).translate(0, B.sap.high / 2, 0), 0x9fd2ee]]);
  const PIPE = add([[tube([[B.pump.x, B.pump.collar + 0.145, B.pump.z], [B.pump.x + 0.03, B.pump.collar + 0.19, B.pump.z], [B.sap.x - 0.05, B.pump.collar + 0.17, B.sap.z], [B.sap.x, B.pump.collar + 0.04, B.sap.z], [B.sap.x, T + B.sap.high, B.sap.z]], 0.005, 0.005, 6, 22), 0xd9e2e4]]);
  const LEVER = add([[new THREE.BoxGeometry(0.02, B.lever.long, 0.016).translate(0, B.lever.long / 2, 0), 0x8f989e], [new THREE.CylinderGeometry(0.017, 0.017, 0.1, 12).translate(0, B.lever.long, 0), 0xd9412b], [place(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 12), 0, 0, 0, Math.PI / 2, 0, 0), 0x3a4147]]);
  const NEEDLE = add([[new THREE.BoxGeometry(0.007, B.dial.r * 0.8, 0.004).translate(0, B.dial.r * 0.32, 0), 0xc0392b], [place(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12), 0, 0, 0, Math.PI / 2, 0, 0), 0x2c3035]]);
  const leafPart = (t: Tree): Piece[] => {
    const api = t === 'apiapi';
    const long = api ? 0.125 : 0.15;
    const out: Piece[] = [
      [leafBlade(long, api ? 0.052 : 0.072), api ? 0x7c9a5a : 0x37762f],
      [place(new THREE.BoxGeometry(0.003, long * 0.94, 0.003), 0, long * 0.47, 0.002), api ? 0xb9c795 : 0x9fbf6a],
      [tube([[0, 0.004, 0], [0, -0.014, 0], [0.002, -0.03, 0]], 0.0028, 0.0024, 5), api ? 0xa9a36a : 0x8a6a3a],
    ];
    // the salt can just be seen as white specks
    if (api) for (let i = 0; i < 22; i++) out.push([place(new THREE.BoxGeometry(0.0026, 0.0026, 0.0026), Math.sin(i * 2.4) * 0.018 * Math.sin((Math.PI * (i + 2)) / 26), 0.018 + i * 0.0042, 0.005, i, i * 2, 0), 0xffffff]);
    return out;
  };
  const LEAF = { apiapi: add(leafPart('apiapi')), bakau: add(leafPart('bakau')) };
  const GATE = add([[new THREE.BoxGeometry(0.11, 0.3, 0.014).translate(0, 0.15, 0), 0x7d868c], [place(new THREE.BoxGeometry(0.09, 0.026, 0.03), 0, 0.31, 0.02), 0xd9a531]]);
  const dart = (): Piece[] => [
    [tube([[0, 0, 0], [0.003, -B.dart * 0.35, 0], [0, -B.dart * 0.72, 0], [0, -B.dart, 0]], 0.0065, 0.004, 8, 12), 0x86a34a],
    [place(new THREE.SphereGeometry(0.0095, 8, 6), 0, -B.dart * 0.68, 0, 0, 0, 0, [1, 5.4, 1]), 0x7c9440],
    [new THREE.ConeGeometry(0.0075, 0.022, 7).translate(0, 0.011, 0), 0xa9562f],
  ];
  const DART = Array.from({ length: DARTS }, () => add(dart()));
  const RIPE = add(dart());
  const CAP = add([[place(new THREE.SphereGeometry(0.019, 9, 7), U.x, U.y + 0.022, U.z, 0, 0, 0, [1, 1.25, 1]), 0x7a5230]]);
  const loose = new Loose(parts, partMat);
  loose.mesh.name = 'salt-bench-parts';
  object.add(loose.mesh);
  loose.put(CAP, 0, 0, 0);

  const ghosts = new Ghosts();
  const roots = { apiapi: ghosts.make(0.08, 0.2, 0.06, object), bakau: ghosts.make(0.08, 0.2, 0.06, object) };
  const leaves = { apiapi: ghosts.make(0.13, 0.15, 0.08, object), bakau: ghosts.make(0.13, 0.15, 0.08, object) };
  const lever = ghosts.make(0.13, 0.13, 0.08, object);
  const dartGrip = ghosts.make(0.09, 0.28, 0.08, object, U.x, U.y - 0.11, U.z);
  const gate = ghosts.make(0.18, 0.13, 0.08, object);

  /* ---- the screen ---- */
  const screen = makeScreen(1240, 560, B.screen.w, B.screen.h);
  screen.mesh.position.set(B.screen.x, B.screen.y, face + 0.002);
  object.add(screen.mesh);
  const draw = (v: SaltView): void => {
    const { c, w, h } = screen;
    c.fillStyle = S.back;
    c.fillRect(0, 0, w, h);
    text(c, 'Salt in 1 dm³ of water', 22, 42, 48, 580, S.paper, { title: true });
    const bar = (y: number, name: string, value: number | undefined, colour: string, note: string): void => {
      text(c, name, 22, y, 42, 330, S.paper);
      text(c, value === undefined ? '?' : `${value} g`, 604, y, 54, 200, value === undefined ? S.soft : colour, { align: 'right', weight: 800 });
      c.fillStyle = S.panel;
      c.fillRect(22, y + 32, 582, 48);
      if (value !== undefined) {
        c.fillStyle = colour;
        c.fillRect(22, y + 32, Math.max(5, (582 * value) / SEAWATER), 48);
      }
      if (note) text(c, note, 96, y + 57, 40, 496, S.lit, { weight: 700 });
    };
    bar(112, 'Seawater', SEAWATER, S.blue, '');
    TREES.forEach((t, i) => {
      const s = v.sap[t];
      const filling = v.root === t && s === undefined;
      bar(254 + i * 150, `${TREE_NAME[t]} sap`, s, t === 'apiapi' ? S.gold : S.lit, s !== undefined ? `${Math.round(keptOut(SAP[t]))}% of the salt kept out` : filling ? (v.tube > 0 ? `tube ${Math.floor(v.tube * 100)}% full` : 'pump the lever') : 'put its root in the pump');
    });
    const x = 632;
    if (v.leaf) lensPicture(c, x, 12, w - x - 12, h - 24, v.leaf);
    else {
      c.fillStyle = S.panel;
      c.beginPath();
      c.roundRect(x, 12, w - x - 12, h - 24, 14);
      c.fill();
      text(c, 'Under the lens', x + 24, 50, 46, 540, S.paper, { title: true });
      text(c, 'Put a leaf under the lens', x + (w - x - 12) / 2, h / 2, 42, 520, S.soft, { align: 'center' });
    }
    screen.changed();
  };

  const rig: SaltRig = {
    root: object,
    roots,
    lever,
    leaves,
    dart: dartGrip,
    gate,
    setRoot(t, x, y, z) {
      loose.put(ROOT[t], x, y, z);
      roots[t].position.set(x, y + 0.05, z);
    },
    setLever(angle) {
      // the angle is counted up from level, with the handle on the left
      loose.put(LEVER, B.lever.x, B.lever.y, B.pump.z + 0.035, 0, 0, Math.PI / 2 - angle);
      lever.position.set(B.lever.x - Math.cos(angle) * B.lever.long, B.lever.y + Math.sin(angle) * B.lever.long, B.pump.z + 0.035);
    },
    setDial(p) {
      loose.put(NEEDLE, P.x, P.y, face + 0.006, 0, 0, Math.PI * (0.75 - (1.5 * p) / PUMP.max));
    },
    setSap(part) {
      loose.put(SAPWATER, B.sap.x, T + 0.012, B.sap.z, 0, 0, 0, 1, Math.max(0.001, part), 1);
      loose.put(PIPE, 0, 0, 0, 0, 0, 0, 1);
    },
    setLeaf(t, x, y, z) {
      loose.put(LEAF[t], x, y, z, -0.75);
      leaves[t].position.set(x, y + 0.045, z);
    },
    setDart(i, at, turn = 0) {
      if (at) loose.put(DART[i], at[0], at[1], at[2], 0, 0, turn);
      else loose.put(DART[i], 0, 0.5, 0, 0, 0, 0, 1e-4);
    },
    setRipe(size, y) {
      loose.put(RIPE, U.x, y, U.z, 0, 0, 0, Math.max(1e-4, size));
    },
    setWater(level) {
      water.visible = level > 0.02;
      water.scale.y = Math.max(0.001, level * B.high);
    },
    setGate(level) {
      const y = T + 0.1 + level * B.gate.travel;
      loose.put(GATE, B.gate.x, y, K.z - 0.05);
      gate.position.set(B.gate.x, y + 0.31, K.z);
    },
    draw,
  };
  for (const t of TREES) {
    rig.setRoot(t, ...rootHome(t));
    rig.setLeaf(t, ...leafHome(t));
  }
  rig.setLever(B.lever.up);
  rig.setDial(0);
  rig.setSap(0);
  rig.setGate(0);
  rig.setRipe(1, U.y);
  for (let i = 0; i < DARTS; i++) rig.setDart(i, null);
  draw(IDLE_SALT);

  return {
    object,
    rig,
    shot: { position: [0, 1.75, 2.6], target: [0, 1.27, -0.35], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.geometry.dispose();
      glassMat.dispose();
      water.geometry.dispose();
      waterMat.dispose();
      partMat.dispose();
      screen.dispose();
    },
  };
}
