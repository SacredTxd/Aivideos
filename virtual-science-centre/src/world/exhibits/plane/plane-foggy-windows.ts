// The misting window: a large cabin window seen from the cabin side, with sky behind it. A chiller blows
// cold air over the outside of the outer pane (a valve wheel sets how cold), a thermometer shows the pane's
// temperature, and a stopper fits the bleed hole at the foot of the middle pane.
// Built around its own origin against the cabin wall: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface FoggyRig {
  /** the exhibit itself: mist and particles are placed in its space */
  root: THREE.Object3D;
  /** the chiller's valve wheel, and the stopper in the bleed hole */
  wheel: THREE.Object3D;
  stopper: THREE.Object3D;
  /** the middle of the wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the line the stopper slides along, in world space: where it sits when it is in the hole, and the way it pulls out */
  stopperLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  stopperTravel: number;
  /** turn the wheel; radians, anticlockwise seen from the front */
  setWheel(angle: number): void;
  /** 0 = in the hole, 1 = pulled right out */
  setStopper(out: number): void;
  /** the thermometer's column, in degrees Celsius */
  setColumn(celsius: number): void;
  /** the clear part of the window in the exhibit's space: its middle, width and height, the cabin side of the outer pane and the gap side of the middle pane */
  pane: { x: number; y: number; width: number; height: number; outer: number; middle: number };
  /** the bleed hole, in the exhibit's space */
  hole: THREE.Vector3;
  /** places for tags */
  tags: { thermometer: THREE.Object3D; hole: THREE.Object3D; pane: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const FRAME = 0x59626d;
const WIN = { x: 0.38, y: 1.5, w: 1.0, h: 0.9 };
const WHEEL = { x: -1.2, y: 1.28, z: 0.2 };
const THERMO = { x: -0.62, y0: 1.02, height: 0.92, low: -60, high: 30 };
const Z_OUTER = 0.05;
const Z_MIDDLE = 0.27;
const TRAVEL = 0.18;

const yOf = (celsius: number) => THERMO.y0 + ((celsius - THERMO.low) / (THERMO.high - THERMO.low)) * THERMO.height;

export function build(kit: ExhibitKit): Exhibit<FoggyRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.1, 0.86, 0.62, -0.15, 0.43, 0, 0x1f5f77);
  kit.timber.box(3.2, 0.05, 0.7, -0.15, 0.885, 0, 0xc9a877);
  // the window's surround: a slab with a rounded opening through it
  const slab = new THREE.Shape();
  slab.moveTo(-0.62, -0.57);
  slab.lineTo(0.62, -0.57);
  slab.lineTo(0.62, 0.57);
  slab.lineTo(-0.62, 0.57);
  slab.closePath();
  const hole = new THREE.Path();
  const r = 0.2;
  const hw = WIN.w / 2;
  const hh = WIN.h / 2;
  hole.moveTo(-hw + r, -hh);
  hole.lineTo(hw - r, -hh);
  hole.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  hole.lineTo(hw, hh - r);
  hole.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  hole.lineTo(-hw + r, hh);
  hole.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  hole.lineTo(-hw, -hh + r);
  hole.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  slab.holes.push(hole);
  kit.paint.add(place(new THREE.ExtrudeGeometry(slab, { depth: 0.38, bevelEnabled: false, curveSegments: 6 }), WIN.x, WIN.y, -0.03), 0xe9e6de);
  kit.paint.box(1.24, 0.04, 0.4, WIN.x, 0.925, 0.16, FRAME);
  // the chiller: a cold-air unit with a pipe round to the outside of the window
  kit.paint.box(0.46, 1.1, 0.3, WHEEL.x, 1.46, 0.02, 0x2f6f9c);
  // the pipe runs behind the thermometer's board, so the scale stays clear
  kit.steel.beam([WHEEL.x + 0.2, 1.86, -0.035], [WIN.x - 0.6, 1.86, -0.035], 0.07, 0x9aa6b2);
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), WHEEL.x, WHEEL.y, WHEEL.z - 0.01, Math.PI / 2), 0x9aa6b2);
  // the thermometer's board and glass tube
  kit.paint.box(0.3, 1.1, 0.04, THERMO.x, 1.48, 0.02, 0xf3f1ea);
  kit.paint.add(place(new THREE.SphereGeometry(0.035, 12, 10), THERMO.x + 0.07, THERMO.y0 - 0.02, 0.06), 0xc0392b);
  // a ring round the bleed hole, at the foot of the middle pane
  const holeAt = new THREE.Vector3(WIN.x, WIN.y - hh + 0.1, Z_MIDDLE);
  kit.paint.add(place(new THREE.TorusGeometry(0.04, 0.012, 8, 18), holeAt.x, holeAt.y, holeAt.z + 0.004), 0x2a2f38);
  kit.colliders.push(boxCollider(-0.15, 1.0, 0.03, 3.3, 2.1, 0.74));

  /* ---- printed plates ---- */
  // the view: the sky at cruising height, over a floor of cloud
  kit.plates.add(
    1.12,
    1.0,
    [WIN.x, WIN.y, -0.02],
    (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0f3a73');
      sky.addColorStop(0.62, '#6aa9dd');
      sky.addColorStop(0.75, '#cfe3f3');
      sky.addColorStop(1, '#f4f8fb');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 16; i++) {
        const x = ((i * 97) % 100) / 100;
        c.beginPath();
        c.ellipse(x * w, h * (0.78 + ((i * 37) % 17) / 100), w * (0.1 + ((i * 13) % 7) / 80), h * 0.035, 0, 0, Math.PI * 2);
        c.fill();
      }
    },
    { px: 260 },
  );
  kit.plates.add(
    0.26,
    1.04,
    [THERMO.x - 0.005, 1.48, 0.042],
    (c, w, h) => {
      c.fillStyle = '#f4f1e8';
      c.fillRect(0, 0, w, h);
      const y = (t: number) => h * (1 - (yOf(t) - (1.48 - 0.52)) / 1.04);
      c.strokeStyle = '#14213a';
      c.fillStyle = '#14213a';
      c.lineWidth = Math.max(2, w * 0.02);
      c.font = `700 ${w * 0.2}px ${BODY}`;
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      for (let t = -50; t <= 20; t += 10) {
        c.beginPath();
        c.moveTo(w * 0.58, y(t));
        c.lineTo(w * 0.7, y(t));
        c.stroke();
        c.fillText(`${t < 0 ? '−' : ''}${Math.abs(t)}`, w * 0.54, y(t));
      }
      c.font = `700 ${w * 0.17}px ${BODY}`;
      c.textAlign = 'center';
      c.fillText('°C', w * 0.5, h * 0.035);
    },
    { px: 420 },
  );
  kit.plates.add(
    1.5,
    0.3,
    [-0.15, 0.5, 0.312],
    (c, w, h) => {
      c.fillStyle = '#0f4c63';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.3}px ${FONT}`;
      c.fillText('The window that stays clear', w / 2, h * 0.36);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      c.fillText('Chill the outer pane, then try the stopper', w / 2, h * 0.76);
    },
    { px: 300 },
  );
  kit.plates.add(
    0.4,
    0.09,
    [WHEEL.x, 1.9, 0.172],
    (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.7}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('CHILLER', w / 2, h * 0.55);
    },
    { px: 420 },
  );

  /* ---- the two panes: clear, so they are a mesh of their own ---- */
  const paneMat = new THREE.MeshStandardMaterial({ color: 0xcfeaf4, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false });
  const panes = new THREE.Mesh(merge([place(new THREE.PlaneGeometry(WIN.w, WIN.h), WIN.x, WIN.y, Z_OUTER), place(new THREE.PlaneGeometry(WIN.w, WIN.h), WIN.x, WIN.y, Z_MIDDLE)]), paneMat);
  panes.renderOrder = 2;
  object.add(panes);

  /* ---- the valve wheel ---- */
  const wheelParts: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(0.19, 0.022, 10, 28), 0x3d8fe0), tint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14), 0, 0, 0, Math.PI / 2), 0x2a2f38)];
  for (let i = 0; i < 3; i++) wheelParts.push(tint(place(new THREE.BoxGeometry(0.03, 0.36, 0.02), 0, 0, 0, 0, 0, (i * Math.PI) / 3), 0x3d8fe0));
  wheelParts.push(tint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.11, 12), 0, 0.19, 0.06, Math.PI / 2), 0x2a2f38));
  const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, emissive: 0x000000 });
  const wheel = new THREE.Mesh(merge(wheelParts), wheelMat);
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z + 0.03);
  const axle = new THREE.Object3D();
  axle.position.copy(wheel.position);
  object.add(wheel, axle);

  /* ---- the stopper: it pulls out towards the visitor ---- */
  const stopperMat = new THREE.MeshStandardMaterial({ color: 0xd3452f, roughness: 0.45, emissive: 0x000000 });
  const stopper = new THREE.Mesh(
    merge([
      place(new THREE.CylinderGeometry(0.034, 0.026, 0.06, 14), 0, 0, 0, Math.PI / 2),
      place(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), 0, 0, 0.07, Math.PI / 2),
      place(new THREE.SphereGeometry(0.05, 16, 12), 0, 0, 0.14),
    ]),
    stopperMat,
  );
  stopper.position.copy(holeAt);
  const slide = new THREE.Object3D();
  slide.position.copy(holeAt);
  object.add(stopper, slide);

  /* ---- the thermometer's column ---- */
  const columnMat = new THREE.MeshBasicMaterial({ color: 0xc0392b, toneMapped: false });
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.012).translate(0, 0.5, 0), columnMat);
  column.position.set(THERMO.x + 0.07, THERMO.y0 - 0.02, 0.05);
  object.add(column);
  const hot = new THREE.Color(0xc0392b);
  const cold = new THREE.Color(0x2f7fd6);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const m = new THREE.Matrix4();
  const rig: FoggyRig = {
    root: object,
    wheel,
    stopper,
    wheelAxis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      m.copy(axle.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 1).normalize();
    },
    stopperLine(origin, direction) {
      slide.updateWorldMatrix(true, false);
      m.copy(slide.matrixWorld);
      origin.setFromMatrixPosition(m);
      direction.setFromMatrixColumn(m, 2).normalize();
    },
    stopperTravel: TRAVEL,
    setWheel(angle) {
      wheel.rotation.z = angle;
    },
    setStopper(out) {
      stopper.position.z = holeAt.z + Math.max(0, Math.min(1, out)) * TRAVEL;
    },
    setColumn(celsius) {
      column.scale.y = Math.max(0.02, yOf(celsius) - (THERMO.y0 - 0.02));
      columnMat.color.copy(cold).lerp(hot, Math.max(0, Math.min(1, (celsius + 50) / 72)));
    },
    pane: { x: WIN.x, y: WIN.y, width: WIN.w, height: WIN.h, outer: Z_OUTER, middle: Z_MIDDLE },
    hole: holeAt.clone(),
    tags: { thermometer: tag(THERMO.x, 2.0, 0.05), hole: tag(WIN.x + 0.62, WIN.y - hh + 0.02, 0.3), pane: tag(WIN.x, WIN.y + hh - 0.02, 0.3) },
    setHighlight(on) {
      wheelMat.emissive.setHex(on ? 0x0a2a4a : 0x000000);
      stopperMat.emissive.setHex(on ? 0x4a1208 : 0x000000);
    },
  };
  rig.setColumn(22);

  return {
    object,
    rig,
    // the dock covers the foot of the screen, so the shot aims above the middle of the exhibit
    shot: { position: [-0.15, 1.62, 4.1], target: [-0.15, 1.47, 0.1], fov: 46 },
    dispose() {
      panes.geometry.dispose();
      paneMat.dispose();
      wheel.geometry.dispose();
      wheelMat.dispose();
      stopper.geometry.dispose();
      stopperMat.dispose();
      column.geometry.dispose();
      columnMat.dispose();
    },
  };
}
