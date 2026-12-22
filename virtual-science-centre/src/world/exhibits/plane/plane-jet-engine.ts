// The thrust stand: a half model of a jet, seen from the side against a board of sky, with a throttle lever
// on a quadrant beside it and a screen for the speed-time graph. Arrows, the wind and the exhaust are drawn
// by the station while it runs.
// Built around its own origin on the hangar floor: the visitor stands on the +z side, the jet's nose points +x.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface JetEngineRig {
  /** the exhibit itself: arrows, wind and the graph's trace are placed in its space */
  root: THREE.Object3D;
  /** the throttle lever */
  lever: THREE.Object3D;
  /** the lever's pivot, its axis (towards the visitor) and the direction of the lever when upright, in world space */
  leverAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** how far the lever swings either side of upright, in radians */
  leverSwing: number;
  /** 0 = right back (no thrust), 1 = right forward (full thrust) */
  setLever(fraction: number): void;
  /** places on the model, in the exhibit's space: the engine's intake and nozzle, and where the drag arrow starts */
  intake: THREE.Vector3;
  nozzle: THREE.Vector3;
  dragFrom: THREE.Vector3;
  /** the air's space round the model: min x, max x, min y, max y, min z, max z */
  air: [number, number, number, number, number, number];
  /** the graph's plotting area in the exhibit's space: left, right, bottom, top and the z of its face */
  graph: { x0: number; x1: number; y0: number; y1: number; z: number; minutes: number; top: number };
  /** places for tags */
  tags: { thrust: THREE.Object3D; drag: THREE.Object3D; air: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const BOARD_Z = -0.1;
/** middle of the model */
const M = { x: -0.45, y: 1.5 };
const ENGINE = { x: M.x + 0.14, y: M.y - 0.21, z: 0.44, r: 0.1, length: 0.42 };
const PIVOT = { x: 1.62, y: 1.0, z: 0.5 };
const SWING = THREE.MathUtils.degToRad(48);
const GRAPH = { x0: 0.5, x1: 1.98, y0: 2.08, y1: 2.56, minutes: 30, top: 300 };

/** A flat swept panel (a wing, the tailplane, the fin) from four corners in a plane, given a thickness. */
function panel(corners: [number, number][], thick: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  corners.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2);
}

