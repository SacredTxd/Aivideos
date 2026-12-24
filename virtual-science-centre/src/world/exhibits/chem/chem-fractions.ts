// What the crude oil station adds to the fractionating column in the yard: the fuel valve wheel in front of
// the furnace, a thermometer strip up the front of the column, a tap and a sample flask on each of the seven
// draw-off pipes, and a sample bench to the east with the board of seven uses. The column, the furnace and
// the pipes themselves belong to the yard (src/world/chem/yard.ts). Built around the station's anchor, which
// is 4 m south of the column's axis: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { FRACTIONS, USE_ORDER } from '../../../stations/data/chem/chem-fractions';
import { BODY, FONT } from '../../campus/base/signs';
import { ANCHORS, COLUMN, FURNACE } from '../../chem/layout';
import type { ExhibitKit } from '../../hall';
import { fitText, paintStack } from '../../../core/lettering';

/** What the board of uses shows. */
export interface UsesView {
  collected: boolean[];
  matched: boolean[];
  /** the flask picked up, or -1 */
  flask: number;
  /** the tile pointed at, or -1 */
  tile: number;
}

export interface ColumnRig {
  /** things to take hold of: the fuel valve wheel, the seven taps (0 is the top one), the flasks on the bench, the board */
  wheel: THREE.Object3D;
  taps: THREE.Object3D[];
  flasks: THREE.Object3D[];
  board: THREE.Object3D;
  /** the wheel's and a tap's axis in world space: the middle, the way it points and the direction of "shut" */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  tapAxis(f: number, centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the camera's view of the column at a level (0 the ground, 1 to 7 the draw-offs), in world space; returns the field of view */
  towerShot(level: number, position: THREE.Vector3, target: THREE.Vector3): number;
  benchShot(position: THREE.Vector3, target: THREE.Vector3): number;
  /** where the label of fraction `f`'s level goes, and the wheel's, in world space */
  labelAt(f: number, out: THREE.Vector3): THREE.Vector3;
  wheelLabel(out: THREE.Vector3): THREE.Vector3;
  /** the plane just in front of the board, in world space */
  boardPlane(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** the tile of the board under a world point, or -1 */
  tileUnder(at: THREE.Vector3): number;
  /** where flask `f` stands on the bench, in world space */
  spot(f: number, out: THREE.Vector3): THREE.Vector3;
  /** turn the wheel: 0 shut to 1 fully open; `way` is +1 if it was turned anticlockwise to open it */
  setValve(opening: number, way: number): void;
  /** colour the thermometer strip from the temperature at each draw-off, in °C */
  setTemps(temps: number[]): void;
  /** the lever of tap `f`: 0 shut (upright) to 1 open (along the pipe) */
  setTap(f: number, opening: number): void;
  /** how full the flask under tap `f` is, and whether the fraction is running into it */
  setFill(f: number, fill: number, flowing: boolean): void;
  /** the flask of fraction `f` on the bench: empty, full or gone to its use; `at` moves it while it is carried */
  setFlask(f: number, state: 'empty' | 'full' | 'gone', at: THREE.Vector3 | null, lifted: boolean): void;
  /** make the burner's flame for an experiment, or free it */
  effects(on: boolean): void;
  setFlame(level: number, time: number): void;
  draw(view: UsesView): void;
}

const N = FRACTIONS.length;
const HERE = ANCHORS['chem-fractions'];
/** the column's axis, in the exhibit's own space */
const AZ = COLUMN.z - HERE.z;
/** height of fraction `f`'s draw-off: 0 is the top */
const levelY = (f: number): number => COLUMN.levels[N - 1 - f];
/** the sample points: east of the axis, a little in front of the pipes */
const SX = 1.9;
const SZ = AZ + 0.3;
const WHEEL = { x: FURNACE.x - HERE.x + 1.1, y: 1.35, z: FURNACE.z + FURNACE.d / 2 - HERE.z + 0.38, r: 0.45 };
const BENCH = { x: 4.5, z: -1.0, top: 0.95 };
const BOARD = { w: 3.2, h: 1.25, y: 2.0, z: -1.45, px: 320 };
const DARK = 0x2b3037;
const PIPE = 0x9aa3ab;
const RED = 0xc8372d;
/** canvas rectangles of the seven use tiles: four above, three below */
const TILES = USE_ORDER.map((_, t) => (t < 4 ? { x: 8 + 254 * t, y: 8, w: 246, h: 142 } : { x: 135 + 254 * (t - 4), y: 158, w: 246, h: 142 }));
/** places in the one mesh of solid parts */
const AT = { strip: 0, lever: N, sample: 2 * N, bench: 3 * N, stream: 4 * N, count: 4 * N + 1 };

/** A colour for a temperature: slate when cold, then blue, yellow, orange and red. */
const STOPS: [number, number, number, number][] = [
  [25, 0.25, 0.31, 0.4],
  [45, 0.2, 0.5, 0.92],
  [150, 0.95, 0.82, 0.2],
  [260, 0.96, 0.5, 0.1],
  [400, 0.9, 0.12, 0.08],
];
function heatColour(t: number, out: THREE.Color): THREE.Color {
  let k = 1;
  while (k < STOPS.length - 1 && t > STOPS[k][0]) k++;
  const a = STOPS[k - 1];
  const b = STOPS[k];
  const s = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return out.setRGB(a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s, THREE.SRGBColorSpace);
}

export function build(kit: ExhibitKit): Exhibit<ColumnRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  // the thermometer strip's back, up the front of the column
  kit.steel.box(0.44, COLUMN.levels[N - 1] - COLUMN.levels[0] + 1.6, 0.06, 0, (COLUMN.levels[0] + COLUMN.levels[N - 1]) / 2, AZ + COLUMN.radius + 0.05, DARK);
  // at each draw-off: the tap's body, its spout, and a shelf hung from the pipe for the sample flask
  FRACTIONS.forEach((_, f) => {
    const y = levelY(f);
    kit.steel.box(0.3, 0.3, 0.34, SX, y, AZ + 0.12, 0x3a3f47);
    kit.steel.beam([SX, y - 0.12, SZ], [SX, y - 0.44, SZ], 0.07, PIPE);
    kit.steel.box(0.52, 0.04, 0.5, SX, y - 0.99, SZ - 0.04, DARK);
    for (const dx of [-0.24, 0.24]) kit.steel.box(0.03, 0.92, 0.03, SX + dx, y - 0.53, AZ + 0.02, DARK);
  });
  // the fuel line: up from the ground, through the valve, across and into the burner
  const fz = WHEEL.z - 0.2;
  kit.steel.beam([WHEEL.x, 0, fz], [WHEEL.x, WHEEL.y, fz], 0.14, 0xd0a52a);
  kit.steel.beam([WHEEL.x, WHEEL.y, fz], [WHEEL.x - 0.9, WHEEL.y, fz], 0.14, 0xd0a52a);
  kit.steel.beam([WHEEL.x - 0.9, WHEEL.y, fz], [WHEEL.x - 0.9, WHEEL.y, fz - 0.24], 0.14, 0xd0a52a);
  kit.steel.box(0.3, 0.3, 0.3, WHEEL.x, WHEEL.y, fz, 0x3a3f47);
  kit.steel.beam([WHEEL.x, WHEEL.y, fz], [WHEEL.x, WHEEL.y, WHEEL.z], 0.07, PIPE);
  kit.colliders.push(boxCollider(WHEEL.x, 1, fz, 0.5, 2, 0.5));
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
  kit.paint.box(1.0, 0.24, 0.04, WHEEL.x, WHEEL.y + 0.78, fz, DARK);
  kit.plates.add(0.94, 0.2, [WHEEL.x, WHEEL.y + 0.78, fz + 0.022], words(['FUEL VALVE'], '#ffffff', null), { px: 150 });
  // the sample bench, and the frame of the board of uses behind it
  kit.paint.box(3.3, BENCH.top - 0.05, 0.7, BENCH.x, (BENCH.top - 0.05) / 2, BENCH.z, 0xdfe3e7);
  kit.stone.box(3.4, 0.05, 0.78, BENCH.x, BENCH.top - 0.025, BENCH.z, DARK);
  kit.paint.box(BOARD.w + 0.1, BOARD.h + 0.1, 0.06, BENCH.x, BOARD.y, BOARD.z - 0.04, DARK);
  for (const dx of [-1.69, 1.69]) kit.steel.box(0.08, BOARD.y + BOARD.h / 2 + 0.05, 0.08, BENCH.x + dx, (BOARD.y + BOARD.h / 2 + 0.05) / 2, BOARD.z - 0.05, 0x3a3f47);
  kit.colliders.push(boxCollider(BENCH.x, 1.35, BENCH.z - 0.15, 3.6, 2.7, 1.1));
  kit.plates.add(3.0, 0.2, [BENCH.x, 0.6, BENCH.z + 0.352], words(['SAMPLE BENCH  ·  what is each fraction of crude oil used for?'], '#1c2233', null), { px: 190 });

  /* ---- solid parts that move or change colour, in one mesh: the strip, the levers, the samples and a stream ---- */
  // matt, so that a dark sample stays dark under a bright sky
  const solidMat = new THREE.MeshLambertMaterial();
  const solid = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), solidMat, AT.count);
  solid.frustumCulled = false;
  object.add(solid);
  /* ---- and the glass of the fourteen flasks, in another ---- */
  const clearMat = new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.14, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), clearMat, 2 * N);
  glass.frustumCulled = false;
  glass.renderOrder = 3;
  object.add(glass);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const off = new THREE.Vector3();
  const tone = new THREE.Color();
  const put = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    mesh.setMatrixAt(i, m4.compose(v3.set(x, y, z), q.identity(), s3.set(sx, sy, sz)));
    mesh.instanceMatrix.needsUpdate = true;
  };
  const paint = (i: number, colour: THREE.ColorRepresentation) => {
    solid.setColorAt(i, tone.set(colour));
    if (solid.instanceColor) solid.instanceColor.needsUpdate = true;
  };
  const spotX = (f: number) => BENCH.x - 1.35 + 0.45 * f;
  const setTemps = (temps: number[]) => {
    temps.forEach((t, f) => {
      solid.setColorAt(AT.strip + f, heatColour(t, tone));
    });
    if (solid.instanceColor) solid.instanceColor.needsUpdate = true;
  };
  const setTap = (f: number, opening: number) => {
    // shut: the lever stands across the pipe; open: it lies along it
    q.setFromAxisAngle(zAxis, -Math.min(Math.max(opening, 0), 1) * (Math.PI / 2));
    off.set(0, 0.29, 0).applyQuaternion(q);
    solid.setMatrixAt(AT.lever + f, m4.compose(v3.set(SX + off.x, levelY(f) + off.y, AZ + 0.33), q, s3.set(0.04, 0.58, 0.04)));
    solid.instanceMatrix.needsUpdate = true;
  };
  let streaming = -1;
  const setFill = (f: number, fill: number, flowing: boolean) => {
    const base = levelY(f) - 0.97;
    const h = Math.max(0.001, Math.min(1, fill) * 0.44);
    put(solid, AT.sample + f, SX, base + 0.02 + h / 2, SZ, fill > 0 ? 0.15 : 0.001, h, fill > 0 ? 0.15 : 0.001);
    if (flowing) {
      streaming = f;
      const top = levelY(f) - 0.44;
      const bottom = base + 0.02 + h;
      // a thicker stream for the fractions that are less runny
      const r = 0.012 + 0.022 * (f / (N - 1));
      put(solid, AT.stream, SX, (top + bottom) / 2, SZ, r, Math.max(0.001, top - bottom), r);
      paint(AT.stream, FRACTIONS[f].colour);
    } else if (streaming === f) {
      streaming = -1;
      put(solid, AT.stream, SX, 0, SZ, 0.001, 0.001, 0.001);
    }
  };
  const local = new THREE.Vector3();
  const toLocal = (at: THREE.Vector3) => {
    object.updateWorldMatrix(true, false);
    return object.worldToLocal(local.copy(at));
  };
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grips: THREE.Mesh[] = [];
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    o.position.set(x, y, z);
    object.add(o);
    grips.push(o);
    return o;
  };
  const taps = FRACTIONS.map((_, f) => grip(0.95, 0.95, 0.4, SX + 0.2, levelY(f) + 0.15, AZ + 0.3));
  const flasks = FRACTIONS.map((_, f) => grip(0.3, 0.42, 0.3, spotX(f), BENCH.top + 0.2, BENCH.z));
  const setFlask: ColumnRig['setFlask'] = (f, state, at, lifted) => {
    const p = at ? toLocal(at) : local.set(spotX(f), BENCH.top + 0.17 + (lifted ? 0.1 : 0), BENCH.z);
    const x = p.x;
    const y = p.y;
    const z = at ? BOARD.z + 0.2 : p.z;
    const shown = state !== 'gone';
    put(glass, N + f, x, y, z, shown ? 0.13 : 0.001, shown ? 0.34 : 0.001, shown ? 0.13 : 0.001);
    const full = state === 'full';
    put(solid, AT.bench + f, x, y - 0.015, z, full ? 0.115 : 0.001, full ? 0.29 : 0.001, full ? 0.115 : 0.001);
    flasks[f].position.set(x, y, z);
  };
  // as the exhibit stands when nobody is using it: cold, taps shut, flasks empty
  FRACTIONS.forEach((x, f) => {
    put(solid, AT.strip + f, 0, levelY(f), AZ + COLUMN.radius + 0.1, 0.13, 1.42, 0.05);
    paint(AT.lever + f, RED);
    paint(AT.sample + f, x.colour);
    paint(AT.bench + f, x.colour);
    put(glass, f, SX, levelY(f) - 0.72, SZ, 0.17, 0.5, 0.17);
    setTap(f, 0);
    setFill(f, 0, false);
    setFlask(f, 'empty', null, false);
  });
  put(solid, AT.stream, SX, 0, SZ, 0.001, 0.001, 0.001);
  paint(AT.stream, 0xffffff);
  setTemps(FRACTIONS.map(() => 25));

  /* ---- the fuel valve wheel ---- */
  const wheelGeo = merge([
    new THREE.TorusGeometry(WHEEL.r, 0.05, 8, 28),
    new THREE.BoxGeometry(WHEEL.r * 2, 0.06, 0.05),
    new THREE.BoxGeometry(0.06, WHEEL.r * 2, 0.05),
    place(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12), 0, 0, 0, Math.PI / 2),
    // a knob on the rim, to see it turn
    place(new THREE.SphereGeometry(0.075, 10, 8), 0, WHEEL.r, 0.05),
  ]);
  const wheelMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.45, metalness: 0.3 });
  const wheel = new THREE.Mesh(wheelGeo, wheelMat);
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  object.add(wheel);

  /* ---- the board of uses ---- */
  const canvas = document.createElement('canvas');
  canvas.width = BOARD.w * BOARD.px;
  canvas.height = BOARD.h * BOARD.px;
  const g = canvas.getContext('2d')!;
  const boardMap = new THREE.CanvasTexture(canvas);
  boardMap.colorSpace = THREE.SRGBColorSpace;
  boardMap.anisotropy = 8;
  const boardMat = new THREE.MeshBasicMaterial({ map: boardMap, toneMapped: false });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), boardMat);
  board.position.set(BENCH.x, BOARD.y, BOARD.z);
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
  const hex = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`;
  const draw = (v: UsesView) => {
    g.fillStyle = '#10192b';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.textBaseline = 'middle';
    TILES.forEach((r, t) => {
      const f = USE_ORDER[t];
      const done = v.matched[f];
      g.fillStyle = done ? '#143326' : '#1b2944';
      g.fillRect(r.x, r.y, r.w, r.h);
      g.lineWidth = t === v.tile && !done ? 6 : 3;
      g.strokeStyle = done ? '#8fe0a0' : t === v.tile ? '#ffd66b' : '#4a5d7a';
      g.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = `700 23px ${BODY}`;
      const use = FRACTIONS[f].use;
      wrap(use[0].toUpperCase() + use.slice(1), r.x + r.w / 2, r.y + 30, r.w - 24, 27);
      if (done) {
        g.fillStyle = hex(FRACTIONS[f].colour);
        g.fillRect(r.x + 16, r.y + r.h - 38, 26, 26);
        g.strokeStyle = '#8fe0a0';
        g.lineWidth = 2;
        g.strokeRect(r.x + 16, r.y + r.h - 38, 26, 26);
        g.fillStyle = '#8fe0a0';
        g.textAlign = 'left';
        g.font = `800 22px ${FONT}`;
        fitText(g, FRACTIONS[f].name, r.x + 52, r.y + r.h - 24, r.w - 64);
      }
    });
    // the names of the flasks standing below
    FRACTIONS.forEach((x, f) => {
      const cx = (spotX(f) - (BENCH.x - BOARD.w / 2)) * BOARD.px;
      const held = f === v.flask;
      g.fillStyle = v.matched[f] ? '#8fe0a0' : held ? '#ffd66b' : v.collected[f] ? '#ffffff' : '#56657c';
      g.textAlign = 'center';
      g.font = `700 20px ${BODY}`;
      const name = v.collected[f] ? x.name : 'empty';
      const parts = name.split(' ');
      parts.forEach((part, i) => fitText(g, part, cx, 372 - (parts.length - 1) * 11 + i * 22, 134));
      if (v.matched[f]) g.fillText('✓', cx, 330);
    });
    boardMap.needsUpdate = true;
  };
  draw({ collected: FRACTIONS.map(() => false), matched: FRACTIONS.map(() => false), flask: -1, tile: -1 });

  /* ---- made for an experiment: the burner's flame, seen through the furnace door ---- */
  let flame: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null;
  const freeFlame = () => {
    if (!flame) return;
    object.remove(flame);
    flame.geometry.dispose();
    flame.material.dispose();
    flame = null;
  };

  const world = (out: THREE.Vector3, x: number, y: number, z: number) => {
    object.updateWorldMatrix(true, false);
    return out.set(x, y, z).applyMatrix4(object.matrixWorld);
  };

  const rig: ColumnRig = {
    wheel,
    taps,
    flasks,
    board,
    wheelAxis(centre, axis, zero) {
      world(centre, WHEEL.x, WHEEL.y, WHEEL.z);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(0, 1, 0).transformDirection(object.matrixWorld);
    },
    tapAxis(f, centre, axis, zero) {
      world(centre, SX, levelY(f), AZ + 0.33);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(0, 1, 0).transformDirection(object.matrixWorld);
    },
    towerShot(level, position, target) {
      if (level <= 0) {
        world(target, -1.7, 1.55, AZ + 0.5);
        world(position, -1.7, 1.9, 2);
      } else {
        const y = COLUMN.levels[Math.min(level, N) - 1];
        world(target, 0.9, y - 0.25, AZ);
        world(position, 0.5, y + 0.1, 2);
      }
      return 60;
    },
    benchShot(position, target) {
      // far enough back for the whole board and the flasks below it to fit above the panel
      world(target, BENCH.x, 1.95, BOARD.z);
      world(position, BENCH.x, 2.05, BOARD.z + 5.8);
      return 40;
    },
    labelAt: (f, out) => world(out, SX + 1.15, levelY(f) - 0.5, SZ),
    wheelLabel: (out) => world(out, WHEEL.x + 0.2, WHEEL.y + 0.95, WHEEL.z),
    boardPlane(point, normal) {
      world(point, BENCH.x, BOARD.y, BOARD.z + 0.2);
      normal.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    tileUnder(at) {
      const p = toLocal(at);
      const px = (p.x - (BENCH.x - BOARD.w / 2)) * BOARD.px;
      const py = (BOARD.y + BOARD.h / 2 - p.y) * BOARD.px;
      return TILES.findIndex((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    },
    spot: (f, out) => world(out, spotX(f), BENCH.top + 0.17, BENCH.z),
    setValve(opening, way) {
      wheel.rotation.z = (way < 0 ? -1 : 1) * Math.min(Math.max(opening, 0), 1) * Math.PI * 2;
    },
    setTemps,
    setTap,
    setFill,
    setFlask,
    effects(on) {
      freeFlame();
      if (!on) return;
      // three tongues of flame standing on the burner, their feet at the bottom of the door
      // each an orange tongue with a yellow heart in front of it
      const tongue = (x: number, h: number) => [
        tint(place(new THREE.ConeGeometry(0.15, h, 10), x, h / 2, 0), 0xff6a10),
        tint(place(new THREE.ConeGeometry(0.08, h * 0.55, 10), x, h * 0.275, 0.12), 0xffd23a),
      ];
      flame = new THREE.Mesh(merge([...tongue(-0.3, 0.6), ...tongue(0, 0.85), ...tongue(0.3, 0.68)]), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
      flame.position.set(FURNACE.x - HERE.x, 1.04, FURNACE.z + FURNACE.d / 2 - HERE.z + 0.2);
      flame.visible = false;
      object.add(flame);
    },
    setFlame(level, time) {
      if (!flame) return;
      flame.visible = level > 0.02;
      const flick = 0.88 + 0.12 * Math.sin(time * 23) * Math.sin(time * 7.3);
      flame.scale.set(0.6 + 0.4 * level, (0.25 + 0.75 * level) * flick, 0.5);
    },
    draw,
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the screen the panel leaves free
    shot: { position: [-1.7, 1.9, 2], target: [-1.7, 1.55, AZ + 0.5], fov: 60 },
    dispose() {
      freeFlame();
      solid.geometry.dispose();
      solid.dispose();
      solidMat.dispose();
      glass.geometry.dispose();
      glass.dispose();
      clearMat.dispose();
      wheelGeo.dispose();
      wheelMat.dispose();
      for (const o of grips) o.geometry.dispose();
      unseen.dispose();
      board.geometry.dispose();
      boardMat.dispose();
      boardMap.dispose();
    },
  };
}
