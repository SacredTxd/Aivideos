// The breathing-roots tank: a glass-fronted tank of black mud with a model mangrove tree in it. Four sets of roots
// hang on the board beside it, each on a card where its results are written; each can be planted under the tree. A
// gate on the left lets the tide in, a brush in a pot of wax covers the roots' pores, and the trunk can be pushed
// over by hand against a scale of degrees. The screen on the right shows the oxygen in the air inside the planted
// roots. Everything stands side by side and low, because the station's panel covers the lower part of the view.
// Built around its own origin: the visitor stands on the +z side, the open sea is behind, at -z.
import * as THREE from 'three';
import { place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { AIR, LEAN, NAME, ROOTS, TANK, TREE, type Cover, type Root } from '../../../stations/sims/mangrove/mangrove-breathing-roots.model';
import { Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { bench, SCREEN as S, text, tube } from '../../mangrove/benchwork';
import type { V } from '../../mangrove/creatures';
import { Loose, type Piece } from '../../mangrove/loose';
import { block, line, nameplate } from '../../mangrove/signs';

/** Where things are, in the exhibit's own space (metres). */
export const AIRY = {
  top: 0.8,
  /** the tank: its middle, half its width, the mud's surface and the glass's rim */
  tank: { x: -0.93, half: 0.6, mud: 1.1, rim: 1.4 },
  /** the plane the roots stand in, against the glass */
  z: -0.27,
  /** the plane things are carried in */
  carryZ: -0.16,
  back: -0.72,
  /** how deep the water stands over the mud at high tide */
  high: 0.21,
  gate: { x: -1.65, travel: 0.24 },
  pot: { x: -0.23, z: -0.2 },
  /** the four pegs on the board, by the place where the trunk would stand on the roots that hang there, and their size there */
  pegs: { plain: [0.13, 1.44], pencil: [0.69, 1.44], knee: [0.13, 1.06], prop: [0.69, 1.06] } as Record<Root, [number, number]>,
  small: 0.36,
  board: { x: 0.41, y: 1.225, w: 1.13, h: 0.77 },
  screen: { x: 1.365, w: 0.74 },
  /** the trunk is pushed at about this height above the mud */
  hold: 0.36,
} as const;

export interface TankView {
  planted: Root | null;
  oxygen: number;
  cover: Cover;
  /** the pores are in the air */
  open: boolean;
  trace: readonly [number, number, boolean][];
  air: Partial<Record<Root, number>>;
  lean: Partial<Record<Root, number>>;
}
export interface AiryRig {
  root: THREE.Object3D;
  /** unseen boxes to take hold of */
  grips: Record<Root, THREE.Object3D>;
  trunk: THREE.Object3D;
  gate: THREE.Object3D;
  brush: THREE.Object3D;
  setRoot(r: Root, x: number, y: number, z: number, size: number): void;
  /** the wax on a set's pores; it goes where the set goes */
  setWax(r: Root | null): void;
  setTrunk(degrees: number): void;
  setWater(level: number): void;
  setGate(level: number): void;
  setBrush(at: V | null): void;
  draw(view: TankView): void;
}
export const IDLE_TANK: TankView = { planted: null, oxygen: AIR.start, cover: null, open: false, trace: [], air: {}, lean: {} };

const BROWN = 0x6f5138;
const PALE = 0x8d6d4e;
const PORE = 0xf0dcae;

/** One set of roots, drawn around the place where the trunk enters the mud: up is +y, and everything stands close to one plane. */
function rootSet(kind: Root): { roots: Piece[]; wax: Piece[] } {
  const roots: Piece[] = [];
  const wax: Piece[] = [];
  const pore = (x: number, y: number, z = 0.012): void => void roots.push([place(new THREE.OctahedronGeometry(0.0074), x, y, z, 0, 0, 0, [1, 0.75, 0.6]), PORE]);
  const coat = (g: THREE.BufferGeometry): void => void wax.push([g, 0xf6efdb]);
  const down = (x: number, y: number, deep: number, lean: number, r = 0.007): void => void roots.push([tube([[x, y, 0], [x + lean * 0.5, y - deep * 0.55, 0.004], [x + lean, y - deep, 0]], r, 0.002, 4, 3), PALE]);
  // the stump the trunk stands on
  roots.push([tube([[0, 0.05, 0], [0, -0.03, 0], [0, -0.09, 0]], 0.045, 0.02, 8), BROWN]);
  if (kind === 'plain') {
    for (const [x, y] of [[-0.42, -0.15], [-0.3, -0.24], [-0.16, -0.28], [-0.03, -0.3], [0.12, -0.28], [0.27, -0.25], [0.43, -0.16]]) {
      roots.push([tube([[x * 0.03, 0.0, 0], [x * 0.35, y * 0.42, 0.006], [x * 0.72, y * 0.8, 0], [x, y, 0.004]], 0.017, 0.003, 6), BROWN]);
      for (const k of [0.5, 0.78]) down(x * k, y * (k + 0.05), 0.05, x > 0 ? 0.03 : -0.03, 0.005);
    }
  }
  if (kind === 'pencil') {
    for (const s of [-1, 1]) {
      // the cable root runs level, just under the mud, and the pencils stand up from it
      roots.push([tube([[0, -0.02, 0], [s * 0.1, -0.055, 0], [s * 0.35, -0.065, 0], [s * 0.57, -0.075, 0]], 0.022, 0.009, 7), BROWN]);
      [0.12, 0.2, 0.28, 0.36, 0.44, 0.53].forEach((x, i) => {
        const high = [0.13, 0.16, 0.12, 0.17, 0.135, 0.12][i];
        const z = i % 2 ? 0.014 : -0.012;
        roots.push([tube([[s * x, -0.06, 0], [s * x, 0.02, z], [s * (x + 0.004), high, z]], 0.0105, 0.006, 5), PALE]);
        for (const y of [0.35, 0.6, 0.85]) pore(s * (x + 0.002), high * y, z + 0.009);
        coat(tube([[s * x, 0.012, z], [s * x, high * 0.5, z], [s * (x + 0.004), high + 0.008, z]], 0.015, 0.0125, 5));
        if (i % 2 === 0) down(s * (x + 0.04), -0.065, 0.13, s * 0.02);
      });
    }
  }
  if (kind === 'knee') {
    for (const s of [-1, 1]) {
      const at = [0.16, 0.33, 0.5];
      const line: V[] = [[0, -0.02, 0], [s * 0.08, -0.06, 0]];
      at.forEach((x) => line.push([s * (x - 0.025), 0.035, 0], [s * x, 0.105, 0], [s * (x + 0.025), 0.035, 0], [s * (x + 0.075), -0.065, 0]));
      roots.push([tube(line, 0.021, 0.011, 6, 26), BROWN]);
      at.forEach((x) => {
        for (const [dx, y] of [[-0.022, 0.05], [0, 0.112], [0.022, 0.05], [-0.012, 0.085], [0.012, 0.085]]) pore(s * (x + dx), y, 0.017);
        coat(tube([[s * (x - 0.03), 0.014, 0], [s * (x - 0.02), 0.055, 0], [s * x, 0.112, 0], [s * (x + 0.02), 0.055, 0], [s * (x + 0.03), 0.014, 0]], 0.0245, 0.022, 5, 8));
        down(s * (x + 0.085), -0.06, 0.13, s * 0.015);
      });
    }
  }
  if (kind === 'prop') {
    for (const s of [-1, 1])
      [[0.16, 0.13, 0.01], [0.29, 0.21, -0.014], [0.42, 0.28, 0.014], [0.56, 0.34, -0.01]].forEach(([x, up, z]) => {
        roots.push([tube([[s * 0.012, up, 0], [s * x * 0.45, up * 0.93, z * 0.6], [s * x * 0.86, up * 0.42, z], [s * x, -0.02, z], [s * (x + 0.012), -0.2, z]], 0.0155, 0.007, 6, 11), BROWN]);
        for (const y of [0.035, 0.075, 0.115]) pore(s * (x - y * 0.32), y, z + 0.0135);
        coat(tube([[s * x, 0.012, z], [s * (x - 0.018), 0.06, z], [s * (x - 0.05), 0.145, z]], 0.0175, 0.018, 5));
        down(s * (x + 0.006), -0.1, 0.09, s * 0.03, 0.005);
        down(s * (x + 0.006), -0.12, 0.09, -s * 0.03, 0.005);
      });
  }
  return { roots, wax };
}

/** The model tree above the mud: a trunk with two boughs and a small crown. */
function treePieces(): Piece[] {
  const out: Piece[] = [[tube([[0, -0.05, 0], [0.004, 0.16, 0], [-0.004, 0.34, 0], [0.003, 0.5, 0]], 0.034, 0.018, 8), 0x8c7f70]];
  out.push([tube([[0, 0.4, 0], [0.07, 0.47, 0.01], [0.14, 0.51, 0.01]], 0.013, 0.005, 6), 0x8c7f70], [tube([[0, 0.42, 0], [-0.07, 0.49, 0], [-0.13, 0.52, 0]], 0.012, 0.005, 6), 0x8c7f70]);
  for (const [x, y, z, r] of [[0, 0.55, 0, 0.12], [0.14, 0.525, 0.01, 0.085], [-0.14, 0.53, -0.01, 0.09], [0.07, 0.585, 0.02, 0.08], [-0.07, 0.59, -0.02, 0.075]]) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    out.push([place(g, x, y, z, x * 5, y * 3, 0, [1, 0.62, 0.8]), y > 0.56 ? 0x4d7f3a : 0x3f6d31]);
  }
  // the pointer that runs along the scale of degrees
  out.push([place(new THREE.BoxGeometry(0.006, 0.05, 0.006), 0, AIRY.hold - 0.04, 0.036), 0xd9412b]);
  return out;
}

export function build(kit: ExhibitKit): Exhibit<AiryRig> {
  const object = new THREE.Group();
  const A = AIRY;
  const T = A.top;
  const K = A.tank;

  /* ---- what never moves ---- */
  bench(kit, 3.52, 0.6, T, A.back);
  // the tank: black mud with a thin brown skin on top, in a steel frame
  const deep = 0.36;
  const zMid = A.z - 0.03 - deep / 2;
  kit.stone.box(K.half * 2, K.mud - T - 0.014, deep, K.x, (T + K.mud - 0.014) / 2, zMid, 0x201d1a);
  kit.stone.box(K.half * 2, 0.014, deep, K.x, K.mud - 0.007, zMid, 0x5d4730);
  const front = A.z + 0.055;
  const backZ = A.z - 0.03 - deep;
  for (const x of [K.x - K.half - 0.012, K.x + K.half + 0.012]) for (const z of [front, backZ]) kit.steel.box(0.024, K.rim - T, 0.024, x, (K.rim + T) / 2, z, 0x5c666d);
  for (const y of [T + 0.012, K.rim]) {
    for (const z of [front, backZ]) kit.steel.box(K.half * 2 + 0.048, 0.024, 0.024, K.x, y, z, 0x5c666d);
    for (const x of [K.x - K.half - 0.012, K.x + K.half + 0.012]) kit.steel.box(0.024, 0.024, deep + 0.085, x, y, (front + backZ) / 2, 0x5c666d);
  }
  // the tide gate's frame
  for (const dx of [-0.075, 0.075]) kit.steel.box(0.022, 0.72, 0.03, A.gate.x + dx, T + 0.36, A.z - 0.05, 0x5c666d);
  kit.steel.box(0.18, 0.026, 0.034, A.gate.x, T + 0.72, A.z - 0.05, 0x5c666d);
  // the scale of degrees behind the trunk
  const R = A.hold - 0.03;
  kit.steel.box(0.5, 0.02, 0.02, K.x, K.mud + R + 0.075, A.z - 0.09, 0x5c666d);
  for (const k of [-1, 1]) kit.steel.box(0.018, K.mud + R + 0.075 - K.rim + 0.02, 0.018, K.x + k * 0.24, (K.mud + R + 0.075 + K.rim) / 2, A.z - 0.09, 0x5c666d);
  kit.plates.add(0.48, 0.15, [K.x, K.mud + R + 0.005, A.z - 0.078], (c, w, h) => {
    c.fillStyle = '#f4efdf';
    c.beginPath();
    c.roundRect(0, 0, w, h, h * 0.08);
    c.fill();
    const px = w / 0.48;
    const cy = h / 2 + (R + 0.005) * px;
    c.lineWidth = px * 0.0016;
    c.strokeStyle = '#1f2a1c';
    for (let d = -25; d <= 25; d++) {
      const a = (d * Math.PI) / 180;
      const long = d % 5 ? 0.012 : 0.024;
      c.beginPath();
      c.moveTo(w / 2 + Math.sin(a) * R * px, cy - Math.cos(a) * R * px);
      c.lineTo(w / 2 + Math.sin(a) * (R + long) * px, cy - Math.cos(a) * (R + long) * px);
      c.stroke();
      if (d % 10 === 0) line(c, `${Math.abs(d)}°`, w / 2 + Math.sin(a) * (R + 0.043) * px, cy - Math.cos(a) * (R + 0.043) * px, { size: px * 0.029, max: px * 0.06, align: 'center', weight: 700, colour: '#1f2a1c' });
    }
  }, { px: 900 });
  // the pot of wax
  kit.paint.cyl(0.05, 0.043, 0.09, A.pot.x, T, A.pot.z, 0x2f5d78, 16);
  kit.paint.cyl(0.044, 0.044, 0.004, A.pot.x, T + 0.082, A.pot.z, 0xf3ecd6, 16);
  // the board the roots hang on, and the frame of the screen beside it
  const D = A.board;
  const low = D.y - D.h / 2;
  kit.paint.box(1.98, D.h + 0.05, 0.04, (D.x - D.w / 2 + A.screen.x + A.screen.w / 2) / 2, D.y, A.back + 0.07, 0x30463a);
  for (const x of [D.x - D.w / 2 + 0.05, A.screen.x + A.screen.w / 2 - 0.05]) kit.timber.box(0.07, low - T + 0.02, 0.06, x, (low + T) / 2, A.back + 0.07, 0x7b674b);
  const face = A.back + 0.092;
  for (const r of ROOTS) kit.steel.box(0.02, 0.02, 0.1, A.pegs[r][0], A.pegs[r][1] + 0.015, face + 0.04, 0x8f989e);
  kit.plates.add(3.2, 0.15, [0, T - 0.17, A.back + 0.572], (c, w, h) => nameplate(c, w, h, 'HOW ROOTS BREATHE IN MUD', `One day passes in ${TANK.daySeconds} seconds. Model values`), { px: 420 });
  const tag = (s: string, x: number, y: number, z: number, w = 0.24): void =>
    kit.plates.add(w, 0.05, [x, y, z], (c, pw, ph) => {
      c.fillStyle = '#f4efdf';
      c.beginPath();
      c.roundRect(0, 0, pw, ph, ph * 0.2);
      c.fill();
      block(c, s, pw / 2, ph * 0.54, ph * 0.9, { size: ph * 0.62, max: pw * 0.92, align: 'center', weight: 700, colour: '#1f2a1c' });
    }, { px: 900 });
  tag('Tide gate', A.gate.x, T + 0.045, A.z + 0.03, 0.18);
  tag('Wax', A.pot.x, T + 0.035, A.pot.z + 0.056, 0.085);

  /* ---- water and glass: one clear mesh each ---- */
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x7fb7ae, transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false });
  const water = new THREE.Mesh(new THREE.BoxGeometry(K.half * 2 - 0.004, 1, deep + 0.075).translate(0, 0.5, 0), waterMat);
  water.position.set(K.x, K.mud, (front + backZ) / 2);
  water.renderOrder = 2;
  water.visible = false;
  object.add(water);

  /* ---- what moves ---- */
  const partMat = partMaterial(0.65);
  const sets = ROOTS.map((r) => rootSet(r));
  const parts: Piece[][] = sets.map((s) => s.roots);
  const TREE_PART = parts.length;
  parts.push(treePieces());
  const GATE = parts.length;
  parts.push([[new THREE.BoxGeometry(0.13, 0.34, 0.014).translate(0, 0.17, 0), 0x7d868c], [place(new THREE.BoxGeometry(0.1, 0.026, 0.03), 0, 0.35, 0.02), 0xd9a531], [new THREE.BoxGeometry(0.02, 0.05, 0.02).translate(0, 0.35, 0.008), 0x5c666d]]);
  const BRUSH = parts.length;
  parts.push([
    [new THREE.CylinderGeometry(0.008, 0.0065, 0.16, 8).translate(0, 0.13, 0), 0xb0793f],
    [new THREE.CylinderGeometry(0.0115, 0.0115, 0.026, 8).translate(0, 0.04, 0), 0xaab3b9],
    [new THREE.CylinderGeometry(0.013, 0.005, 0.034, 8).translate(0, 0.014, 0), 0xf3ecd6],
  ]);
  // the wax comes last: it is only drawn while there is some on a root
  const WAX = parts.length;
  parts.push(...sets.map((s) => s.wax));
  const loose = new Loose(parts, partMat);
  loose.first(WAX);
  loose.mesh.name = 'breathing-roots-parts';
  object.add(loose.mesh);

  const ghosts = new Ghosts();
  const grips = {} as Record<Root, THREE.Object3D>;
  for (const r of ROOTS) grips[r] = ghosts.make(0.46, 0.22, 0.06, object);
  const trunk = ghosts.make(0.17, 0.4, 0.1, object, K.x, K.mud + 0.38, A.z);
  const gate = ghosts.make(0.2, 0.14, 0.08, object);
  const brush = ghosts.make(0.12, 0.2, 0.1, object);

  const at = {} as Record<Root, [number, number, number, number]>;
  let waxOn: Root | null = null;
  const dress = (r: Root): void => {
    const [x, y, z, k] = at[r];
    loose.put(WAX + ROOTS.indexOf(r), x, y, z, 0, 0, 0, waxOn === r ? k : 1e-4);
  };
  const setRoot = (r: Root, x: number, y: number, z: number, k: number): void => {
    at[r] = [x, y, z, k];
    loose.put(ROOTS.indexOf(r), x, y, z, 0, 0, 0, k);
    dress(r);
    // planted, only the low half under the mud can be taken hold of, so the trunk stays free to push
    grips[r].position.set(x, y + (k > 0.8 ? -0.06 : 0), z + 0.02);
    grips[r].scale.set(k > 0.8 ? 1.16 : 0.52, k > 0.8 ? 0.42 : 0.26, 0.07);
  };

  /* ---- the four cards, one screen: a set's results are written on its own card ---- */
  const cards = makeScreen(1130, 770, D.w, D.h, false);
  cards.mesh.position.set(D.x, D.y, face + 0.002);
  object.add(cards.mesh);
  const drawCards = (v: TankView): void => {
    const { c, w, h } = cards;
    c.fillStyle = '#30463a';
    c.fillRect(0, 0, w, h);
    for (const r of ROOTS) {
      const [mx, my] = A.pegs[r];
      // 1 pixel is 1 mm
      const x = (mx - D.x + D.w / 2) * 1000 - 275;
      const y = (D.y + D.h / 2 - my) * 1000 - 180;
      c.fillStyle = v.planted === r ? '#e3ebc9' : '#f4efdf';
      c.beginPath();
      c.roundRect(x, y, 550, 370, 16);
      c.fill();
      // the mud, behind the part of each set that stands in it
      c.fillStyle = '#c9b594';
      c.fillRect(x + 12, y + 180, 526, 112);
      text(c, NAME[r], x + 18, y + 34, 46, 336, S.ink, { title: true });
      text(c, TREE[r], x + 534, y + 36, 42, 172, '#4f5a48', { align: 'right' });
      const o = v.air[r];
      const l = v.lean[r];
      const cell = (i: number, name: string, value: string | null, colour: string): void => {
        c.fillStyle = '#ffffff';
        c.fillRect(x + 12 + i * 266, y + 302, 260, 58);
        text(c, name, x + 24 + i * 266, y + 332, 36, 130, '#4f5a48');
        text(c, value ?? '?', x + 262 + i * 266, y + 332, 50, 110, value ? colour : '#9aa08c', { align: 'right', weight: 800 });
      };
      cell(0, 'oxygen', o === undefined ? null : `${o}%`, o !== undefined && o <= AIR.least ? '#a8321f' : '#20713a');
      cell(1, 'lean', l === undefined ? null : `${LEAN[r]}°`, S.ink);
    }
    cards.changed();
  };

  /* ---- the oxygen meter ---- */
  const screen = makeScreen(740, 770, A.screen.w, D.h);
  screen.mesh.position.set(A.screen.x, D.y, face + 0.002);
  object.add(screen.mesh);
  const drawMeter = (v: TankView): void => {
    const { c, w, h } = screen;
    c.fillStyle = S.back;
    c.fillRect(0, 0, w, h);
    text(c, 'Oxygen inside the roots', 24, 44, 50, w - 48, S.paper, { title: true });
    const good = v.open;
    if (v.planted) {
      text(c, `${v.oxygen.toFixed(v.oxygen < 9.95 ? 1 : 0)}%`, 24, 150, 140, 330, good ? S.lit : S.red, { title: true });
      const say = v.cover === 'wax' ? ['pores under', 'the wax'] : v.cover === 'tide' ? ['pores under', 'the water'] : v.open ? ['pores open', 'to the air'] : ['no pores', 'in the air'];
      say.forEach((t, i) => text(c, t, w - 26, 124 + i * 50, 44, 300, good ? S.lit : S.red, { align: 'right' }));
    } else {
      text(c, 'Plant some roots', 24, 122, 48, w - 48, S.soft);
      text(c, 'to take a reading', 24, 176, 48, w - 48, S.soft);
    }
    // the last days
    const g = { x: 100, y: 246, w: 612, h: 412 };
    c.fillStyle = S.panel;
    c.fillRect(g.x, g.y, g.w, g.h);
    const top = 24;
    const span = 5;
    const py = (o: number): number => g.y + g.h - (o / top) * g.h;
    const now = v.trace.length ? v.trace[v.trace.length - 1][0] : 0;
    const from = Math.max(0, now - span);
    const px = (d: number): number => g.x + ((d - from) / span) * g.w;
    c.lineWidth = 3;
    for (const o of [0, 5, 10, 15, 20]) {
      c.strokeStyle = 'rgba(159,192,177,0.35)';
      c.beginPath();
      c.moveTo(g.x, py(o));
      c.lineTo(g.x + g.w, py(o));
      c.stroke();
      if (o % 10 === 0) text(c, o ? `${o}%` : '0', g.x - 12, py(o), 40, 86, S.soft, { align: 'right' });
    }
    for (let d = Math.ceil(from - 1e-6); d <= from + span + 1e-6; d++) text(c, `${d}`, Math.min(px(d), w - 24), g.y + g.h + 30, 40, 70, S.soft, { align: 'center' });
    text(c, 'days in the mud', g.x + g.w / 2, g.y + g.h + 80, 42, 500, S.soft, { align: 'center' });
    c.setLineDash([16, 12]);
    c.lineWidth = 4;
    c.strokeStyle = S.blue;
    c.beginPath();
    c.moveTo(g.x, py(AIR.outside));
    c.lineTo(g.x + g.w, py(AIR.outside));
    c.stroke();
    c.setLineDash([]);
    text(c, `air ${AIR.outside}%`, g.x + g.w - 12, py(AIR.outside) - 26, 38, 260, S.blue, { align: 'right' });
    // open pores in green, covered pores or none in red
    c.lineWidth = 11;
    c.lineCap = 'round';
    for (let i = 1; i < v.trace.length; i++) {
      const a = v.trace[i - 1];
      const b = v.trace[i];
      if (a[0] < from) continue;
      c.strokeStyle = b[2] || v.planted === 'plain' ? S.red : S.lit;
      c.beginPath();
      c.moveTo(px(a[0]), py(a[1]));
      c.lineTo(px(b[0]), py(b[1]));
      c.stroke();
    }
    screen.changed();
  };
  let cardsNow = '';
  const draw = (v: TankView): void => {
    const key = `${v.planted}${JSON.stringify(v.air)}${JSON.stringify(v.lean)}`;
    if (key !== cardsNow) {
      cardsNow = key;
      drawCards(v);
    }
    drawMeter(v);
  };

  const rig: AiryRig = {
    root: object,
    grips,
    trunk,
    gate,
    brush,
    setRoot,
    setWax(r) {
      waxOn = r;
      loose.first(r ? parts.length : WAX);
      for (const k of ROOTS) dress(k);
    },
    setTrunk(degrees) {
      const a = (-degrees * Math.PI) / 180;
      loose.put(TREE_PART, K.x, K.mud, A.z, 0, 0, a);
      trunk.position.set(K.x + Math.sin(-a) * 0.4, K.mud + Math.cos(a) * 0.4, A.z);
    },
    setWater(level) {
      water.visible = level > 0.02;
      water.scale.y = Math.max(0.001, level * A.high);
    },
    setGate(level) {
      const y = T + 0.12 + level * A.gate.travel;
      loose.put(GATE, A.gate.x, y, A.z - 0.05);
      gate.position.set(A.gate.x, y + 0.35, A.z);
    },
    setBrush(p) {
      if (p) loose.put(BRUSH, p[0], p[1], p[2], 0.5, 0, -0.35);
      else loose.put(BRUSH, A.pot.x, T + 0.075, A.pot.z, 0, 0, -0.22);
      const [x, y, z] = p ?? [A.pot.x + 0.02, T + 0.09, A.pot.z];
      brush.position.set(x + 0.03, y + 0.1, z);
    },
    draw,
  };
  for (const r of ROOTS) rig.setRoot(r, A.pegs[r][0], A.pegs[r][1], face + 0.05, A.small);
  rig.setWax(null);
  rig.setTrunk(-14);
  rig.setGate(0);
  rig.setBrush(null);
  draw(IDLE_TANK);

  return {
    object,
    rig,
    shot: { position: [0, 1.75, 2.6], target: [0, 1.27, -0.35], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      water.geometry.dispose();
      waterMat.dispose();
      partMat.dispose();
      screen.dispose();
      cards.dispose();
    },
  };
}
/** where a set hangs on the board */
export const pegAt = (r: Root): V => [AIRY.pegs[r][0], AIRY.pegs[r][1], AIRY.back + 0.142];
