// The window with the tiny hole: a large cutaway of a cabin window seen edge on. From left to right: the
// outside air (a chamber the pump empties), the outer pane, the air gap, the middle pane with its bleed hole,
// the thin inner pane and the cabin. A hand wheel works the pump and a stopper fits the hole.
// Built around its own origin against the cabin wall: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

/** A box in the exhibit's own space: [minX, maxX, minY, maxY, minZ, maxZ]. */
export type Chamber = [number, number, number, number, number, number];

export interface WindowHoleRig {
  /** the exhibit itself: arrows and particles are placed in its space */
  root: THREE.Object3D;
  /** the pump's hand wheel, and the stopper in the bleed hole */
  wheel: THREE.Object3D;
  stopper: THREE.Object3D;
  /** the middle of the wheel, its axis (towards the visitor) and the direction of angle zero, in world space */
  wheelAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** the line the stopper slides along, in world space: where it sits when it is in the hole, and the way it pulls out */
  stopperLine(origin: THREE.Vector3, direction: THREE.Vector3): void;
  /** how far the stopper pulls out, in metres */
  stopperTravel: number;
  /** turn the wheel; radians, anticlockwise seen from the front */
  setWheel(angle: number): void;
  /** 0 = in the hole, 1 = pulled right out */
  setStopper(out: number): void;
  /** the altimeter's needle: 0 at the ground, 1 at 11 000 m */
  setNeedle(fraction: number): void;
  /** the spaces the air's particles move in */
  chambers: { outside: Chamber; gap: Chamber; inner: Chamber; cabin: Chamber };
  /** middles of the visitor's side of the outer and the middle pane, in the exhibit's space */
  panes: { outer: THREE.Vector3; middle: THREE.Vector3 };
  /** places for pressure tags */
  tags: { outside: THREE.Object3D; gap: THREE.Object3D; cabin: THREE.Object3D; hole: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const FRAME = 0x59626d;
const ACRYLIC = 0x9fd3e0;
const SEAL = 0x23272d;
const ZC = 0.15; // middle of the display's depth
const WHEEL = { x: -1.5, y: 1.3, z: 0.2 };
const HOLE_Y = 1.06;
const TRAVEL = 0.2;

export function build(kit: ExhibitKit): Exhibit<WindowHoleRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.1, 0.86, 0.62, -0.15, 0.43, 0, 0x1f5f77);
  kit.timber.box(3.2, 0.05, 0.7, -0.15, 0.885, 0, 0xc9a877);
  kit.paint.box(2.42, 1.14, 0.04, 0, 1.49, -0.06, 0xf3f1ea);
  kit.paint.box(2.42, 0.06, 0.42, 0, 0.94, ZC, FRAME);
  kit.paint.box(2.42, 0.05, 0.42, 0, 1.985, ZC, FRAME);
  kit.paint.box(0.05, 1.0, 0.42, -1.185, 1.46, ZC, FRAME);
  // the three panes, edge on. The middle one is in two pieces: the slot between them is the bleed hole
  kit.paint.box(0.07, 0.99, 0.38, -0.35, 1.465, ZC, ACRYLIC);
  kit.paint.box(0.05, 0.87, 0.38, 0.055, 1.525, ZC, ACRYLIC);
  kit.paint.box(0.05, 0.06, 0.38, 0.055, 1.0, ZC, ACRYLIC);
  kit.paint.box(0.02, 0.7, 0.38, 0.4, 1.49, ZC, 0xc5e4ec);
  for (const x of [-0.35, 0.055]) {
    kit.paint.box(0.14, 0.035, 0.4, x, 0.985, ZC, SEAL);
    kit.paint.box(0.14, 0.035, 0.4, x, 1.945, ZC, SEAL);
  }
  // the pump, with its pipe into the outside chamber
  kit.paint.box(0.4, 1.06, 0.3, WHEEL.x, 1.44, 0.02, FRAME);
  kit.steel.beam([WHEEL.x + 0.2, 1.72, 0.08], [-1.2, 1.72, 0.08], 0.06, 0x9aa6b2);
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 12), WHEEL.x, WHEEL.y, WHEEL.z - 0.01, Math.PI / 2), 0x9aa6b2);
  kit.colliders.push(boxCollider(-0.15, 1.0, 0.03, 3.3, 2.0, 0.74));

  /* ---- printed plates ---- */
  const caption = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string) => {
    c.fillStyle = colour;
    c.font = `700 ${size}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y);
  };
  // the backdrop: thin cold sky outside, the warm cabin inside
  kit.plates.add(
    2.36,
    1.0,
    [0, 1.47, -0.037],
    (c, w, h) => {
      const at = (x: number) => ((x + 1.18) / 2.36) * w;
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#123f73');
      sky.addColorStop(1, '#79b6e2');
      c.fillStyle = sky;
      c.fillRect(0, 0, at(-0.35), h);
      c.fillStyle = '#e3ebf1';
      c.fillRect(at(-0.35), 0, at(0.055) - at(-0.35), h);
      c.fillStyle = '#f1e9d8';
      c.fillRect(at(0.055), 0, w - at(0.055), h);
      caption(c, 'OUTSIDE AIR', at(-0.78), h * 0.92, h * 0.07, '#ffffff');
      caption(c, 'AIR GAP', at(-0.145), h * 0.92, h * 0.058, '#14213a');
      caption(c, 'CABIN', at(0.8), h * 0.92, h * 0.07, '#14213a');
    },
    { px: 300 },
  );
  kit.plates.add(
    1.3,
    0.075,
    [0.02, 0.94, 0.362],
    (c, w, h) => {
      c.fillStyle = '#2a2f38';
      c.fillRect(0, 0, w, h);
      const at = (x: number) => ((x - 0.02 + 0.65) / 1.3) * w;
      caption(c, 'Outer pane', at(-0.35), h * 0.54, h * 0.6, '#ffffff');
      caption(c, 'Middle pane', at(0.055), h * 0.54, h * 0.6, '#ffffff');
      caption(c, 'Inner pane', at(0.44), h * 0.54, h * 0.6, '#ffffff');
    },
    { px: 560 },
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
      c.font = `800 ${h * 0.4}px ${FONT}`;
      c.fillText('The hole in the window', w / 2, h * 0.36);
      c.font = `600 ${h * 0.2}px ${BODY}`;
      c.fillStyle = '#bfe6f0';
      c.fillText('Pump the outside air away and watch the panes', w / 2, h * 0.76);
    },
    { px: 300 },
  );
  // the altimeter's face: 0 to 11 thousand metres round three quarters of a circle
  const DIAL = { x: WHEEL.x, y: 1.78, z: 0.172, size: 0.32 };
  kit.plates.add(DIAL.size, DIAL.size, [DIAL.x, DIAL.y, DIAL.z], (c, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.47;
    c.fillStyle = '#f4f1e8';
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.lineWidth = Math.max(2, w * 0.016);
    c.font = `700 ${w * 0.12}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i <= 11; i++) {
      const a = ((-135 + (i * 270) / 11) * Math.PI) / 180;
      const sx = Math.sin(a);
      const sy = -Math.cos(a);
      c.beginPath();
      c.moveTo(cx + sx * r * 0.96, cy + sy * r * 0.96);
      c.lineTo(cx + sx * r * 0.82, cy + sy * r * 0.82);
      c.stroke();
      if (i % 2 === 0 || i === 11) c.fillText(String(i), cx + sx * r * 0.64, cy + sy * r * 0.64);
    }
    c.font = `700 ${w * 0.085}px ${BODY}`;
    c.fillText('km', cx, cy + r * 0.62);
  });

  /* ---- the hand wheel ---- */
  const wheelParts: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(0.19, 0.022, 10, 28), 0xe2a51f), tint(place(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 14), 0, 0, 0, Math.PI / 2), 0x2a2f38)];
  for (let i = 0; i < 3; i++) wheelParts.push(tint(place(new THREE.BoxGeometry(0.03, 0.36, 0.02), 0, 0, 0, 0, 0, (i * Math.PI) / 3), 0xe2a51f));
  wheelParts.push(tint(place(new THREE.CylinderGeometry(0.03, 0.03, 0.11, 12), 0, 0.19, 0.06, Math.PI / 2), 0x2a2f38));
  const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, emissive: 0x000000 });
  const wheel = new THREE.Mesh(merge(wheelParts), wheelMat);
  wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z + 0.03);
  const axle = new THREE.Object3D();
  axle.position.copy(wheel.position);
  object.add(wheel, axle);

  /* ---- the stopper ---- */
  const stopperMat = new THREE.MeshStandardMaterial({ color: 0xd3452f, roughness: 0.45, emissive: 0x000000 });
  const stopper = new THREE.Mesh(
    merge([
      place(new THREE.CylinderGeometry(0.03, 0.022, 0.07, 14), 0, 0, 0, 0, 0, -Math.PI / 2),
      place(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8), 0.095, 0, 0, 0, 0, Math.PI / 2),
      place(new THREE.SphereGeometry(0.05, 16, 12), 0.18, 0, 0),
    ]),
    stopperMat,
  );
  const stopperHome = new THREE.Vector3(0.055, HOLE_Y, ZC + 0.11);
  stopper.position.copy(stopperHome);
  const slide = new THREE.Object3D();
  slide.position.copy(stopperHome);
  object.add(stopper, slide);

  /* ---- the altimeter's needle ---- */
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xc0392b, toneMapped: false });
  const needle = new THREE.Mesh(place(new THREE.BoxGeometry(0.012, 0.13, 0.004), 0, 0.05, 0), needleMat);
  needle.position.set(DIAL.x, DIAL.y, DIAL.z + 0.008);
  needle.rotation.z = (Math.PI * 3) / 4;
  object.add(needle);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const m = new THREE.Matrix4();
  const z0 = -0.03;
  const z1 = 0.33;
  const rig: WindowHoleRig = {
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
      direction.setFromMatrixColumn(m, 0).normalize();
    },
    stopperTravel: TRAVEL,
    setWheel(angle) {
      wheel.rotation.z = angle;
    },
    setStopper(out) {
      stopper.position.x = stopperHome.x + Math.max(0, Math.min(1, out)) * TRAVEL;
    },
    setNeedle(fraction) {
      needle.rotation.z = (Math.PI * 3) / 4 - Math.max(0, Math.min(1, fraction)) * ((Math.PI * 3) / 2);
    },
    chambers: {
      outside: [-1.15, -0.39, 0.98, 1.95, z0, z1],
      gap: [-0.31, 0.025, 0.98, 1.95, z0, z1],
      inner: [0.085, 0.385, 0.98, 1.95, z0, z1],
      cabin: [0.415, 1.2, 0.98, 1.95, z0, z1],
    },
    panes: { outer: new THREE.Vector3(-0.35, 1.5, ZC + 0.2), middle: new THREE.Vector3(0.055, 1.5, ZC + 0.2) },
    tags: { outside: tag(-0.78, 1.93, ZC), gap: tag(-0.145, 1.93, ZC), cabin: tag(0.8, 1.93, ZC), hole: tag(0.62, 1.2, ZC) },
    setHighlight(on) {
      wheelMat.emissive.setHex(on ? 0x4a3200 : 0x000000);
      stopperMat.emissive.setHex(on ? 0x4a1208 : 0x000000);
    },
  };

  // the stopper rests out of the hole: a window's bleed hole is open
  rig.setStopper(1);

  return {
    object,
    rig,
    // the dock covers the foot of the screen, so the shot aims above the middle of the exhibit
    shot: { position: [-0.15, 1.62, 4.1], target: [-0.15, 1.47, 0.1], fov: 46 },
    dispose() {
      wheel.geometry.dispose();
      wheelMat.dispose();
      stopper.geometry.dispose();
      stopperMat.dispose();
      needle.geometry.dispose();
      needleMat.dispose();
    },
  };
}
