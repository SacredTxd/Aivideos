// The half-life table: a shallow tray of 200 coins (or 200 dice), a magnetic bar that slides over it on two
// rails and lifts out the ones that have decayed, a box for those at the right, two cups at the left with the
// coins and the dice in them, and a graph board behind with a brass pointer on its lower edge.
// Built around its own origin with the visitor on the +z side. While nobody plays it is three draw calls: the
// coins, the moving boxes (tray, bar and pointer) and one printed sheet with the graph and every label on it.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export type PieceKind = 'coins' | 'dice';

/** What the graph board shows. */
export interface HalfLifeGraph {
  coins: number[];
  dice: number[];
  /** the average curve of each set, drawn once its points are in */
  curveCoins: ((n: number) => number) | null;
  curveDice: ((n: number) => number) | null;
  /** where the pointer stands, in shakes, or null while it is parked */
  cursor: number | null;
  /** the number the line through the points gives at the pointer */
  cursorAt: number | null;
}

export interface HalfLifeRig {
  /** the exhibit's own space: x to the visitor's right, y up, z towards the visitor */
  root: THREE.Object3D;
  /** what the hand takes hold of */
  trayGrip: THREE.Object3D;
  /** the floor of the tray, where coins are picked out to be marked */
  floor: THREE.Object3D;
  barGrip: THREE.Object3D;
  pointer: THREE.Object3D;
  cups: Record<PieceKind, THREE.Object3D>;
  /** the middle of the tray's floor, its inside width and depth; the box; the mouths of the cups; the bar's travel */
  spots: { tray: { x: number; y: number; z: number; w: number; d: number }; box: { x: number; y: number; z: number; w: number; d: number }; cup: Record<PieceKind, [number, number, number]>; barFrom: number; barTo: number };
  /** which set lies in the tray, and whether it is drawn in full detail */
  show(kind: PieceKind, fine: boolean): void;
  setPiece(i: number, position: THREE.Vector3, turn: THREE.Quaternion): void;
  setMarked(i: number, on: boolean): void;
  piecesMoved(): void;
  setTray(dx: number): void;
  setBar(x: number): void;
  /** put the pointer at a number of shakes on the graph's axis */
  setPointer(shakes: number): void;
  /** the number of shakes at an x in the exhibit's own space */
  shakesAt(x: number): number;
  xOfShakes(n: number): number;
  pointerY: number;
  pointerZ: number;
  paint(g: HalfLifeGraph): void;
  /** the turn that lays a coin heads up (or six up) or shows another face: 0 is the decayed face, 1 to 5 the others (coins have only 1) */
  face(kind: PieceKind, side: number, yaw: number, out: THREE.Quaternion): THREE.Quaternion;
}

const COUNT = 200;
const TOP = 0.84;
const TRAY = { x: -0.06, y: TOP + 0.035, z: 0.14, w: 1.34, d: 0.62 };
const BOX = { x: 1.05, y: TOP + 0.03, z: 0.14, w: 0.46, d: 0.62 };
const CUPS: Record<PieceKind, [number, number, number]> = { coins: [-1.3, TOP, 0.34], dice: [-1.0, TOP, -0.1] };
const BAR_Y = TOP + 0.13;
const BAR_FROM = TRAY.x - TRAY.w / 2 - 0.05;
const BAR_TO = BOX.x;
const BOARD = { x: 0, y: 1.5, z: -0.4, w: 2.3, h: 0.84 };
/** the printed sheet: the graph on top, the labels under it */
const SHEET = { w: 1536, h: 768, graph: 600 };
/** the graph's axes, in pixels of the sheet */
const AXES = { x0: 118, x1: 1486, y0: 520, y1: 74, shakes: 12, count: 200 };
const COIN_R = 0.026;
const COIN_H = 0.007;
const DIE = 0.04;
const INK = '#1d2530';
const COIN_INK = '#b5480f';
const DICE_INK = '#0c6a7c';

