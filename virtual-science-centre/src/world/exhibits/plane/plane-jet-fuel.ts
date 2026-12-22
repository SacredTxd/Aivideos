// Burning jet fuel, on the hangar floor: a test burner with an air collar that turns by a lever, a cold glass
// plate held over its flame, a carbon monoxide detector, and a board where the combustion equation is
// balanced with number tiles lifted off a rack. Tags are drawn by the station while it runs.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { FUEL as F } from '../../../stations/data/plane/plane-jet-fuel';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { grip, Parts } from './plane-wing-fuel';

/** One row of the board's count of atoms. */
export interface AtomRow {
  name: string;
  left: number;
  right: number;
}

export interface JetFuelRig {
  /** the exhibit itself: tags, smoke and tiles are placed in its space */
  root: THREE.Object3D;
  /** what the hand takes hold of: the knob of the collar's lever, and each number tile in the order of FUEL.tiles */
  lever: THREE.Object3D;
  tiles: THREE.Object3D[];
  /** the line the lever's knob is slid along, in world space, and how far it goes either side of the middle, in metres */
  leverLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  leverReach: number;
  /** the plane the tiles are moved in, in world space */
  boardPlane(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** where each tile rests on the rack and where each box of the equation is, in the exhibit's space */
  homes: THREE.Vector3[];
  slots: THREE.Vector3[];
  /** how far a tile can be carried: the corners of the board's working area */
  reach: { x0: number; x1: number; y0: number; y1: number };
  /** Turn the collar: 0 is the air hole closed, 1 open. */
  setAir(air: number): void;
  /** The flame: lit or not, how open the air hole is, and the time in seconds for its flicker. */
  setFlame(lit: boolean, air: number, time: number): void;
  /** What has gathered on the cold plate, each 0 to 1. */
  setPlate(mist: number, soot: number): void;
  /** The detector's lamp: 'off', 'ok' (green) or 'alarm' (red). */
  setLamp(state: 'off' | 'ok' | 'alarm'): void;
  /** Put a tile somewhere: x and y in the exhibit's space, `lift` metres out from the board. */
  setTile(index: number, x: number, y: number, lift: number): void;
  /** Redraw the board: the atoms on each side and whether they balance. */
  drawBoard(rows: AtomRow[], balanced: boolean): void;
  /** places for tags and smoke, in the exhibit's space */
  flameTag: THREE.Vector3;
  plateTag: THREE.Vector3;
  detectorTag: THREE.Vector3;
  flameTop(air: number, out: THREE.Vector3): THREE.Vector3;
  setHighlight(on: boolean): void;
}

const TOP = 0.87; // bench top
const BOARD_Z = -0.105; // front face of the back board
const BX = -1.55; // the burner's axis
const BZ = 0.3;
const COLLAR_Y = 1.03;
const BARREL_TOP = 1.42;
const LEVER = 0.3; // from the axis to the lever's knob
const SWING = THREE.MathUtils.degToRad(35); // the lever swings this far either side of straight ahead
const PLATE_Y = 2.32;
const DETECTOR = { x: BX - 0.68, y: 1.98 };
const BOARD = { x0: -0.45, x1: 2.3, y0: 1.45, y1: 2.75 };
const PX = 480; // dots of the board's drawing to a metre
const BOARD_W = Math.round((BOARD.x1 - BOARD.x0) * PX);
const BOARD_H = Math.round((BOARD.y1 - BOARD.y0) * PX);
const EQUATION_Y = 190; // the equation's line on the drawing
const BOX = 112; // a box of the equation on the drawing
const TILE = 0.2;
const TILE_Z = BOARD_Z + 0.022;
const RACK_Y = 1.215; // top of the rack's shelf
const FLAME = { blue: 0.36, yellow: 0.64 }; // heights of the two flames

type Piece = [text: string, sub?: boolean];
/** The equation as it is laid out: a box, then a formula, then a sign, and so on. */
const EQUATION: (Piece[] | string | null)[] = [
  null,
  [['C'], ['12', true], ['H'], ['26', true]],
  '+',
  null,
  [['O'], ['2', true]],
  '→',
  null,
  [['CO'], ['2', true]],
  '+',
  null,
  [['H'], ['2', true], ['O']],
];

/** Draw a formula with its small numbers set low, from x; returns its width. With `dry`, only measure. */
function formula(c: CanvasRenderingContext2D, pieces: Piece[], x: number, y: number, size: number, dry = false): number {
  let at = x;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  for (const [text, sub] of pieces) {
    c.font = `700 ${sub ? size * 0.62 : size}px ${BODY}`;
    if (!dry) c.fillText(text, at, y + size * (sub ? 0.5 : 0.34));
    at += c.measureText(text).width + (sub ? size * 0.03 : 0);
  }
  return at - x;
}

/** Where everything on the equation's line goes: the size of its letters and the left edge of each item. */
function layOut(c: CanvasRenderingContext2D): { size: number; at: number[] } {
  const GAP = 12;
  const SIGN = 26;
  for (let size = 96; ; size -= 4) {
    const widths = EQUATION.map((item) => {
      if (item === null) return BOX;
      if (typeof item === 'string') {
        c.font = `700 ${size}px ${BODY}`;
        return c.measureText(item).width;
      }
      return formula(c, item, 0, 0, size, true);
    });
    const gaps: number[] = EQUATION.map((item, i) => (i === 0 ? 0 : typeof item === 'string' || typeof EQUATION[i - 1] === 'string' ? SIGN : GAP));
    const total = widths.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0);
    if (total > BOARD_W - 80 && size > 40) continue;
    const at: number[] = [];
    let x = (BOARD_W - total) / 2;
    widths.forEach((w, i) => {
      x += gaps[i];
      at.push(x);
      x += w;
    });
    return { size, at };
  }
}

