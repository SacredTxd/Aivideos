// The alkali metals bench, beside Group 1 of the floor's Periodic Table: three jars of oil holding lithium,
// sodium and potassium, each on a step behind its own glass trough of water with Universal Indicator, a clear
// safety screen along the front and a pair of long tongs. Above the bench a board shows a shell diagram for
// each metal, with electrons to take from the ledge below it and three cards for predicting rubidium.
// Built around its own origin: the visitor stands on the +z side, with the floor table behind them.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { INDICATOR, METALS, PREDICTIONS, RUBIDIUM, WORD_EQUATION } from '../../../stations/data/chem/chem-periodic-floor';
import { type Phase, written } from '../../../stations/sims/chem/chem-periodic-floor.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText, paintStack } from '../../../core/lettering';

/** What the board shows. */
export interface GroupView {
  tested: boolean[];
  /** electrons placed so far on each atom's shells */
  built: number[][];
  /** the atom being built, or -1 */
  atom: number;
  phase: Phase;
  message: string;
}

export interface GroupRig {
  /** things to take hold of: the three jars, the three piles of electrons (1, 2 and 8) and the cards A, B and C */
  jars: THREE.Object3D[];
  trays: THREE.Object3D[];
  cards: THREE.Object3D[];
  /** the mouth of jar `i`, in world space */
  jarMouth(i: number, out: THREE.Vector3): THREE.Vector3;
  /** the middle of the water in trough `i`, in world space */
  troughAt(i: number, out: THREE.Vector3): THREE.Vector3;
  /** the trough a world point is over, or -1 */
  troughUnder(at: THREE.Vector3): number;
  /** the sloping plane a piece is carried in, from jar `i` to its trough, in world space */
  carryPlane(i: number, point: THREE.Vector3, normal: THREE.Vector3): void;
  /** the plane just in front of the board, in world space */
  boardPlane(point: THREE.Vector3, normal: THREE.Vector3): void;
  onBoard(at: THREE.Vector3): boolean;
  trayAt(k: number, out: THREE.Vector3): THREE.Vector3;
  cardAt(k: number, out: THREE.Vector3): THREE.Vector3;
  /** the second camera view, of the board, in world space; returns its field of view */
  boardShot(position: THREE.Vector3, target: THREE.Vector3): number;
  /** how far the indicator in trough `i` has turned: 0 green (neutral) to 1 violet (alkaline) */
  setWater(i: number, turned: number): void;
  /** make the piece of metal, its bubbles and flame, the electrons in hand and the card in hand, or free them */
  effects(on: boolean): void;
  /** hold a piece of metal `i` in the tongs at a world point; -1 puts the tongs down */
  carry(i: number, at: THREE.Vector3 | null): void;
  /** the piece of metal `i` in its trough, `progress` (0 to 1) of the way through its reaction */
  react(i: number, progress: number, dt: number, calm: boolean): void;
  clearPiece(): void;
  /** `count` electrons in the hand at a world point (0 for none) */
  setElectrons(count: number, at: THREE.Vector3 | null): void;
  /** a prediction card in the hand */
  setCard(at: THREE.Vector3 | null): void;
  draw(view: GroupView): void;
}

const TOP = 1.0;
const X = [-1.1, 0, 1.1];
const POOL = { z: -0.68, halfX: 0.4, halfZ: 0.18, surface: TOP + 0.2 };
const JAR = { z: -1.12, base: TOP + 0.3, height: 0.3, radius: 0.1 };
const BOARD = { w: 3.2, h: 1.0, y: 2.56, z: -1.27 };
const LEDGE = 1.9;
const TRAY_X = [-1.25, -0.8, -0.35];
const CARD_X = [0.9, 1.2, 1.5];
const DARK = 0x2b3037;
const STEEL = 0x8b929b;
const PURPLE = 0x5b49b5;
/** the colour of Group 1 on the floor table */
const GROUP1 = '#f08a5d';
const GREEN = new THREE.Color(0x1f8a3a);
const BLUE = new THREE.Color(0x2450c8);
const VIOLET = new THREE.Color(0x5a22b0);
/** radius of a piece of metal as it leaves the jar */
const PIECE = 0.05;
const BUBBLES = 14;

