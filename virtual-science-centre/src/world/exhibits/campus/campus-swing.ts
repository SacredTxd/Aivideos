// The swing: one seat on a steel frame with a 40 kg test rider, a height ruler beside it, a speed gate that
// slides on a rail under the swing's path, and a board whose three bars show the energy stores.
// Built around its own origin: the swing turns in the x-y plane, the visitor stands on the +z side and
// pulls the rider back to the left, towards the ruler.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { SWING } from '../../../stations/data/campus/campus-swing';
import { G } from '../../../stations/physics';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface SwingRig {
  /** the exhibit's own frame (x to the visitor's right, y up, the swing in the plane z = 0); the simulation adds its helpers here */
  root: THREE.Object3D;
  /** what the student takes hold of: the rider on the seat */
  grip: THREE.Object3D;
  /** the space the rider sweeps through: a press anywhere in it catches the swing, which is easier than hitting a moving rider */
  zone: THREE.Object3D;
  /** the speed gate on its rail */
  gate: THREE.Object3D;
  /** height of the pivot above the ground, in metres */
  pivotHeight: number;
  /** the gate's rail runs along x at this z; the ruler stands in the swing's plane at this x */
  railZ: number;
  rulerX: number;
  /** true while a simulation drives the swing; otherwise it sways a little by itself */
  busy: boolean;
  /** angle from the vertical in radians, positive to the visitor's right */
  setAngle(angle: number): void;
  /** metres along the rail from under the lowest point, positive to the visitor's right */
  setGate(x: number): void;
  /** the three bars in joules: gravitational potential store, kinetic store, surroundings. null clears the board. */
  setBars(joules: [number, number, number] | null): void;
  /** places for name tags: the rider's orange mark, the top of the gate and the top of each bar */
  tags: { rider: THREE.Object3D; gate: THREE.Object3D; bars: THREE.Object3D[] };
  setHighlight(on: boolean): void;
}

/** pivot height; the orange mark hangs SWING.length below it */
const H = 2.5;
/** from the pivot down to the top of the seat */
const DROP = 2.1;
/**
 * The rail lies well in front of the swing and the gate on it is kept low, so that from the visitor's side the
 * gate never stands in front of the rider: a press on the rider must not take hold of the gate instead.
 */
const RAIL_Z = 0.9;
const RULER_X = -2.5;
const FRAME = 0x3c6770;
const STEEL = 0x8d9499;
const DARK = 0x2c3035;
const RIDER = 0xe8b33a;
const MARK = 0xff6a1f;
/** the energy board: full scale of the bars in joules, and their height at full scale in metres */
const BAR_FULL = SWING.mass * G * SWING.maxHeight;
const BAR_HEIGHT = 1.1;
const BAR_BASE = 0.78;
const BAR_WIDTH = 0.36;
const BAR_X = [-0.58, 0.02, 0.62];
export const BAR_COLOURS = [0xffc21a, 0x35c8ec, 0xff7a59];