export function build(kit: ExhibitKit): Exhibit<JetFuelRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(4.9, 0.82, 1.0, 0, 0.41, 0.22, 0x1f5f77);
  kit.timber.box(5.0, 0.05, 1.1, 0, TOP - 0.025, 0.22, 0xc9a877);
  kit.paint.box(4.9, 2.1, 0.08, 0, TOP + 1.05, BOARD_Z - 0.04, 0x59626d);
  for (const x of [-2.4, 2.4]) kit.steel.box(0.08, 2.97, 0.08, x, 1.485, BOARD_Z - 0.12, 0x8d98a4);
  kit.colliders.push(boxCollider(0, 1.5, 0.15, 5.0, 3.0, 1.2));
  // a dark panel behind the burner, so that the flame shows
  kit.paint.box(1.6, 1.84, 0.02, BX - 0.15, TOP + 0.95, BOARD_Z + 0.01, 0x171b22);
  // the burner: a base, a barrel with an air hole near its foot, and a fuel line from a bottle of jet fuel
  kit.steel.cyl(0.16, 0.18, 0.05, BX, TOP, BZ, 0x4a525c, 20);
  kit.steel.cyl(0.05, 0.05, BARREL_TOP - TOP - 0.05, BX, TOP + 0.05, BZ, 0xaab4be, 16);
  kit.paint.box(0.05, 0.075, 0.012, BX, COLLAR_Y, BZ + 0.047, 0x08090b);
  kit.paint.cyl(0.09, 0.09, 0.3, BX - 0.62, TOP, BZ, 0xb7791f, 14);
  kit.steel.cyl(0.035, 0.035, 0.05, BX - 0.62, TOP + 0.3, BZ, 0x2a2f38, 10);
  kit.steel.beam([BX - 0.62, TOP + 0.33, BZ], [BX - 0.3, TOP + 0.33, BZ], 0.016, 0x8d98a4);
  kit.steel.beam([BX - 0.3, TOP + 0.33, BZ], [BX - 0.3, TOP + 0.03, BZ], 0.016, 0x8d98a4);
  kit.steel.beam([BX - 0.3, TOP + 0.03, BZ], [BX - 0.1, TOP + 0.03, BZ], 0.016, 0x8d98a4);
  // the stand that holds the cold plate over the flame
  kit.steel.cyl(0.016, 0.016, PLATE_Y + 0.12 - TOP, BX + 0.44, TOP, BZ - 0.16, 0x8d98a4, 8);
  kit.steel.box(0.2, 0.03, 0.16, BX + 0.44, TOP + 0.015, BZ - 0.16, 0x4a525c);
  kit.steel.beam([BX + 0.44, PLATE_Y, BZ - 0.16], [BX + 0.27, PLATE_Y, BZ], 0.016, 0x8d98a4);
  // the carbon monoxide detector on the board
  kit.paint.box(0.36, 0.26, 0.06, DETECTOR.x, DETECTOR.y, BOARD_Z + 0.05, 0xf3f1ea);
  // the rack the number tiles stand on
  kit.steel.box(BOARD.x1 - BOARD.x0 - 0.2, 0.03, 0.1, (BOARD.x0 + BOARD.x1) / 2, RACK_Y - 0.015, BOARD_Z + 0.05, 0x9aa6b2);

  /* ---- printed plates ---- */
  const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, weight = 700, font = BODY) => {
    c.fillStyle = colour;
    c.font = `${weight} ${size}px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  kit.plates.add(
    2.2,
    0.34,
    [0, 0.46, 0.722],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      text(c, 'Burning jet fuel', w / 2, h * 0.36, h * 0.4, '#ffffff', 800, FONT);
      text(c, 'A test burner, and an equation to balance', w / 2, h * 0.76, h * 0.19, '#bfe6f0', 600);
    },
    { px: 300 },
  );
  kit.plates.add(
    0.5,
    0.17,
    [BX - 0.66, 1.42, BOARD_Z + 0.022],
    (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      text(c, 'Jet fuel', w / 2, h * 0.32, h * 0.36, '#14213a', 800);
      text(c, 'mainly alkanes', w / 2, h * 0.72, h * 0.26, '#14213a', 600);
    },
    { px: 420 },
  );
  kit.plates.add(
    0.3,
    0.09,
    [DETECTOR.x, DETECTOR.y - 0.07, BOARD_Z + 0.082],
    (c, w, h) => {
      c.fillStyle = '#f3f1ea';
      c.fillRect(0, 0, w, h);
      text(c, 'CO detector', w / 2, h / 2, h * 0.52, '#14213a', 700);
    },
    { px: 520 },
  );
  // the lever's two ends, on a strip at the front of the bench
  kit.plates.add(
    0.62,
    0.1,
    [BX, TOP + 0.05, BZ + 0.39],
    (c, w, h) => {
      c.fillStyle = '#14213a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.font = `700 ${h * 0.44}px ${BODY}`;
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillText('◂ closed', w * 0.04, h / 2);
      c.textAlign = 'right';
      c.fillText('open ▸', w * 0.96, h / 2);
      c.textAlign = 'center';
      c.fillStyle = '#f2c94c';
      c.fillText('AIR', w / 2, h / 2);
    },
    { px: 520 },
  );
  kit.plates.add(
    1.5,
    0.13,
    [(BOARD.x0 + BOARD.x1) / 2, RACK_Y - 0.11, BOARD_Z + 0.004],
    (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      text(c, 'Number tiles: lift one into each box of the equation', w / 2, h / 2, h * 0.42, '#14213a', 700);
    },
    { px: 420 },
  );

  /* ---- the equation board: drawn afresh whenever the tiles change ---- */
  const canvas = document.createElement('canvas');
  canvas.width = BOARD_W;
  canvas.height = BOARD_H;
  const c = canvas.getContext('2d')!;
  const plan = layOut(c);
  const boardTex = new THREE.CanvasTexture(canvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9, metalness: 0 });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0), boardMat);
  board.position.set((BOARD.x0 + BOARD.x1) / 2, (BOARD.y0 + BOARD.y1) / 2, BOARD_Z + 0.003);
  object.add(board);
  const boxes = EQUATION.map((item, i) => (item === null ? plan.at[i] : -1)).filter((x) => x >= 0);
  const slots = boxes.map((x) => new THREE.Vector3(BOARD.x0 + (x + BOX / 2) / PX, BOARD.y1 - EQUATION_Y / PX, TILE_Z));
  const drawBoard = (rows: AtomRow[], balanced: boolean) => {
    c.fillStyle = '#18202c';
    c.fillRect(0, 0, BOARD_W, BOARD_H);
    // the equation, with a box for each number
    EQUATION.forEach((item, i) => {
      const x = plan.at[i];
      if (item === null) {
        c.strokeStyle = '#f2c94c';
        c.lineWidth = 5;
        c.setLineDash([14, 10]);
        c.strokeRect(x + 4, EQUATION_Y - BOX / 2 + 4, BOX - 8, BOX - 8);
        c.setLineDash([]);
      } else if (typeof item === 'string') {
        c.fillStyle = '#ffffff';
        c.font = `700 ${plan.size}px ${BODY}`;
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.fillText(item, x, EQUATION_Y + plan.size * 0.34);
      } else {
        c.fillStyle = '#ffffff';
        formula(c, item, x, EQUATION_Y, plan.size);
      }
    });
    // the count of atoms on each side
    const COL = { name: 150, left: 640, sign: 800, right: 960, mark: 1130 };
    text(c, 'Atoms on the left', COL.left, 318, 36, '#9fb3c8', 700);
    text(c, 'Atoms on the right', COL.right, 318, 36, '#9fb3c8', 700);
    rows.forEach((row, i) => {
      const y = 386 + i * 72;
      const same = row.left === row.right;
      c.fillStyle = i % 2 ? '#1f2937' : '#232e3f';
      c.fillRect(110, y - 32, BOARD_W - 220, 64);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.font = `700 44px ${BODY}`;
      c.fillText(row.name, COL.name, y);
      text(c, String(row.left), COL.left, y, 50, '#ffffff', 800);
      text(c, same ? '=' : '≠', COL.sign, y, 46, same ? '#7ddc9a' : '#ffb199', 800);
      text(c, String(row.right), COL.right, y, 50, '#ffffff', 800);
      text(c, same ? 'balanced' : 'not balanced', COL.mark, y, 34, same ? '#7ddc9a' : '#ffb199', 700);
    });
    if (balanced) text(c, 'The equation is balanced', BOARD_W / 2, 590, 38, '#7ddc9a', 800);
    else text(c, 'Complete combustion of C₁₂H₂₆, an alkane in jet fuel', BOARD_W / 2, 590, 34, '#9fb3c8', 700);
    boardTex.needsUpdate = true;
  };

  /* ---- the moving solids, one mesh: the collar with its lever, the number tiles and the detector's lamp ---- */
  // one small sheet holds the tiles' faces; the last square is plain, for everything that is only coloured
  const CELL = 128;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = CELL * 3;
  const s = sheet.getContext('2d')!;
  s.fillStyle = '#ffffff';
  s.fillRect(0, 0, CELL * 3, CELL * 3);
  F.tiles.forEach((n, i) => {
    const x = (i % 3) * CELL;
    const y = Math.floor(i / 3) * CELL;
    s.strokeStyle = '#b8892b';
    s.lineWidth = 8;
    s.strokeRect(x + 6, y + 6, CELL - 12, CELL - 12);
    text(s, String(n), x + CELL / 2, y + CELL / 2 + 4, 78, '#14213a', 800);
  });
  const sheetTex = new THREE.CanvasTexture(sheet);
  sheetTex.colorSpace = THREE.SRGBColorSpace;
  sheetTex.anisotropy = 8;
  /** point every corner of a shape at the plain square */
  const plain = <T extends THREE.BufferGeometry>(g: T): T => {
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 2.5 / 3, 0.5 / 3);
    return g;
  };
  const tile = (i: number) => {
    const g = plain(new THREE.BoxGeometry(TILE, TILE, 0.03));
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const col = i % 3;
    const row = Math.floor(i / 3);
    // the front face is the fifth of the box's six: corners 16 to 19
    const corner = [
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 0],
    ];
    for (let k = 0; k < 4; k++) uv.setXY(16 + k, (col + corner[k][0]) / 3, 1 - (row + 1 - corner[k][1]) / 3);
    return tint(g, 0xfff3d1);
  };
  const collar = new THREE.CylinderGeometry(0.066, 0.066, 0.13, 24, 1, true, Math.PI / 6, (Math.PI * 5) / 3);
  collar.translate(BX, COLLAR_Y, BZ);
  const rod = new THREE.CylinderGeometry(0.012, 0.012, LEVER - 0.06, 8);
  rod.rotateX(Math.PI / 2);
  rod.translate(0, 0, 0.06 + (LEVER - 0.06) / 2);
  rod.rotateY(SWING);
  rod.translate(BX, COLLAR_Y, BZ);
  const knob = new THREE.SphereGeometry(0.05, 14, 10);
  knob.translate(BX + LEVER * Math.sin(SWING), COLLAR_Y, BZ + LEVER * Math.cos(SWING));
  const lamp = new THREE.SphereGeometry(0.036, 12, 8);
  lamp.translate(DETECTOR.x, DETECTOR.y + 0.045, BOARD_Z + 0.085);
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: sheetTex, roughness: 0.5, metalness: 0.1, emissive: 0x000000 });
  const named: Record<string, THREE.BufferGeometry[]> = {
    collar: [tint(plain(collar), 0xd9a441), tint(plain(rod), 0x8d98a4), tint(plain(knob), 0xd3452f)],
    lamp: [tint(plain(lamp), 0x3a4048)],
  };
  F.tiles.forEach((_, i) => {
    named[`tile${i}`] = [tile(i)];
  });
  const solid = new Parts(named, solidMat);
  object.add(solid.mesh);

  /* ---- the flame: two shells that stretch, sway and change colour ---- */
  const shell = (radius: number) => {
    const profile: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      profile.push(new THREE.Vector2(Math.max(0.0005, radius * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.25 * t)), t));
    }
    const g = new THREE.LatheGeometry(profile, 14);
    g.translate(BX, BARREL_TOP, BZ);
    return tint(g, 0xffffff);
  };
  const flameMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const flame = new Parts({ outer: [shell(0.1)], inner: [shell(0.05)] }, flameMat);
  flame.mesh.visible = false;
  flame.mesh.renderOrder = 2;
  object.add(flame.mesh);

  /* ---- the cold glass plate, held on a slant over the flame so that its underside can be seen ---- */
  const glass = document.createElement('canvas');
  glass.width = 112;
  glass.height = 80;
  const gc = glass.getContext('2d')!;
  const glassTex = new THREE.CanvasTexture(glass);
  glassTex.colorSpace = THREE.SRGBColorSpace;
  const plateMat = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.4), plateMat);
  plate.position.set(BX, PLATE_Y, BZ);
  plate.rotation.x = THREE.MathUtils.degToRad(35);
  plate.renderOrder = 3;
  object.add(plate);
  const drops = Array.from({ length: 46 }, (_, i) => [(Math.sin(i * 12.9898) * 43758.5453) % 1, (Math.sin(i * 78.233) * 12543.123) % 1].map((v) => Math.abs(v)));
  let shown = { mist: -1, soot: -1 };
  const setPlate = (mist: number, soot: number) => {
    // redraw only when something has changed enough to see, or has just reached empty or full
    const same = (now: number, was: number) => Math.abs(now - was) < 0.02 && !((now === 0 || now === 1) && now !== was);
    if (same(mist, shown.mist) && same(soot, shown.soot)) return;
    shown = { mist, soot };
    const w = glass.width;
    const h = glass.height;
    gc.clearRect(0, 0, w, h);
    gc.fillStyle = 'rgba(196,228,238,0.3)';
    gc.fillRect(0, 0, w, h);
    if (mist > 0) {
      gc.fillStyle = `rgba(255,255,255,${0.5 * mist})`;
      gc.fillRect(0, 0, w, h);
      gc.fillStyle = `rgba(255,255,255,${0.9 * mist})`;
      for (const [u, v] of drops) {
        gc.beginPath();
        gc.arc(u * w, v * h, 1.6, 0, Math.PI * 2);
        gc.fill();
      }
    }
    if (soot > 0) {
      const g = gc.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, w * (0.2 + 0.42 * soot));
      g.addColorStop(0, `rgba(12,10,9,${Math.min(0.97, soot * 1.4)})`);
      g.addColorStop(0.6, `rgba(12,10,9,${Math.min(0.9, soot)})`);
      g.addColorStop(1, 'rgba(12,10,9,0)');
      gc.fillStyle = g;
      gc.fillRect(0, 0, w, h);
    }
    gc.strokeStyle = 'rgba(255,255,255,0.85)';
    gc.lineWidth = 2;
    gc.strokeRect(1, 1, w - 2, h - 2);
    glassTex.needsUpdate = true;
  };

  /* ---- what the hand takes hold of ---- */
  const lever = grip(0.16, 0.16, 0.16, BX, COLLAR_Y, BZ + LEVER);
  const homes = F.tiles.map((_, i) => new THREE.Vector3((BOARD.x0 + BOARD.x1) / 2 + (i - (F.tiles.length - 1) / 2) * 0.3, RACK_Y + TILE / 2, TILE_Z));
  const tiles = homes.map((h) => grip(TILE, TILE, 0.08, h.x, h.y, h.z));
  const line = new THREE.Object3D();
  line.position.set(BX, COLLAR_Y, BZ + LEVER);
  const plane = new THREE.Object3D();
  plane.position.set(0, 0, TILE_Z);
  object.add(lever, line, plane, ...tiles);

  const m = new THREE.Matrix4();
  const m2 = new THREE.Matrix4();
  const blue = { outer: new THREE.Color(0x2f6dff), inner: new THREE.Color(0xa8ecff) };
  const yellow = { outer: new THREE.Color(0xff8a1c), inner: new THREE.Color(0xffe680) };
  const mix = new THREE.Color();
  const placed = homes.map(() => ({ x: NaN, y: NaN, lift: NaN }));
  let airShown = -1;
  let tintShown = -1;
  let lampShown = '';
  const clean = (air: number) => THREE.MathUtils.smoothstep(air, F.yellowBelow, F.blueAbove);
  const rig: JetFuelRig = {
    root: object,
    lever,
    tiles,
    leverLine(origin, direction) {
      line.updateWorldMatrix(true, false);
      origin.setFromMatrixPosition(line.matrixWorld);
      direction.setFromMatrixColumn(line.matrixWorld, 0).normalize();
    },
    leverReach: LEVER * Math.sin(SWING),
    boardPlane(point, normal) {
      plane.updateWorldMatrix(true, false);
      point.setFromMatrixPosition(plane.matrixWorld);
      normal.setFromMatrixColumn(plane.matrixWorld, 2).normalize();
    },
    homes,
    slots,
    reach: { x0: BOARD.x0 + TILE / 2, x1: BOARD.x1 - TILE / 2, y0: RACK_Y + TILE / 2, y1: BOARD.y1 - TILE / 2 },
    setAir(air) {
      if (air === airShown) return;
      airShown = air;
      // open: the gap in the collar faces the visitor, over the air hole; closed: the collar is turned to cover it
      const turn = (air - 1) * 2 * SWING;
      m.makeTranslation(BX, 0, BZ).multiply(m2.makeRotationY(turn)).multiply(m2.makeTranslation(-BX, 0, -BZ));
      solid.pose('collar', m);
      const at = SWING + turn;
      lever.position.set(BX + LEVER * Math.sin(at), COLLAR_Y, BZ + LEVER * Math.cos(at));
    },
    setFlame(lit, air, time) {
      flame.mesh.visible = lit;
      if (!lit) return;
      const k = clean(air);
      const height = FLAME.yellow + (FLAME.blue - FLAME.yellow) * k;
      const width = 1.15 - 0.4 * k;
      const sway = 1 - 0.85 * k;
      const shape = (tall: number) => (v: THREE.Vector3) => {
        const t = v.y - BARREL_TOP;
        const lean = Math.sin(time * 9 + t * 5) * 0.035 * t * sway;
        v.x = BX + (v.x - BX) * width + lean;
        v.z = BZ + (v.z - BZ) * width + Math.cos(time * 7 + t * 4) * 0.02 * t * sway;
        v.y = BARREL_TOP + t * tall * (1 + Math.sin(time * 13) * 0.04 * sway);
      };
      flame.deform('outer', shape(height));
      flame.deform('inner', shape(height * (0.42 + 0.12 * k)));
      if (Math.abs(k - tintShown) > 0.01) {
        tintShown = k;
        flame.paint('outer', mix.copy(yellow.outer).lerp(blue.outer, k));
        flame.paint('inner', mix.copy(yellow.inner).lerp(blue.inner, k));
      }
    },
    setPlate,
    setLamp(state) {
      if (state === lampShown) return;
      lampShown = state;
      solid.paint('lamp', state === 'alarm' ? 0xff2a1a : state === 'ok' ? 0x2fbf5a : 0x3a4048);
    },
    setTile(index, x, y, lift) {
      const was = placed[index];
      if (was.x === x && was.y === y && was.lift === lift) return;
      was.x = x;
      was.y = y;
      was.lift = lift;
      solid.pose(`tile${index}`, m.makeTranslation(x, y, TILE_Z + lift));
      tiles[index].position.set(x, y, TILE_Z + lift);
    },
    drawBoard,
    flameTag: new THREE.Vector3(BX + 0.62, 1.56, BZ),
    plateTag: new THREE.Vector3(BX, PLATE_Y + 0.2, BZ),
    detectorTag: new THREE.Vector3(DETECTOR.x, DETECTOR.y + 0.15, BOARD_Z + 0.08),
    flameTop(air, out) {
      const k = clean(air);
      return out.set(BX, BARREL_TOP + FLAME.yellow + (FLAME.blue - FLAME.yellow) * k, BZ);
    },
    setHighlight(on) {
      solidMat.emissive.setHex(on ? 0x14100a : 0x000000);
    },
  };
  rig.setAir(0);
  rig.setPlate(0, 0);
  rig.setLamp('off');
  homes.forEach((h, i) => rig.setTile(i, h.x, h.y, 0));
  drawBoard(
    [
      { name: 'Carbon, C', left: F.carbon, right: 1 },
      { name: 'Hydrogen, H', left: F.hydrogen, right: 2 },
      { name: 'Oxygen, O', left: 2, right: 3 },
    ],
    false,
  );

  return {
    object,
    rig,
    shot: { position: [0, 1.9, 4.5], target: [0, 2.0, 0.1], fov: 46 },
    dispose() {
      solid.dispose();
      flame.dispose();
      sheetTex.dispose();
      board.geometry.dispose();
      boardMat.dispose();
      boardTex.dispose();
      plate.geometry.dispose();
      plateMat.dispose();
      glassTex.dispose();
      for (const g of [lever, ...tiles]) g.geometry.dispose();
    },
  };
}