export function build(kit: ExhibitKit): Exhibit<HalfLifeRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.timber.box(2.96, 0.06, 1.14, 0, TOP - 0.03, 0.08, 0xb98a56);
  for (const x of [-1.32, 1.32]) for (const z of [-0.36, 0.52]) kit.paint.box(0.09, TOP - 0.06, 0.09, x, (TOP - 0.06) / 2, z, 0x39424d);
  kit.paint.box(2.6, 0.06, 0.06, 0, 0.2, 0.52, 0x39424d);
  kit.paint.box(2.6, 0.06, 0.06, 0, 0.2, -0.36, 0x39424d);
  kit.paint.box(2.7, 0.24, 0.03, 0, TOP - 0.19, 0.635, 0x2b343f);
  // the board and its posts
  kit.paint.box(BOARD.w + 0.1, BOARD.h + 0.1, 0.05, BOARD.x, BOARD.y, BOARD.z - 0.032, 0x2b343f);
  for (const x of [-1, 1]) kit.paint.box(0.07, 1.3, 0.07, x, 0.65, BOARD.z - 0.09, 0x39424d);
  kit.steel.box(BOARD.w, 0.018, 0.018, BOARD.x, BOARD.y - BOARD.h / 2 - 0.055, BOARD.z + 0.05, 0xb9c0c7);
  // the box for the decayed ones
  kit.paint.box(BOX.w + 0.03, 0.02, BOX.d + 0.03, BOX.x, TOP + 0.01, BOX.z, 0x59626d);
  for (const s of [-1, 1]) {
    kit.paint.box(BOX.w + 0.05, 0.085, 0.02, BOX.x, TOP + 0.0425, BOX.z + s * (BOX.d / 2 + 0.015), 0x59626d);
    kit.paint.box(0.02, 0.085, BOX.d + 0.05, BOX.x + s * (BOX.w / 2 + 0.015), TOP + 0.0425, BOX.z, 0x59626d);
  }
  // the rails the bar runs on
  for (const z of [-0.245, 0.525]) kit.steel.box(BAR_TO - BAR_FROM + 0.34, 0.016, 0.016, (BAR_FROM + BAR_TO) / 2, BAR_Y + 0.006, z, 0xb9c0c7);
  for (const x of [BAR_FROM - 0.14, BAR_TO + 0.17]) for (const z of [-0.245, 0.525]) kit.steel.box(0.016, BAR_Y - TOP, 0.016, x, (BAR_Y + TOP) / 2, z, 0xb9c0c7);
  // the cups
  for (const kind of ['coins', 'dice'] as const) {
    const [x, y, z] = CUPS[kind];
    const cup = new THREE.CylinderGeometry(0.095, 0.075, 0.18, 18, 1, true);
    const inside = cup.clone().scale(-0.94, 1, 0.94);
    const colour = kind === 'coins' ? 0xb5561f : 0x13788b;
    kit.paint.add(place(cup, x, y + 0.09, z), colour);
    // (the inside: the same tube mirrored, which turns its faces inwards)
    kit.paint.add(place(inside, x, y + 0.09, z), 0x20262d);
    kit.paint.cyl(0.076, 0.076, 0.01, x, y, z, 0x20262d, 18);
  }
  kit.colliders.push(boxCollider(0, 1.05, 0.05, 3.0, 2.1, 1.2));

  /* ---- the printed sheet: the graph and every label, one mesh ---- */
  const canvas = document.createElement('canvas');
  canvas.width = SHEET.w;
  canvas.height = SHEET.h;
  const c = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const sheetMat = new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
  /** a printed rectangle w x h metres showing a patch of the sheet (pixels) */
  const print = (w: number, h: number, px: [number, number, number, number], at: [number, number, number], rx = 0) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px[0] + uv.getX(i) * px[2]) / SHEET.w, 1 - (px[1] + (1 - uv.getY(i)) * px[3]) / SHEET.h);
    return place(g, at[0], at[1], at[2], rx);
  };
  const LABEL_Y = SHEET.graph + 8;
  const sheet = new THREE.Mesh(
    merge([
      print(BOARD.w, BOARD.h, [0, 0, SHEET.w, SHEET.graph], [BOARD.x, BOARD.y, BOARD.z]),
      print(1.6, 0.2, [0, LABEL_Y, 960, 120], [0, TOP - 0.19, 0.652]),
      print(0.2, 0.075, [970, LABEL_Y, 160, 60], [CUPS.coins[0], TOP + 0.004, CUPS.coins[2] + 0.155], -Math.PI / 2),
      print(0.2, 0.075, [1140, LABEL_Y, 160, 60], [CUPS.dice[0], TOP + 0.004, CUPS.dice[2] + 0.155], -Math.PI / 2),
      print(0.42, 0.075, [970, LABEL_Y + 64, 336, 60], [BOX.x, TOP + 0.045, BOX.z + BOX.d / 2 + 0.028]),
    ]),
    sheetMat,
  );
  object.add(sheet);
  const label = (x: number, y: number, w: number, h: number, bg: string, text: string, size: number, ink = '#ffffff') => {
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${size}px ${FONT}`;
    c.fillText(text, x + w / 2, y + h * 0.54);
  };
  c.fillStyle = '#2b343f';
  c.fillRect(0, SHEET.graph, SHEET.w, SHEET.h - SHEET.graph);
  label(0, LABEL_Y, 960, 120, '#2b343f', 'Which atom decays next?', 66, '#ffe39a');
  label(970, LABEL_Y, 160, 60, COIN_INK, 'Coins', 40);
  label(1140, LABEL_Y, 160, 60, DICE_INK, 'Dice', 40);
  label(970, LABEL_Y + 64, 336, 60, '#f4f1e8', 'Decayed', 42, INK);

  const X = (n: number) => AXES.x0 + ((AXES.x1 - AXES.x0) * n) / AXES.shakes;
  const Y = (v: number) => AXES.y0 + ((AXES.y1 - AXES.y0) * v) / AXES.count;
  const paint = (g: HalfLifeGraph) => {
    c.fillStyle = '#f7f4ea';
    c.fillRect(0, 0, SHEET.w, SHEET.graph);
    c.lineWidth = 2;
    c.strokeStyle = '#d8d3c4';
    c.fillStyle = INK;
    c.font = `600 30px ${BODY}`;
    c.textBaseline = 'middle';
    for (let v = 0; v <= AXES.count; v += 50) {
      c.beginPath();
      c.moveTo(AXES.x0, Y(v));
      c.lineTo(AXES.x1, Y(v));
      c.stroke();
      c.textAlign = 'right';
      c.fillText(String(v), AXES.x0 - 14, Y(v));
    }
    c.textAlign = 'center';
    for (let n = 0; n <= AXES.shakes; n++) c.fillText(String(n), X(n), AXES.y0 + 26);
    c.fillText('Number of shakes', (AXES.x0 + AXES.x1) / 2, AXES.y0 + 60);
    c.textAlign = 'left';
    c.fillText('Number left', 20, 34);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(AXES.x0, AXES.y1 - 12);
    c.lineTo(AXES.x0, AXES.y0);
    c.lineTo(AXES.x1 + 10, AXES.y0);
    c.stroke();
    // half of the number at the start
    c.strokeStyle = '#8a2f6b';
    c.lineWidth = 3;
    c.setLineDash([14, 10]);
    c.beginPath();
    c.moveTo(AXES.x0, Y(100));
    c.lineTo(AXES.x1, Y(100));
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#8a2f6b';
    c.textAlign = 'right';
    c.font = `700 30px ${BODY}`;
    c.fillText('half of 200', AXES.x1, Y(100) - 22);

    const run = (points: number[], curve: ((n: number) => number) | null, ink: string, square: boolean) => {
      if (curve) {
        c.strokeStyle = ink;
        c.globalAlpha = 0.4;
        c.lineWidth = 9;
        c.beginPath();
        for (let n = 0; n <= AXES.shakes + 0.001; n += 0.1) c.lineTo(X(n), Y(curve(n)));
        c.stroke();
        c.globalAlpha = 1;
      }
      if (points.length < 2 && !square) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(X(0), Y(points[0]), 11, 0, Math.PI * 2);
        c.fill();
        return;
      }
      if (points.length < 2) return;
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.beginPath();
      points.forEach((v, n) => c.lineTo(X(n), Y(v)));
      c.stroke();
      c.fillStyle = ink;
      points.forEach((v, n) => {
        c.beginPath();
        if (square) c.rect(X(n) - 10, Y(v) - 10, 20, 20);
        else c.arc(X(n), Y(v), 11, 0, Math.PI * 2);
        c.fill();
      });
    };
    run(g.coins, g.curveCoins, COIN_INK, false);
    run(g.dice, g.curveDice, DICE_INK, true);
    // a key, once there is something to tell apart
    c.textAlign = 'left';
    c.font = `800 34px ${BODY}`;
    if (g.coins.length > 1) {
      c.fillStyle = COIN_INK;
      c.beginPath();
      c.arc(1090, 40, 11, 0, Math.PI * 2);
      c.fill();
      c.fillText('coins', 1112, 42);
    }
    if (g.dice.length > 1) {
      c.fillStyle = DICE_INK;
      c.fillRect(1240, 30, 20, 20);
      c.fillText('dice', 1272, 42);
    }
    if (g.cursor !== null) {
      const x = X(g.cursor);
      c.strokeStyle = '#c0201f';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x, AXES.y1 - 10);
      c.lineTo(x, SHEET.graph);
      c.stroke();
      if (g.cursorAt !== null) {
        c.beginPath();
        c.arc(x, Y(g.cursorAt), 17, 0, Math.PI * 2);
        c.stroke();
        const text = `${Math.round(g.cursorAt)} left at ${g.cursor.toFixed(1)} shakes`;
        c.font = `800 36px ${BODY}`;
        const w = c.measureText(text).width + 28;
        const tx = Math.min(AXES.x1 - w, x + 26);
        const ty = Math.max(AXES.y1 + 8, Y(g.cursorAt) - 78);
        c.fillStyle = '#c0201f';
        c.fillRect(tx, ty, w, 52);
        c.fillStyle = '#ffffff';
        c.textAlign = 'left';
        c.fillText(text, tx + 14, ty + 27);
      }
    }
    map.needsUpdate = true;
  };

  /* ---- the coins and the dice: one texture, one material, a mesh each, only one of them shown ---- */
  const art = document.createElement('canvas');
  art.width = 512;
  art.height = 256;
  const a = art.getContext('2d')!;
  const tile = (i: number, bg: string, draw: () => void) => {
    a.save();
    a.translate((i % 4) * 128, Math.floor(i / 4) * 128);
    a.fillStyle = bg;
    a.fillRect(0, 0, 128, 128);
    draw();
    a.restore();
  };
  const letter = (t: string, ink: string) => () => {
    a.strokeStyle = ink;
    a.lineWidth = 7;
    a.beginPath();
    a.arc(64, 64, 52, 0, Math.PI * 2);
    a.stroke();
    a.fillStyle = ink;
    a.font = `800 72px ${FONT}`;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.fillText(t, 64, 69);
  };
  tile(0, '#ffc02e', letter('H', '#6b3a00'));
  tile(1, '#cfd8e0', letter('T', '#4a5866'));
  const PIPS: Record<number, [number, number][]> = {
    1: [[64, 64]],
    2: [[34, 34], [94, 94]],
    3: [[32, 32], [64, 64], [96, 96]],
    4: [[34, 34], [94, 34], [34, 94], [94, 94]],
    5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]],
    6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]],
  };
  for (let n = 1; n <= 6; n++)
    tile(n + 1, n === 6 ? '#ffc02e' : '#e6ebf0', () => {
      a.fillStyle = n === 6 ? '#6b3a00' : '#22303d';
      for (const [x, y] of PIPS[n]) {
        a.beginPath();
        a.arc(x, y, n === 6 ? 14 : 13, 0, Math.PI * 2);
        a.fill();
      }
    });
  const artMap = new THREE.CanvasTexture(art);
  artMap.colorSpace = THREE.SRGBColorSpace;
  artMap.anisotropy = 8;
  const pieceMat = new THREE.MeshStandardMaterial({ map: artMap, roughness: 0.42, metalness: 0.15 });
  /** point a geometry's u, v (0..1) at one tile of the picture */
  const onTile = (g: THREE.BufferGeometry, i: number, flat = false) => {
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      const u = flat ? 0.06 : 0.02 + uv.getX(k) * 0.96;
      const v = flat ? 0.06 : 0.02 + uv.getY(k) * 0.96;
      uv.setXY(k, ((i % 4) + u) / 4, 1 - (Math.floor(i / 4) + 1 - v) / 2);
    }
    return g;
  };
  const coin = (sides: number, rim: boolean) => {
    const parts = [
      onTile(new THREE.CircleGeometry(COIN_R, sides), 0).rotateX(-Math.PI / 2).translate(0, COIN_H / 2, 0),
      onTile(new THREE.CircleGeometry(COIN_R, sides), 1).rotateX(Math.PI / 2).translate(0, -COIN_H / 2, 0),
    ];
    if (rim) parts.push(onTile(new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_H, sides, 1, true), 1, true));
    return merge(parts);
  };
  const coinRough = coin(8, false);
  const coinFine = coin(16, true);
  const dieGeo = new THREE.BoxGeometry(DIE, DIE, DIE);
  {
    // box faces come in the order +x, -x, +y, -y, +z, -z: opposite faces of a die add up to seven
    const face = [3, 4, 6, 1, 2, 5];
    const uv = dieGeo.attributes.uv;
    for (let k = 0; k < uv.count; k++) {
      const i = face[Math.floor(k / 4)] + 1;
      uv.setXY(k, ((i % 4) + 0.02 + uv.getX(k) * 0.96) / 4, 1 - (Math.floor(i / 4) + 1 - (0.02 + uv.getY(k) * 0.96)) / 2);
    }
  }
  const pieces: Record<PieceKind, THREE.InstancedMesh> = {
    coins: new THREE.InstancedMesh(coinRough, pieceMat, COUNT),
    dice: new THREE.InstancedMesh(dieGeo, pieceMat, COUNT),
  };
  const white = new THREE.Color(1, 1, 1);
  const red = new THREE.Color(1, 0.22, 0.2);
  for (const m of Object.values(pieces)) {
    m.frustumCulled = false;
    m.receiveShadow = true;
    for (let i = 0; i < COUNT; i++) m.setColorAt(i, white);
    object.add(m);
  }
  let shown: PieceKind = 'coins';
  pieces.dice.visible = false;

  /* ---- the boxes that move: tray, bar and pointer ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 });
  const N = { floor: 0, front: 1, back: 2, left: 3, right: 4, grip: 5, bar: 6, barGrip: 7, foot: 8, knob: 9 };
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, 10);
  boxes.frustumCulled = false;
  boxes.receiveShadow = true;
  const colour = new THREE.Color();
  const COLOURS = [0x2f6a55, 0x8a5a34, 0x8a5a34, 0x8a5a34, 0x8a5a34, 0xe2a51f, 0xc0392b, 0xe2a51f, 0xd8a24a, 0xc0201f];
  COLOURS.forEach((hex, i) => boxes.setColorAt(i, colour.setHex(hex)));
  object.add(boxes);
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const NOQ = new THREE.Quaternion();
  const ONE = new THREE.Vector3(1, 1, 1);
  const box = (i: number, w: number, h: number, d: number, x: number, y: number, z: number) => boxes.setMatrixAt(i, M.compose(P.set(x, y, z), NOQ, S.set(w, h, d)));
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    object.add(m);
    return m;
  };
  const trayGrip = proxy(TRAY.w * 0.7, 0.1, 0.1);
  const floor = proxy(TRAY.w, 0.01, TRAY.d);
  floor.position.set(TRAY.x, TRAY.y, TRAY.z);
  const barGrip = proxy(0.12, 0.14, 0.7);
  const pointer = proxy(0.09, 0.14, 0.08);
  const cups = { coins: proxy(0.2, 0.2, 0.2), dice: proxy(0.2, 0.2, 0.2) };
  for (const kind of ['coins', 'dice'] as const) cups[kind].position.set(CUPS[kind][0], CUPS[kind][1] + 0.09, CUPS[kind][2]);

  const setTray = (dx: number) => {
    const { y, z, w, d } = TRAY;
    const x = TRAY.x + dx;
    box(N.floor, w + 0.03, 0.024, d + 0.03, x, y - 0.012, z);
    box(N.front, w + 0.05, 0.065, 0.02, x, y + 0.008, z + d / 2 + 0.015);
    box(N.back, w + 0.05, 0.065, 0.02, x, y + 0.008, z - d / 2 - 0.015);
    box(N.left, 0.02, 0.065, d + 0.05, x - w / 2 - 0.015, y + 0.008, z);
    box(N.right, 0.02, 0.05, d + 0.05, x + w / 2 + 0.015, y, z);
    box(N.grip, 0.34, 0.035, 0.05, x, y + 0.02, z + d / 2 + 0.05);
    trayGrip.position.set(x, y + 0.01, z + d / 2 + 0.05);
    boxes.instanceMatrix.needsUpdate = true;
  };
  const setBar = (x: number) => {
    box(N.bar, 0.05, 0.03, 0.8, x, BAR_Y + 0.03, TRAY.z);
    box(N.barGrip, 0.09, 0.045, 0.16, x, BAR_Y + 0.066, TRAY.z);
    barGrip.position.set(x, BAR_Y + 0.05, TRAY.z);
    boxes.instanceMatrix.needsUpdate = true;
  };
  const LEFT = BOARD.x - BOARD.w / 2;
  const xOfShakes = (n: number) => LEFT + (X(n) / SHEET.w) * BOARD.w;
  const shakesAt = (x: number) => ((((x - LEFT) / BOARD.w) * SHEET.w - AXES.x0) / (AXES.x1 - AXES.x0)) * AXES.shakes;
  const pointerY = BOARD.y - BOARD.h / 2 - 0.05;
  const pointerZ = BOARD.z + 0.07;
  const setPointer = (n: number) => {
    const x = xOfShakes(n);
    box(N.foot, 0.06, 0.075, 0.03, x, pointerY - 0.01, pointerZ);
    box(N.knob, 0.012, 0.05, 0.02, x, pointerY + 0.05, pointerZ);
    pointer.position.set(x, pointerY, pointerZ);
    boxes.instanceMatrix.needsUpdate = true;
  };
  setTray(0);
  setBar(BAR_FROM);
  setPointer(0);

  const E = new THREE.Euler();
  const DIE_TURN: [number, number, number][] = [
    [0, 0, 0],
    [Math.PI, 0, 0],
    [-Math.PI / 2, 0, 0],
    [0, 0, Math.PI / 2],
    [0, 0, -Math.PI / 2],
    [Math.PI / 2, 0, 0],
  ];
  const YAW = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  const face = (kind: PieceKind, side: number, yaw: number, out: THREE.Quaternion) => {
    if (kind === 'coins') out.setFromEuler(E.set(side === 0 ? 0 : Math.PI, 0, 0));
    else out.setFromEuler(E.set(...DIE_TURN[side]));
    return out.premultiply(YAW.setFromAxisAngle(UP, yaw));
  };

  // the coins as they lie while nobody plays: rows across the tray, tails up
  {
    const q = new THREE.Quaternion();
    for (let i = 0; i < COUNT; i++) {
      const col = i % 20;
      const row = Math.floor(i / 20);
      const j = (n: number) => Math.sin(i * 12.9898 + n * 78.233) * 0.008;
      P.set(TRAY.x + ((col + 0.5) / 20 - 0.5) * TRAY.w + j(1), TRAY.y + COIN_H / 2, TRAY.z + ((row + 0.5) / 10 - 0.5) * TRAY.d + j(2));
      pieces.coins.setMatrixAt(i, M.compose(P, face('coins', 1, i * 2.4, q), ONE));
    }
  }
  paint({ coins: [COUNT], dice: [COUNT], curveCoins: null, curveDice: null, cursor: null, cursorAt: null });

  const rig: HalfLifeRig = {
    root: object,
    trayGrip,
    floor,
    barGrip,
    pointer,
    cups,
    spots: { tray: TRAY, box: BOX, cup: CUPS, barFrom: BAR_FROM, barTo: BAR_TO },
    show(kind, fine) {
      shown = kind;
      pieces.coins.visible = kind === 'coins';
      pieces.dice.visible = kind === 'dice';
      pieces.coins.geometry = fine ? coinFine : coinRough;
    },
    setPiece(i, position, turn) {
      // positions are those of the underside: half the thickness goes on here
      P.copy(position);
      P.y += shown === 'coins' ? COIN_H / 2 : DIE / 2;
      pieces[shown].setMatrixAt(i, M.compose(P, turn, ONE));
    },
    setMarked(i, on) {
      for (const m of Object.values(pieces)) {
        m.setColorAt(i, on ? red : white);
        m.instanceColor!.needsUpdate = true;
      }
    },
    piecesMoved() {
      pieces[shown].instanceMatrix.needsUpdate = true;
    },
    setTray,
    setBar,
    setPointer,
    shakesAt,
    xOfShakes,
    pointerY,
    pointerZ,
    paint,
    face,
  };
  return {
    object,
    rig,
    shot: { position: [0, 2.95, 3.0], target: [0, 1.36, 0], fov: 46 },
    dispose() {
      coinRough.dispose();
      coinFine.dispose();
      dieGeo.dispose();
      pieceMat.dispose();
      artMap.dispose();
      map.dispose();
      sheetMat.dispose();
      boxMat.dispose();
      boxes.dispose();
      for (const m of Object.values(pieces)) m.dispose();
    },
  };
}
