// The mirror wall in the laser room, for the game "Beam maze": an upright board of 8 by 6 squares on the dark side
// of the screen wall, with a lamp at its left edge. The board, its frame and the lamp go into the hall's batches.
// The mirrors, the walls and the ring are one draw call each: the game moves them from room to room, and between
// games they show the first room. They glow a little by themselves, because the room round them is dark.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import type { Batches } from '../hall';
import { COLS, LAMP_ROW, ROOMS, ROWS, type Room } from '../../minigames/games/beam-maze.model';
import { HALL, MAZE } from './layout';

export interface MazeRig {
  /** the board's own space: the origin is its middle, x to the right as the player sees it, y up, z towards the player */
  root: THREE.Object3D;
  /** the side of a square, m */
  size: number;
  /** the middle of a square of the board, in its own space (fractions of a square are allowed) */
  spot(col: number, row: number, out: THREE.Vector3): THREE.Vector3;
  /** put a room on the board */
  show(room: Room): void;
  /** turn a mirror: its surface lies at `angle` radians anticlockwise from level; `lit` while the beam is on it */
  setMirror(i: number, angle: number, lit: boolean): void;
  setTarget(lit: boolean): void;
}

const SIZE = 0.42;
const MOST_WALLS = 12;
const MOST_MIRRORS = 5;
/** how far the parts stand out from the board */
const FRONT = 0.05;

/** A fixed light from the upper left, painted into the colours, since these parts are drawn without the room's light. */
function shaded(g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry {
  const flat = tint(g.index ? g.toNonIndexed() : g, colour);
  const n = flat.attributes.normal;
  const c = flat.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const k = 0.62 + 0.38 * Math.max(-0.7, n.getX(i) * -0.4 + n.getY(i) * 0.6 + n.getZ(i) * 0.7);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return flat;
}

export function buildMaze(b: Batches, glow: Batch): { object: THREE.Object3D; rig: MazeRig; dispose(): void } {
  const root = new THREE.Group();
  root.name = 'light-maze';
  const at = new THREE.Vector3(MAZE.x, MAZE.y, HALL.screen.z - HALL.screen.thick / 2 - 0.05);
  root.position.copy(at);
  root.rotation.y = Math.PI;
  const xf = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(at);
  const w = COLS * SIZE;
  const h = ROWS * SIZE;
  const spot = (col: number, row: number, out: THREE.Vector3) => out.set((col - (COLS - 1) / 2) * SIZE, ((ROWS - 1) / 2 - row) * SIZE, FRONT);

  /* ---- the board, the marks at the corners of its squares, its frame and the lamp ---- */
  b.paint.xf = xf;
  b.steel.xf = xf;
  glow.xf = xf;
  b.paint.box(w + 0.62, h + 0.16, 0.05, -0.23, 0, -0.022, 0x10141d);
  for (let c = 0; c <= COLS; c++) for (let r = 0; r <= ROWS; r++) glow.add(place(new THREE.PlaneGeometry(0.02, 0.02), (c - COLS / 2) * SIZE, (ROWS / 2 - r) * SIZE, 0.006), 0x35405c);
  const edge = 0x8a5a10;
  for (const s of [-1, 1]) {
    glow.box(w + 0.62, 0.025, 0.05, -0.23, s * (h / 2 + 0.09), 0, edge);
    glow.box(0.025, h + 0.2, 0.05, -0.23 + s * (w / 2 + 0.31), 0, 0, edge);
  }
  const lamp = spot(-1, LAMP_ROW, new THREE.Vector3());
  glow.add(shaded(place(new THREE.BoxGeometry(0.3, 0.2, 0.12), lamp.x, lamp.y, 0.05), 0x59657e), 0x59657e);
  glow.add(place(new THREE.CylinderGeometry(0.035, 0.05, 0.06, 14), lamp.x + 0.18, lamp.y, 0.05, 0, 0, -Math.PI / 2), 0x9aa6bd);
  b.paint.xf = b.steel.xf = glow.xf = null;

  /* ---- the parts that change from room to room ---- */
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  // a turntable with a tab on its rim, and across it the mirror, silvered on both sides
  const marks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) marks.push(shaded(place(new THREE.BoxGeometry(0.022, 0.005, 0.004), Math.cos((i * Math.PI) / 8) * 0.16, Math.sin((i * Math.PI) / 8) * 0.16, -0.018, 0, 0, (i * Math.PI) / 8), 0x8391ad));
  const mirrorGeo = merge([
    shaded(place(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 28), 0, 0, -0.032, Math.PI / 2), 0x2f3a52),
    ...marks,
    shaded(new THREE.BoxGeometry(0.35, 0.034, 0.07), 0xbfe9fa),
    shaded(place(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 10), 0, 0, 0, Math.PI / 2), 0xf2f5fa),
  ]);
  const mirrors = new THREE.InstancedMesh(mirrorGeo, mat, MOST_MIRRORS);
  const wallGeo = merge([shaded(new THREE.BoxGeometry(SIZE * 0.84, SIZE * 0.84, 0.12), 0x6a4f3c), shaded(place(new THREE.BoxGeometry(SIZE * 0.68, SIZE * 0.68, 0.02), 0, 0, 0.065), 0x7d5f49)]);
  const walls = new THREE.InstancedMesh(wallGeo, mat, MOST_WALLS);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false, fog: false });
  const ringGeo = merge([shaded(new THREE.TorusGeometry(0.135, 0.026, 10, 32), 0xffffff), shaded(place(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), 0, 0, -0.02, Math.PI / 2), 0xffffff)]);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  for (const m of [mirrors, walls]) m.frustumCulled = false;
  root.add(mirrors, walls, ring);

  const p = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const tone = new THREE.Color();
  let room: Room = ROOMS[0];
  const rig: MazeRig = {
    root,
    size: SIZE,
    spot,
    setMirror(i, angle, lit) {
      const c = room.mirrors[i];
      spot(c[0], c[1], p);
      mirrors.setMatrixAt(i, m4.makeTranslation(p).multiply(turn.makeRotationZ(angle)));
      mirrors.setColorAt(i, tone.setScalar(lit ? 1.25 : 0.8));
      mirrors.instanceMatrix.needsUpdate = true;
      if (mirrors.instanceColor) mirrors.instanceColor.needsUpdate = true;
    },
    setTarget(lit) {
      ringMat.color.setHex(lit ? 0x5dffa0 : 0xffc53a);
    },
    show(next) {
      room = next;
      mirrors.count = room.mirrors.length;
      room.mirrors.forEach((c, i) => rig.setMirror(i, (c[2] * Math.PI) / 8, false));
      walls.count = room.walls.length;
      room.walls.forEach((c, i) => walls.setMatrixAt(i, m4.makeTranslation(spot(c[0], c[1], p).setZ(0.06))));
      walls.instanceMatrix.needsUpdate = true;
      spot(room.target[0], room.target[1], ring.position);
      rig.setTarget(false);
    },
  };
  rig.show(ROOMS[0]);

  return {
    object: root,
    rig,
    dispose() {
      mirrors.dispose();
      walls.dispose();
      for (const g of [mirrorGeo, wallGeo, ringGeo]) g.dispose();
      mat.dispose();
      ringMat.dispose();
    },
  };
}