const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from one point to another. */
function tube(a: [number, number, number], b: [number, number, number], radius: number, sides = 10): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(from);
  const len = d.length();
  const g = new THREE.CylinderGeometry(radius, radius, len, sides, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

export function build(kit: ExhibitKit): Exhibit<SwingRig> {
  const object = new THREE.Group();
  const lowest = H - SWING.length;

  /* ---- the frame: a top bar towards the visitor and an A at each end ---- */
  kit.paint.add(tube([0, H, -1.34], [0, H, 1.34], 0.05, 12), FRAME);
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      kit.paint.add(tube([0, H + 0.02, sz * 1.27], [sx * 1.12, 0, sz * 1.34], 0.042), FRAME);
      kit.paint.cyl(0.09, 0.09, 0.02, sx * 1.12, 0, sz * 1.34, DARK, 10);
    }
    kit.colliders.push(boxCollider(0, 1.25, sz * 1.31, 2.4, 2.5, 0.2));
  }
  for (const z of [-0.23, 0.23]) kit.steel.box(0.07, 0.07, 0.04, 0, H - 0.07, z, STEEL);
  // the rider hangs here: walk round, not through
  kit.colliders.push(boxCollider(0, 0.7, 0, 0.7, 1.4, 0.7));

  /* ---- the ruler: height above the lowest point, read against the rider's orange mark ---- */
  const rulerTop = lowest + SWING.maxHeight + 0.15;
  const rulerBottom = lowest - 0.15;
  kit.steel.box(0.07, rulerTop + 0.03, 0.05, RULER_X, (rulerTop + 0.03) / 2, -0.01, DARK);
  kit.steel.box(0.3, 0.03, 0.2, RULER_X, 0.015, -0.01, DARK);
  kit.paint.box(0.5, rulerTop - rulerBottom + 0.04, 0.03, RULER_X, (rulerTop + rulerBottom) / 2, 0.012, 0xf4f1e8);
  kit.plates.add(
    0.48,
    rulerTop - rulerBottom,
    [RULER_X, (rulerTop + rulerBottom) / 2, 0.03],
    (c, w, h) => {
      const y = (height: number) => ((rulerTop - (lowest + height)) / (rulerTop - rulerBottom)) * h;
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      // the mark the station asks for
      c.fillStyle = '#ffd9bf';
      c.fillRect(0, y(SWING.markHeight) - h * 0.035, w, h * 0.07);
      c.strokeStyle = '#14213a';
      c.fillStyle = '#14213a';
      c.textBaseline = 'middle';
      c.textAlign = 'right';
      for (let i = 0; i <= 10; i++) {
        const height = i / 10;
        const long = i % 2 === 0;
        c.lineWidth = long ? Math.max(2, h * 0.008) : Math.max(1, h * 0.004);
        c.beginPath();
        c.moveTo(0, y(height));
        c.lineTo(w * (long ? 0.34 : 0.2), y(height));
        c.stroke();
        if (long) {
          c.font = `800 ${h * 0.078}px ${BODY}`;
          c.fillText(height.toFixed(1), w * 0.95, y(height) + h * 0.004);
        }
      }
      c.font = `700 ${h * 0.05}px ${BODY}`;
      c.textAlign = 'center';
      c.fillText('metres', w / 2, h * 0.04);
    },
    { px: 300 },
  );
  kit.colliders.push(boxCollider(RULER_X, 0.9, 0, 0.55, 1.8, 0.25));

  /* ---- the rail the speed gate slides on, with a mark under the lowest point ---- */
  const reach = SWING.gateReach + 0.2;
  kit.steel.box(reach * 2, 0.035, 0.09, 0, 0.042, RAIL_Z, STEEL);
  for (const sx of [-1, 1]) kit.steel.box(0.06, 0.1, 0.16, sx * reach, 0.07, RAIL_Z, DARK);
  kit.paint.box(0.05, 0.012, 0.3, 0, 0.03, RAIL_Z, MARK);

  /* ---- the energy board, turned a little towards the visitor ---- */
  const board = new THREE.Group();
  board.position.set(3.55, 0, -0.15);
  board.rotation.y = -0.32;
  board.updateMatrix();
  const B = board.matrix;
  const onBoard = (g: THREE.BufferGeometry) => g.applyMatrix4(B);
  const PLATE = { w: 2.0, h: 1.9, y: 1.3 };
  for (const x of [-0.8, 0.8]) kit.steel.add(onBoard(place(new THREE.BoxGeometry(0.07, PLATE.y + PLATE.h / 2 + 0.04, 0.07), x, (PLATE.y + PLATE.h / 2 + 0.04) / 2, -0.035)), DARK);
  kit.paint.add(onBoard(place(new THREE.BoxGeometry(PLATE.w + 0.1, PLATE.h + 0.1, 0.045), 0, PLATE.y, 0)), 0x26303b);
  kit.plates.add(
    PLATE.w,
    PLATE.h,
    new THREE.Vector3(0, PLATE.y, 0.026).applyMatrix4(B).toArray(),
    (c, w, h) => {
      const px = w / PLATE.w;
      const x = (metres: number) => w / 2 + metres * px;
      const y = (metres: number) => (PLATE.y + PLATE.h / 2 - metres) * px;
      const top = PLATE.y + PLATE.h / 2;
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#17384a';
      c.fillRect(0, 0, w, 0.24 * px);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${0.15 * px}px ${FONT}`;
      c.fillText('Energy stores', w / 2, y(top - 0.125));
      // scale: a line every 100 J
      c.font = `700 ${0.085 * px}px ${BODY}`;
      for (let j = 0; j <= BAR_FULL; j += 100) {
        const at = y(BAR_BASE + (j / BAR_FULL) * BAR_HEIGHT);
        c.strokeStyle = j === 0 ? '#14213a' : '#c9c3b4';
        c.lineWidth = j === 0 ? 3 : 1.5;
        c.beginPath();
        c.moveTo(x(-0.82), at);
        c.lineTo(x(0.84), at);
        c.stroke();
        c.fillStyle = '#5b6577';
        c.textAlign = 'right';
        if (j > 0) c.fillText(`${j} J`, x(0.97), at - 0.055 * px);
      }
      // what each bar stands for
      c.textAlign = 'center';
      c.font = `700 ${0.1 * px}px ${BODY}`;
      const names = [['gravitational', 'potential store'], ['kinetic', 'store'], ['to the', 'surroundings']];
      names.forEach((lines, i) => {
        c.fillStyle = `#${BAR_COLOURS[i].toString(16).padStart(6, '0')}`;
        c.fillRect(x(BAR_X[i] - BAR_WIDTH / 2), y(BAR_BASE - 0.025), BAR_WIDTH * px, 0.04 * px);
        c.fillStyle = '#14213a';
        lines.forEach((line, k) => c.fillText(line, x(BAR_X[i]), y(BAR_BASE - 0.16 - k * 0.12)));
      });
    },
    { ry: board.rotation.y, px: 260 },
  );
  kit.colliders.push(boxCollider(board.position.x, 1.1, board.position.z, PLATE.w + 0.1, 2.2, 0.3, board.rotation.y));

  /* ---- what moves: the seat with its rider, the gate, the bars ---- */
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.12 });
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number) => parts.push(tint(g.index ? g.toNonIndexed() : g, colour));
  // chains and seat
  for (const z of [-0.23, 0.23]) add(tube([0, 0, z], [0, -DROP, z], 0.009, 5), 0x9aa0a4);
  add(place(roundedBox(0.2, 0.036, 0.52, 0.014, 2), 0, -DROP - 0.018, 0), 0x1e2022);
  // the rider: a test dummy, facing the visitor's right
  add(place(roundedBox(0.19, 0.44, 0.27, 0.07, 3), -0.01, -DROP + 0.25, 0), RIDER);
  add(place(new THREE.CylinderGeometry(0.04, 0.045, 0.07, 10), 0, -DROP + 0.5, 0), DARK);
  add(place(new THREE.SphereGeometry(0.105, 14, 10), 0.005, -DROP + 0.635, 0), RIDER);
  for (const z of [-0.075, 0.075]) {
    add(place(roundedBox(0.36, 0.1, 0.1, 0.04, 2), 0.17, -DROP + 0.085, z), RIDER);
    add(place(new THREE.SphereGeometry(0.055, 8, 6), 0.34, -DROP + 0.08, z), DARK);
    add(place(roundedBox(0.09, 0.3, 0.09, 0.035, 2), 0.34, -DROP - 0.08, z), RIDER);
    add(place(roundedBox(0.17, 0.06, 0.09, 0.025, 2), 0.38, -DROP - 0.25, z), DARK);
  }
  for (const z of [-1, 1]) {
    add(place(new THREE.SphereGeometry(0.05, 8, 6), 0, -DROP + 0.41, z * 0.155), DARK);
    add(tube([0, -DROP + 0.41, z * 0.16], [0.02, -DROP + 0.56, z * 0.225], 0.034, 6), RIDER);
  }
  // the orange mark whose height is measured, on both sides of the rider
  for (const z of [-1, 1]) {
    add(place(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 16), 0, -SWING.length, z * 0.14, Math.PI / 2), 0xffffff);
    add(place(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 16), 0, -SWING.length, z * 0.142, Math.PI / 2), MARK);
  }
  const swing = new THREE.Mesh(merge(parts), material);
  swing.castShadow = true;
  const pivot = new THREE.Group();
  pivot.position.set(0, H, 0);
  pivot.add(swing);
  // an unseen box round the rider: where a press takes hold
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grip = new THREE.Mesh(place(new THREE.BoxGeometry(0.75, 1.0, 0.6), 0.12, -DROP + 0.22, 0), unseen);
  pivot.add(grip);
  const zone = new THREE.Mesh(place(new THREE.BoxGeometry(3.7, 1.3, 0.5), 0, lowest + 0.6, 0), unseen);
  const riderTag = new THREE.Object3D();
  riderTag.position.set(0, -DROP + 0.78, 0);
  pivot.add(riderTag);

  const gateParts: THREE.BufferGeometry[] = [];
  const gadd = (g: THREE.BufferGeometry, colour: number) => gateParts.push(tint(g.index ? g.toNonIndexed() : g, colour));
  gadd(place(roundedBox(0.28, 0.25, 0.24, 0.04, 2), 0, 0.185, 0), 0x39414c);
  // its eye looks back at the swing, and a knob on top to take hold of
  gadd(place(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), 0, 0.22, -0.125, Math.PI / 2), 0xe0453a);
  gadd(place(new THREE.CylinderGeometry(0.02, 0.02, 0.06, 8), 0, 0.33, 0), STEEL);
  gadd(place(new THREE.SphereGeometry(0.06, 12, 8), 0, 0.39, 0), 0xe2a51f);
  const gate = new THREE.Mesh(merge(gateParts), material);
  gate.position.set(SWING.gateStart, 0, RAIL_Z);
  const gateTag = new THREE.Object3D();
  gateTag.position.set(0, 0.5, 0);
  gate.add(gateTag);

  const barMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
  const barGeometry = place(new THREE.BoxGeometry(BAR_WIDTH, 1, 0.03), 0, 0.5, 0);
  const bars = new THREE.InstancedMesh(barGeometry, barMaterial, 3);
  bars.frustumCulled = false;
  bars.visible = false;
  const colour = new THREE.Color();
  BAR_COLOURS.forEach((hex, i) => bars.setColorAt(i, colour.setHex(hex)));
  const barTags = BAR_X.map((x) => {
    const o = new THREE.Object3D();
    o.position.set(x, BAR_BASE, 0.05);
    board.add(o);
    return o;
  });
  board.add(bars);
  object.add(pivot, gate, board, zone);

  const m = new THREE.Matrix4();
  const rig: SwingRig = {
    root: object,
    grip,
    zone,
    gate,
    pivotHeight: H,
    railZ: RAIL_Z,
    rulerX: RULER_X,
    busy: false,
    setAngle(angle) {
      pivot.rotation.z = angle;
    },
    setGate(x) {
      gate.position.x = x;
    },
    setBars(joules) {
      bars.visible = joules !== null;
      if (!joules) return;
      joules.forEach((j, i) => {
        const height = Math.max(0.004, (Math.min(j, BAR_FULL * 1.05) / BAR_FULL) * BAR_HEIGHT);
        bars.setMatrixAt(i, m.makeScale(1, height, 1).setPosition(BAR_X[i], BAR_BASE, 0.045));
        barTags[i].position.y = BAR_BASE + height + 0.03;
      });
      bars.instanceMatrix.needsUpdate = true;
    },
    tags: { rider: riderTag, gate: gateTag, bars: barTags },
    setHighlight(on) {
      material.emissive.setHex(on ? 0x2a1c00 : 0x000000);
    },
  };
  rig.setBars([0, 0, 0]);
  rig.setBars(null);

  return {
    object,
    rig,
    shot: { position: [0.5, 2.7, 7.5], target: [0.5, 1.36, 0], fov: 40 },
    update(_dt, t) {
      // left alone, the swing moves a little in the breeze
      if (!rig.busy) pivot.rotation.z = kit.ctx.reducedMotion ? 0 : 0.05 * Math.sin(t * 2.2);
    },
    dispose() {
      material.dispose();
      unseen.dispose();
      barMaterial.dispose();
      barGeometry.dispose();
      swing.geometry.dispose();
      gate.geometry.dispose();
      grip.geometry.dispose();
      zone.geometry.dispose();
    },
  };
}