export function build(kit: ExhibitKit): Exhibit<JetEngineRig> {
  const object = new THREE.Group();

  /* ---- the stand ---- */
  kit.paint.box(4.5, 0.82, 1.0, 0, 0.41, 0.22, 0x1f5f77);
  kit.timber.box(4.6, 0.05, 1.1, 0, 0.845, 0.22, 0xc9a877);
  kit.paint.box(4.5, 1.95, 0.08, 0, 0.87 + 0.975, BOARD_Z - 0.045, 0x59626d);
  kit.steel.box(0.08, 2.82, 0.08, -2.2, 1.41, BOARD_Z - 0.13, 0x8d98a4);
  kit.steel.box(0.08, 2.82, 0.08, 2.2, 1.41, BOARD_Z - 0.13, 0x8d98a4);
  // the model's post
  kit.steel.cyl(0.035, 0.045, 0.5, M.x - 0.15, 0.87, 0.02, 0x8d98a4, 10);
  // the quadrant the lever swings across
  kit.paint.box(0.96, 0.76, 0.16, PIVOT.x, 1.25, PIVOT.z - 0.12, 0x2a2f38);
  kit.steel.add(place(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14), PIVOT.x, PIVOT.y, PIVOT.z - 0.02, Math.PI / 2), 0x8d98a4);
  kit.colliders.push(boxCollider(0, 1.4, 0.28, 4.7, 2.85, 1.3));

  /* ---- printed plates ---- */
  // the sky behind the model
  kit.plates.add(
    4.42,
    1.86,
    [0, 0.87 + 0.975, BOARD_Z],
    (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#184a86');
      sky.addColorStop(0.7, '#5d9ed6');
      sky.addColorStop(1, '#a9cfee');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.062}px ${FONT}`;
      c.textBaseline = 'middle';
      c.fillText('THRUST AND DRAG', w * 0.035, h * 0.09);
      c.font = `600 ${h * 0.04}px ${BODY}`;
      c.fillStyle = '#dcecf8';
      c.fillText('Push the throttle. Watch the forces and the speed.', w * 0.035, h * 0.165);
    },
    { px: 130 },
  );
  // the graph's paper: axes and scales; the station draws the trace
  const gw = 1.9;
  const gh = 0.78;
  const gx = 1.2;
  const gy = 2.3;
  kit.plates.add(
    gw,
    gh,
    [gx, gy, BOARD_Z + 0.006],
    (c, w, h) => {
      const X = (x: number) => ((x - (gx - gw / 2)) / gw) * w;
      const Y = (y: number) => (1 - (y - (gy - gh / 2)) / gh) * h;
      c.fillStyle = '#fbfaf5';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d5dae2';
      c.lineWidth = Math.max(1, h * 0.006);
      c.fillStyle = '#14213a';
      c.font = `600 ${h * 0.075}px ${BODY}`;
      c.textBaseline = 'middle';
      c.textAlign = 'right';
      for (let v = 0; v <= GRAPH.top; v += 100) {
        const y = Y(GRAPH.y0 + (v / GRAPH.top) * (GRAPH.y1 - GRAPH.y0));
        c.beginPath();
        c.moveTo(X(GRAPH.x0), y);
        c.lineTo(X(GRAPH.x1), y);
        c.stroke();
        c.fillText(String(v), X(GRAPH.x0) - w * 0.012, y);
      }
      c.textAlign = 'center';
      for (let t = 0; t <= GRAPH.minutes; t += 10) {
        const x = X(GRAPH.x0 + (t / GRAPH.minutes) * (GRAPH.x1 - GRAPH.x0));
        c.beginPath();
        c.moveTo(x, Y(GRAPH.y0));
        c.lineTo(x, Y(GRAPH.y1));
        c.stroke();
        c.fillText(String(t), x, Y(GRAPH.y0) + h * 0.07);
      }
      // the cruising speed to find
      c.strokeStyle = '#b5451b';
      c.setLineDash([h * 0.03, h * 0.025]);
      c.lineWidth = Math.max(1.5, h * 0.009);
      const yc = Y(GRAPH.y0 + (250 / GRAPH.top) * (GRAPH.y1 - GRAPH.y0));
      c.beginPath();
      c.moveTo(X(GRAPH.x0), yc);
      c.lineTo(X(GRAPH.x1), yc);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = '#14213a';
      c.lineWidth = Math.max(2, h * 0.012);
      c.beginPath();
      c.moveTo(X(GRAPH.x0), Y(GRAPH.y1));
      c.lineTo(X(GRAPH.x0), Y(GRAPH.y0));
      c.lineTo(X(GRAPH.x1), Y(GRAPH.y0));
      c.stroke();
      c.font = `700 ${h * 0.08}px ${BODY}`;
      c.textAlign = 'left';
      c.fillText('speed / m/s', w * 0.012, h * 0.075);
      c.textAlign = 'right';
      c.fillText('time / min', w * 0.985, h * 0.945);
      c.fillStyle = '#b5451b';
      c.fillText('cruise: 250 m/s', X(GRAPH.x1) - w * 0.01, yc - h * 0.06);
    },
    { px: 300 },
  );
  // the quadrant's scale
  kit.plates.add(
    0.94,
    0.74,
    [PIVOT.x, 1.25, PIVOT.z - 0.036],
    (c, w, h) => {
      c.fillStyle = '#2a2f38';
      c.fillRect(0, 0, w, h);
      const px = w / 0.94;
      const cx = w / 2;
      const cy = h - (PIVOT.y - 0.88) * px;
      c.strokeStyle = '#ffffff';
      c.fillStyle = '#ffffff';
      c.lineWidth = px * 0.008;
      c.beginPath();
      c.arc(cx, cy, 0.4 * px, -Math.PI / 2 - SWING, -Math.PI / 2 + SWING);
      c.stroke();
      c.font = `700 ${px * 0.05}px ${BODY}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let kN = 0; kN <= 50; kN += 10) {
        const a = -SWING + (kN / 50) * SWING * 2;
        const sx = Math.sin(a);
        const sy = -Math.cos(a);
        c.beginPath();
        c.moveTo(cx + sx * 0.4 * px, cy + sy * 0.4 * px);
        c.lineTo(cx + sx * 0.44 * px, cy + sy * 0.44 * px);
        c.stroke();
        c.fillText(String(kN), cx + sx * 0.49 * px, cy + sy * 0.49 * px);
      }
      c.font = `800 ${px * 0.05}px ${FONT}`;
      c.fillStyle = '#ffc21a';
      c.fillText('THROTTLE', cx, h * 0.945);
      c.font = `600 ${px * 0.036}px ${BODY}`;
      c.fillStyle = '#cfd6de';
      c.fillText('thrust / kN', cx, cy - 0.2 * px);
    },
    { px: 380 },
  );
  kit.plates.add(
    1.7,
    0.3,
    [0, 0.5, 0.722],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.34}px ${FONT}`;
      c.fillText('The thrust stand', w / 2, h * 0.36);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      c.fillText('Find the thrust for a steady cruise', w / 2, h * 0.76);
    },
    { px: 300 },
  );

  /* ---- the model: one mesh, so it keeps its own clean paint ---- */
  const WHITE = 0xf3f5f8;
  const TEAL = 0x1c7f9c;
  const DARK = 0x27313d;
  const body = new THREE.LatheGeometry(
    [
      [0.0, -1.2],
      [0.035, -1.17],
      [0.075, -1.0],
      [0.13, -0.6],
      [0.16, -0.2],
      [0.16, 0.72],
      [0.145, 0.92],
      [0.1, 1.08],
      [0.04, 1.18],
      [0.0, 1.2],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    20,
  ).rotateZ(-Math.PI / 2);
  const parts: THREE.BufferGeometry[] = [
    tint(body, WHITE),
    // the row of windows and the flight deck's glass
    tint(place(new THREE.BoxGeometry(1.5, 0.028, 0.326), 0.05, 0.035, 0), DARK),
    tint(place(new THREE.BoxGeometry(0.13, 0.05, 0.24), 0.97, 0.06, 0), DARK),
    // the near wing, swept back, the tailplane and the fin
    tint(place(panel([[0.22, 0.12], [-0.3, 0.12], [-0.62, 0.92], [-0.42, 0.92]], 0.035).rotateX(Math.PI / 2), 0, -0.07, 0), WHITE),
    tint(place(panel([[-0.78, 0.08], [-1.08, 0.08], [-1.2, 0.42], [-1.06, 0.42]], 0.025).rotateX(Math.PI / 2), 0, 0.04, 0), WHITE),
    tint(place(panel([[-0.68, 0.1], [-1.12, 0.1], [-1.24, 0.56], [-1.02, 0.56]], 0.03), 0, 0, 0), TEAL),
    // the engine under the wing, on its pylon
    tint(place(new THREE.CylinderGeometry(ENGINE.r * 0.8, ENGINE.r, ENGINE.length, 18).rotateZ(Math.PI / 2), ENGINE.x - M.x, ENGINE.y - M.y, ENGINE.z), 0xdfe4ea),
    tint(place(new THREE.CylinderGeometry(ENGINE.r * 1.04, ENGINE.r * 1.04, 0.05, 18).rotateZ(Math.PI / 2), ENGINE.x - M.x + ENGINE.length / 2, ENGINE.y - M.y, ENGINE.z), DARK),
    tint(place(new THREE.ConeGeometry(ENGINE.r * 0.55, 0.16, 14).rotateZ(Math.PI / 2), ENGINE.x - M.x - ENGINE.length / 2 - 0.05, ENGINE.y - M.y, ENGINE.z), 0x8d98a4),
    tint(place(new THREE.BoxGeometry(0.26, 0.1, 0.03), ENGINE.x - M.x - 0.04, ENGINE.y - M.y + 0.11, ENGINE.z), WHITE),
  ];
  const modelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 });
  const model = new THREE.Mesh(merge(parts), modelMat);
  model.position.set(M.x, M.y, 0.02);
  object.add(model);

  /* ---- the throttle lever ---- */
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, emissive: 0x000000 });
  const lever = new THREE.Mesh(
    merge([
      tint(place(new THREE.BoxGeometry(0.05, 0.44, 0.03), 0, 0.22, 0), 0xcfd6de),
      tint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 16).rotateZ(Math.PI / 2), 0, 0.47, 0.02), 0xffc21a),
      tint(place(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16).rotateX(Math.PI / 2), 0, 0, 0), 0x2a2f38),
    ]),
    leverMat,
  );
  lever.position.set(PIVOT.x, PIVOT.y, PIVOT.z);
  const pivot = new THREE.Object3D();
  pivot.position.copy(lever.position);
  object.add(lever, pivot);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const m = new THREE.Matrix4();
  const rig: JetEngineRig = {
    root: object,
    lever,
    leverAxis(centre, axis, zero) {
      pivot.updateWorldMatrix(true, false);
      m.copy(pivot.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 1).normalize();
    },
    leverSwing: SWING,
    setLever(fraction) {
      // forward is towards the jet's nose: clockwise as the visitor sees it
      lever.rotation.z = SWING - Math.max(0, Math.min(1, fraction)) * SWING * 2;
    },
    intake: new THREE.Vector3(ENGINE.x + ENGINE.length / 2 + 0.03, ENGINE.y, ENGINE.z),
    nozzle: new THREE.Vector3(ENGINE.x - ENGINE.length / 2 - 0.12, ENGINE.y, ENGINE.z),
    dragFrom: new THREE.Vector3(M.x + 0.2, M.y + 0.27, 0.1),
    air: [-2.15, 1.25, 0.95, 1.98, 0.0, 0.8],
    graph: { ...GRAPH, z: BOARD_Z + 0.012 },
    tags: {
      thrust: tag(ENGINE.x + 0.78, ENGINE.y - 0.34, ENGINE.z),
      air: tag(ENGINE.x - 0.9, ENGINE.y - 0.34, ENGINE.z),
      drag: tag(M.x - 0.3, M.y + 0.47, 0.1),
    },
    setHighlight(on) {
      leverMat.emissive.setHex(on ? 0x3a2c00 : 0x000000);
    },
  };
  rig.setLever(0.2);

  return {
    object,
    rig,
    // the dock covers the foot of the screen, so the shot aims above the middle of the stand
    shot: { position: [0, 1.9, 5.3], target: [0, 1.95, 0.1], fov: 46 },
    dispose() {
      model.geometry.dispose();
      modelMat.dispose();
      lever.geometry.dispose();
      leverMat.dispose();
    },
  };
}