export function build(kit: ExhibitKit): Exhibit<GroupRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.5, TOP - 0.05, 0.95, 0, (TOP - 0.05) / 2, -0.8, 0xe6e9ec);
  kit.stone.box(3.6, 0.05, 1.03, 0, TOP - 0.025, -0.8, DARK);
  kit.paint.box(3.5, 0.3, 0.3, 0, TOP + 0.15, JAR.z, 0xd7dbe0);
  kit.colliders.push(boxCollider(0, 1.6, -0.85, 3.7, 3.2, 1.15));
  // the board's frame, its ledge and its header
  for (const x of [-1.69, 1.69]) kit.steel.box(0.08, 3.42, 0.08, x, 1.71, BOARD.z - 0.06, 0x3a3f47);
  kit.paint.box(3.3, BOARD.h + 0.1, 0.05, 0, BOARD.y, BOARD.z - 0.035, DARK);
  kit.timber.box(3.3, 0.04, 0.2, 0, LEDGE - 0.02, BOARD.z + 0.08, 0xb98a54);
  kit.paint.box(3.3, 0.28, 0.06, 0, BOARD.y + BOARD.h / 2 + 0.2, BOARD.z - 0.04, PURPLE);
  const words = (lines: string[], colour = '#1c2233', back: string | null = '#ffffff') => (c: CanvasRenderingContext2D, w: number, h: number) => {
    if (back) {
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    paintStack(c, lines, { w, h, max: 0.94, size: 0.62, at: 0.55, font: (i, size) => `${i === 0 ? 800 : 700} ${size}px ${i === 0 ? FONT : BODY}` });
  };
  kit.plates.add(3.1, 0.22, [0, BOARD.y + BOARD.h / 2 + 0.2, BOARD.z - 0.008], words(['GROUP 1  ·  THE ALKALI METALS'], '#ffffff', null), { px: 200 });
  kit.plates.add(
    3.1,
    0.36,
    [0, 0.62, -0.322],
    words(['Group 1: the alkali metals', WORD_EQUATION, `${INDICATOR.name} is ${INDICATOR.neutral} in water and ${INDICATOR.alkaline} in a strongly alkaline solution`], '#1c2233', null),
    { px: 210 },
  );
  // three glass troughs, and behind each its jar of oil with the metal's name. The glass is one clear mesh of
  // its own (the hall's window glass is too mirror-like to see the water through).
  const wall = 0.012;
  const clear: THREE.BufferGeometry[] = [];
  const pane = (w: number, h: number, d: number, x: number, y: number, z: number) => clear.push(place(new THREE.BoxGeometry(w, h, d), x, y, z));
  METALS.forEach((metal, i) => {
    const x = X[i];
    pane(0.84, 0.3, wall, x, TOP + 0.15, POOL.z + 0.2);
    pane(0.84, 0.3, wall, x, TOP + 0.15, POOL.z - 0.2);
    pane(wall, 0.3, 0.4, x - 0.42, TOP + 0.15, POOL.z);
    pane(wall, 0.3, 0.4, x + 0.42, TOP + 0.15, POOL.z);
    clear.push(place(new THREE.CylinderGeometry(JAR.radius, JAR.radius, JAR.height, 14, 1, true), x, JAR.base + JAR.height / 2, JAR.z));
    kit.paint.cyl(JAR.radius - 0.012, JAR.radius - 0.012, 0.2, x, JAR.base + 0.008, JAR.z, 0xd6b24c, 12);
    // lumps of the metal, kept under oil
    kit.steel.box(0.06, 0.035, 0.05, x - 0.02, JAR.base + 0.215, JAR.z + 0.01, 0xb9bcc0, 0.5);
    kit.steel.box(0.045, 0.03, 0.05, x + 0.035, JAR.base + 0.212, JAR.z - 0.03, 0xa9adb2, 1.1);
    kit.paint.cyl(JAR.radius + 0.006, JAR.radius + 0.006, 0.02, x + 0.27, JAR.base, JAR.z, 0x3a3f47, 12);
    kit.plates.add(
      0.2,
      0.15,
      [x, JAR.base + 0.1, JAR.z + JAR.radius + 0.004],
      (c, w, h) => {
        c.fillStyle = GROUP1;
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1c2233';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${h * 0.5}px ${FONT}`;
        c.fillText(metal.symbol, w / 2, h * 0.38);
        c.font = `700 ${h * 0.22}px ${BODY}`;
        fitText(c, `${metal.name} in oil`, w / 2, h * 0.8, w * 0.94);
      },
      { px: 420 },
    );
  });
  // the safety screen along the front
  pane(3.4, 0.5, 0.012, 0, TOP + 0.27, -0.4);
  const clearGeo = merge(clear);
  for (const part of clear) part.dispose();
  const clearMat = new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(clearGeo, clearMat);
  glass.renderOrder = 4;
  object.add(glass);
  kit.steel.box(3.46, 0.025, 0.03, 0, TOP + 0.53, -0.4, STEEL);
  for (const x of [-1.72, 1.72]) kit.steel.box(0.03, 0.55, 0.03, x, TOP + 0.275, -0.4, STEEL);
  kit.plates.add(0.5, 0.06, [-1.15, TOP + 0.06, -0.392], words(['SAFETY SCREEN'], '#b5451b', '#ffffff'), { px: 300 });
  // on the ledge: piles of electrons to take, and the three cards
  [1, 2, 8].forEach((n, k) => {
    kit.paint.box(0.36, 0.14, 0.1, TRAY_X[k], LEDGE + 0.07, BOARD.z + 0.08, 0xf2c94c);
    kit.plates.add(0.34, 0.12, [TRAY_X[k], LEDGE + 0.07, BOARD.z + 0.132], words([`${n} electron${n > 1 ? 's' : ''}`], '#1c2233', null), { px: 300 });
  });
  ['A', 'B', 'C'].forEach((letter, k) => {
    kit.paint.box(0.2, 0.14, 0.06, CARD_X[k], LEDGE + 0.07, BOARD.z + 0.08, PURPLE);
    kit.plates.add(0.18, 0.12, [CARD_X[k], LEDGE + 0.07, BOARD.z + 0.112], words([letter], '#ffffff', null), { px: 300 });
  });

  /* ---- the water in the three troughs: one mesh, each trough with its own colour ---- */
  const waterMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 });
  const water = new THREE.InstancedMesh(new THREE.BoxGeometry(0.82, 0.2, 0.38), waterMat, 3);
  const m4 = new THREE.Matrix4();
  const tone = new THREE.Color();
  X.forEach((x, i) => {
    water.setMatrixAt(i, m4.makeTranslation(x, TOP + 0.1, POOL.z));
    water.setColorAt(i, GREEN);
  });
  water.frustumCulled = false;
  object.add(water);
  const setWater = (i: number, turned: number) => {
    const t = Math.min(Math.max(turned, 0), 1);
    if (t < 0.5) tone.copy(GREEN).lerp(BLUE, t * 2);
    else tone.copy(BLUE).lerp(VIOLET, t * 2 - 1);
    water.setColorAt(i, tone);
    if (water.instanceColor) water.instanceColor.needsUpdate = true;
  };

  /* ---- the tongs: two blades that meet at the tips, which are at the mesh's own origin ---- */
  const tongsGeo = merge([
    place(new THREE.BoxGeometry(0.012, 0.52, 0.02), -0.017, 0.26, 0, 0, 0, 0.05),
    place(new THREE.BoxGeometry(0.012, 0.52, 0.02), 0.017, 0.26, 0, 0, 0, -0.05),
    place(new THREE.BoxGeometry(0.07, 0.03, 0.024), 0, 0.52, 0),
  ]);
  const tongsMat = new THREE.MeshStandardMaterial({ color: 0xb4bac2, metalness: 0.8, roughness: 0.3 });
  const tongs = new THREE.Mesh(tongsGeo, tongsMat);
  const restTongs = () => {
    tongs.position.set(1.62, TOP + 0.012, -0.5);
    tongs.rotation.set(-Math.PI / 2, 0, 0);
  };
  restTongs();
  object.add(tongs);

  /* ---- unseen boxes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grips: THREE.Mesh[] = [];
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    o.position.set(x, y, z);
    object.add(o);
    grips.push(o);
    return o;
  };
  const jars = X.map((x) => grip(0.3, 0.46, 0.3, x, JAR.base + 0.2, JAR.z));
  const trays = TRAY_X.map((x) => grip(0.38, 0.2, 0.2, x, LEDGE + 0.08, BOARD.z + 0.08));
  const cards = CARD_X.map((x) => grip(0.25, 0.2, 0.2, x, LEDGE + 0.08, BOARD.z + 0.08));

  /* ---- made for an experiment: the piece of metal, its bubbles and flame, electrons and a card in the hand ---- */
  interface Fx {
    group: THREE.Group;
    piece: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
    bubbles: THREE.InstancedMesh;
    flame: THREE.Mesh;
    electrons: THREE.InstancedMesh;
    card: THREE.Mesh;
    mats: THREE.Material[];
  }
  let fx: Fx | null = null;
  const freeFx = () => {
    if (!fx) return;
    object.remove(fx.group);
    for (const o of [fx.piece, fx.bubbles, fx.flame, fx.electrons, fx.card]) o.geometry.dispose();
    fx.bubbles.dispose();
    fx.electrons.dispose();
    for (const mat of fx.mats) mat.dispose();
    fx = null;
  };
  /** the piece in its trough: where it is on the water, and where it is heading */
  const swim = { i: -1, x: 0, z: 0, vx: 0, vz: 0, turn: 0, time: 0 };
  const local = new THREE.Vector3();

  /* ---- the board ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 500;
  const g = canvas.getContext('2d')!;
  const boardMap = new THREE.CanvasTexture(canvas);
  boardMap.colorSpace = THREE.SRGBColorSpace;
  boardMap.anisotropy = 8;
  const boardMat = new THREE.MeshBasicMaterial({ map: boardMap, toneMapped: false });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), boardMat);
  board.position.set(0, BOARD.y, BOARD.z);
  object.add(board);
  const wrap = (text: string, x: number, y: number, width: number, line: number): number => {
    let row = '';
    for (const word of text.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && g.measureText(next).width > width) {
        g.fillText(row, x, y);
        y += line;
        row = word;
      } else row = next;
    }
    if (row) g.fillText(row, x, y);
    return y + line;
  };
  const tile = (x: number, y: number, symbol: string, protons: number, name: string) => {
    g.fillStyle = GROUP1;
    g.fillRect(x, y, 104, 104);
    g.fillStyle = '#1c2233';
    g.textAlign = 'left';
    g.font = `700 22px ${BODY}`;
    g.fillText(String(protons), x + 8, y + 18);
    g.textAlign = 'center';
    g.font = `800 46px ${FONT}`;
    g.fillText(symbol, x + 52, y + 54);
    g.font = `700 17px ${BODY}`;
    g.fillText(name, x + 52, y + 90);
  };
  const SEEN = ['fizzes steadily', 'silvery ball, darts about', 'lilac flame, fastest'];
  const draw = (v: GroupView) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#10192b';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    METALS.forEach((metal, i) => {
      const col = i * 400;
      const live = v.phase === 'shells' && v.atom === i;
      if (live) {
        g.fillStyle = '#1b2944';
        g.fillRect(col + 4, 4, 392, 396);
      }
      tile(col + 14, 14, metal.symbol, metal.protons, metal.name);
      g.fillStyle = '#8fa3b8';
      g.textAlign = 'left';
      g.font = `700 20px ${BODY}`;
      g.fillText(`${metal.protons} protons,`, col + 14, 146);
      g.fillText(`${metal.protons} electrons`, col + 14, 172);
      // the shell diagram: the nucleus, a ring for each shell and the electrons placed so far
      const cx = col + 262;
      const cy = 162;
      const shells = v.built[i];
      const next = live ? Math.max(0, shells.findIndex((count, k) => count < [2, 8, 8, 2][k])) : -1;
      const open = live && shells.every((count, k) => count >= [2, 8, 8, 2][k]) ? shells.length : next;
      metal.structure.forEach((_, k) => {
        const r = 34 + k * 30;
        g.strokeStyle = k === open ? '#ffd66b' : '#5f7590';
        g.lineWidth = k === open ? 4 : 2.5;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.stroke();
        const count = shells[k] ?? 0;
        g.fillStyle = '#ffd23a';
        for (let e = 0; e < count; e++) {
          const a = -Math.PI / 2 + (e / Math.max(count, 1)) * Math.PI * 2;
          g.beginPath();
          g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 8, 0, Math.PI * 2);
          g.fill();
        }
      });
      g.fillStyle = '#c9553d';
      g.beginPath();
      g.arc(cx, cy, 19, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = `800 17px ${BODY}`;
      g.fillText(`${metal.protons}+`, cx, cy + 1);
      // the structure as written, and what was seen in the water
      const done = shells.reduce((a, b) => a + b, 0) === metal.protons;
      g.font = `800 38px ${FONT}`;
      g.fillStyle = done ? '#8fe0a0' : '#ffffff';
      g.fillText(shells.length ? written(shells) : '?', cx, 318);
      g.font = `700 21px ${BODY}`;
      g.fillStyle = done ? '#8fe0a0' : '#8fa3b8';
      g.fillText(done ? '1 valence electron' : 'electronic structure', cx, 354);
      g.fillStyle = '#c7d3df';
      fitText(g, v.tested[i] ? `In water: ${SEEN[i]}` : 'In water: not tested yet', col + 200, 384, 380);
    });
    // rubidium: the prediction
    const R = 1200;
    g.fillStyle = '#17213a';
    g.fillRect(R, 0, w - R, h);
    tile(R + 14, 14, RUBIDIUM.symbol, RUBIDIUM.protons, RUBIDIUM.name);
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.font = `800 26px ${FONT}`;
    g.fillText('Next down', R + 132, 44);
    g.fillText('Group 1', R + 132, 78);
    if (v.phase === 'predict' || v.phase === 'done') {
      let y = 150;
      PREDICTIONS.options.forEach((text, k) => {
        const right = v.phase === 'done' && k === PREDICTIONS.answer;
        g.fillStyle = right ? '#8fe0a0' : '#8b7be0';
        g.fillRect(R + 14, y - 18, 36, 36);
        g.fillStyle = '#10192b';
        g.textAlign = 'center';
        g.font = `800 24px ${FONT}`;
        g.fillText('ABC'[k], R + 32, y + 1);
        g.textAlign = 'left';
        g.fillStyle = right ? '#8fe0a0' : v.phase === 'done' ? '#6f8198' : '#ffffff';
        g.font = `700 22px ${BODY}`;
        y = wrap(text, R + 62, y, w - R - 76, 27) + 22;
      });
    } else {
      g.fillStyle = '#8fa3b8';
      g.font = `700 22px ${BODY}`;
      wrap('Rubidium is not tested here. You will predict it from the other three.', R + 14, 160, w - R - 28, 28);
    }
    // what the board says about the last thing done
    g.fillStyle = '#0b1220';
    g.fillRect(0, 404, R, h - 404);
    g.fillStyle = '#ffd66b';
    g.textAlign = 'left';
    g.font = `700 25px ${BODY}`;
    const say =
      v.message ||
      (v.phase === 'test' ? 'Test lithium, sodium and potassium in water first.' : 'Take electrons from the ledge and place them on the atom that is lit. The innermost shell fills first.');
    wrap(say, 20, 432, R - 40, 31);
    boardMap.needsUpdate = true;
  };
  draw({ tested: [false, false, false], built: [[], [], []], atom: 0, phase: 'test', message: '' });

  const world = (out: THREE.Vector3, x: number, y: number, z: number) => {
    object.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(object.matrixWorld);
  };
  const toLocal = (at: THREE.Vector3) => {
    object.updateWorldMatrix(true, false);
    return object.worldToLocal(local.copy(at));
  };
  const lump = (mesh: Fx['piece'], size: number, molten: boolean, shiny: boolean) => {
    mesh.scale.set(size, size * (molten ? 1 : 0.65), size * (molten ? 1 : 0.8));
    mesh.material.color.setHex(shiny ? 0xe3e7ec : 0xb9bcc0);
    mesh.material.metalness = shiny ? 0.9 : 0.4;
    mesh.material.roughness = shiny ? 0.15 : 0.6;
  };

  const rig: GroupRig = {
    jars,
    trays,
    cards,
    jarMouth: (i, out) => world(out, X[i], JAR.base + JAR.height + 0.06, JAR.z),
    troughAt: (i, out) => world(out, X[i], POOL.surface + 0.03, POOL.z),
    troughUnder(at) {
      const p = toLocal(at);
      if (p.y > TOP + 0.5 || p.z < POOL.z - 0.26 || p.z > POOL.z + 0.3) return -1;
      return X.findIndex((x) => Math.abs(p.x - x) < 0.44);
    },
    carryPlane(i, point, normal) {
      world(point, X[i], JAR.base + JAR.height + 0.06, JAR.z);
      // the plane holds the jar's mouth and the water, and runs along the bench
      normal.set(0, JAR.z - POOL.z, POOL.surface - (JAR.base + JAR.height + 0.06)).normalize().multiplyScalar(-1).transformDirection(object.matrixWorld);
    },
    boardPlane(point, normal) {
      world(point, 0, BOARD.y, BOARD.z + 0.12);
      normal.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    onBoard(at) {
      const p = toLocal(at);
      return Math.abs(p.x) <= BOARD.w / 2 + 0.05 && p.y >= BOARD.y - BOARD.h / 2 - 0.02 && p.y <= BOARD.y + BOARD.h / 2 + 0.05;
    },
    trayAt: (k, out) => world(out, TRAY_X[k], LEDGE + 0.22, BOARD.z + 0.12),
    cardAt: (k, out) => world(out, CARD_X[k], LEDGE + 0.22, BOARD.z + 0.12),
    boardShot(position, target) {
      world(position, 0, 2.3, 2.38);
      world(target, 0, 2.47, BOARD.z);
      return 40;
    },
    setWater,
    effects(on) {
      freeFx();
      if (!on) {
        swim.i = -1;
        restTongs();
        return;
      }
      const metal = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.4, roughness: 0.6 });
      const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const lilac = new THREE.MeshBasicMaterial({ color: 0xb565f5, transparent: true, opacity: 0.92, depthWrite: false });
      const yellow = new THREE.MeshBasicMaterial({ color: 0xffd23a });
      const purple = new THREE.MeshBasicMaterial({ color: 0x8b7be0 });
      const group = new THREE.Group();
      const piece = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), metal);
      const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 4), white, BUBBLES);
      const flame = new THREE.Mesh(place(new THREE.ConeGeometry(0.06, 0.22, 8), 0, 0.11, 0), lilac);
      const electrons = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 10, 8), yellow, 8);
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.02), purple);
      bubbles.frustumCulled = electrons.frustumCulled = false;
      flame.renderOrder = 3;
      piece.visible = bubbles.visible = flame.visible = electrons.visible = card.visible = false;
      group.add(piece, bubbles, flame, electrons, card);
      object.add(group);
      fx = { group, piece, bubbles, flame, electrons, card, mats: [metal, white, lilac, yellow, purple] };
    },
    carry(i, at) {
      if (!fx) return;
      if (i < 0 || !at) {
        if (swim.i < 0) fx.piece.visible = false;
        restTongs();
        return;
      }
      const p = toLocal(at);
      fx.piece.visible = true;
      fx.piece.position.copy(p);
      lump(fx.piece, PIECE, false, false);
      // the tongs hold the piece from above, their handles towards the visitor
      tongs.position.copy(p);
      tongs.rotation.set(0.65, 0, 0);
    },
    react(i, progress, dt, calm) {
      if (!fx) return;
      if (swim.i !== i) Object.assign(swim, { i, x: 0, z: 0, vx: 0, vz: 0, turn: 0, time: 0 });
      swim.time += dt;
      // lithium drifts; sodium and potassium melt into a ball and dart about, potassium fastest
      const speed = [0.05, 0.55, 0.85][i] * (calm ? 0.5 : 1);
      swim.turn -= dt;
      if (swim.turn <= 0) {
        const a = Math.random() * Math.PI * 2;
        swim.vx = Math.cos(a) * speed;
        swim.vz = Math.sin(a) * speed;
        swim.turn = i === 0 ? 1.6 : 0.25 + Math.random() * 0.35;
      }
      const size = PIECE * (1 - 0.72 * progress);
      const rx = POOL.halfX - size - 0.02;
      const rz = POOL.halfZ - size - 0.02;
      swim.x += swim.vx * dt;
      swim.z += swim.vz * dt;
      if (Math.abs(swim.x) > rx) {
        swim.x = Math.sign(swim.x) * rx;
        swim.vx *= -1;
      }
      if (Math.abs(swim.z) > rz) {
        swim.z = Math.sign(swim.z) * rz;
        swim.vz *= -1;
      }
      const molten = i > 0 && swim.time > 0.4;
      lump(fx.piece, size, molten, molten);
      fx.piece.visible = true;
      fx.piece.position.set(X[i] + swim.x, POOL.surface + size * 0.35, POOL.z + swim.z);
      // bubbles of hydrogen round the piece
      const rate = [0.9, 1.8, 2.4][i];
      fx.bubbles.visible = true;
      fx.bubbles.count = i === 0 ? 9 : BUBBLES;
      for (let b = 0; b < fx.bubbles.count; b++) {
        const rise = (swim.time * rate + b / BUBBLES) % 1;
        const a = b * 2.4;
        const r = size + 0.008 + rise * 0.03;
        const s = 1.2 - rise;
        m4.makeScale(s, s, s).setPosition(fx.piece.position.x + Math.cos(a) * r, POOL.surface + 0.004 + rise * 0.05, fx.piece.position.z + Math.sin(a) * r * 0.8);
        fx.bubbles.setMatrixAt(b, m4);
      }
      fx.bubbles.instanceMatrix.needsUpdate = true;
      // potassium: the hydrogen burns with a lilac flame
      fx.flame.visible = i === 2;
      if (i === 2) {
        fx.flame.position.set(fx.piece.position.x, fx.piece.position.y + size * 0.6, fx.piece.position.z);
        const flick = 0.75 + 0.25 * Math.sin(swim.time * 31) + 0.15 * Math.sin(swim.time * 53);
        fx.flame.scale.set(0.8 + 0.3 * flick, (0.6 + 0.6 * flick) * (1 - 0.4 * progress), 0.8 + 0.3 * flick);
      }
    },
    clearPiece() {
      swim.i = -1;
      if (!fx) return;
      fx.piece.visible = fx.bubbles.visible = fx.flame.visible = false;
    },
    setElectrons(count, at) {
      if (!fx) return;
      fx.electrons.visible = count > 0 && !!at;
      if (!fx.electrons.visible || !at) return;
      const p = toLocal(at);
      fx.electrons.count = count;
      for (let e = 0; e < count; e++) {
        const a = (e / count) * Math.PI * 2;
        const r = count === 1 ? 0 : count === 2 ? 0.045 : 0.1;
        fx.electrons.setMatrixAt(e, m4.makeTranslation(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z));
      }
      fx.electrons.instanceMatrix.needsUpdate = true;
    },
    setCard(at) {
      if (!fx) return;
      fx.card.visible = !!at;
      if (at) fx.card.position.copy(toLocal(at));
    },
    draw,
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the screen the panel leaves free
    shot: { position: [0, 2.2, 1.75], target: [0, 1.33, -0.75], fov: 40 },
    dispose() {
      freeFx();
      clearGeo.dispose();
      clearMat.dispose();
      water.geometry.dispose();
      water.dispose();
      waterMat.dispose();
      tongsGeo.dispose();
      tongsMat.dispose();
      for (const o of grips) o.geometry.dispose();
      unseen.dispose();
      board.geometry.dispose();
      boardMat.dispose();
      boardMap.dispose();
    },
  };
}
