// A bench with a clear chamber: a model rocket on a low-friction track inside it, two light gates 1.0 m
// apart, a hand-cranked vacuum pump with a pressure gauge and an air valve to its left, and a firing lever to
// its right. Built around its own origin, the visitor on the +z side; the model runs from left to right.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface ExhaustRig {
  root: THREE.Object3D;
  /** unseen shapes over the parts the visitor takes hold of: the pump's wheel, the air valve and the firing lever */
  crank: THREE.Object3D;
  valve: THREE.Object3D;
  lever: THREE.Object3D;
  /** the centre of a wheel or of the lever's pivot, the axis it turns about and the direction of angle zero, in world space */
  frame(which: 'crank' | 'valve' | 'lever', centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the pump's wheel to an angle in radians; the piston follows */
  setCrank(angle: number): void;
  /** turn the valve's wheel to an angle in radians */
  setValve(angle: number): void;
  /** the gauge: the fraction of the air left, 1 = 100 kPa */
  setGauge(air: number): void;
  /** the firing lever: 0 at rest, 1 pulled over */
  setLever(pull: number): void;
  /** move the model rocket: metres from the first light gate */
  setModel(x: number): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
const PUMP = { x: -1.62, wheel: [-1.62, 1.5, 0.12] as const, radius: 0.2 };
const GAUGE = { x: -1.16, y: 1.36, z: -0.02, radius: 0.15 };
const VALVE = { x: -1.16, y: 1.04, z: 0.13, radius: 0.085 };
/** the chamber: a clear tube lying along x, in the exhibit's own space */
export const TUBE = { x0: -0.9, x1: 1.25, y: 1.2, z: -0.02, radius: 0.22 } as const;
/** the model rocket: where its middle is when its nose is at the first gate, the height of its axis, and how far its nose and nozzle are from its middle */
export const MODEL = { x: -0.53, y: 1.11, z: -0.02, nose: 0.16, nozzle: -0.19, radius: 0.045 } as const;
/** the light gates, where the model's nose passes them */
export const GATES = [MODEL.x + MODEL.nose, MODEL.x + MODEL.nose + 1] as const;
/** places the simulation pins tags to, in the exhibit's own space */
export const PLACES = {
  gauge: [GAUGE.x, GAUGE.y + GAUGE.radius + 0.05, GAUGE.z],
  display: [1.62, TOP + 0.56, -0.3],
} as const;
const LEVER = { x: 1.62, y: TOP + 0.2, z: 0.26, length: 0.3 };
const TRACK = 1.03;
const DARK = 0x232a35;
const STEEL = 0xaeb4bc;
const BRASS = 0xc9a24a;
const RED = 0xd8402c;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
/** gauge needle, two valve spokes, two wheel spokes, wheel handle, piston rod, lever arm, lever knob */
const BOXES = 9;

export function build(kit: ExhibitKit): Exhibit<ExhaustRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(3.9, TOP - 0.06, 0.9, 0, (TOP - 0.06) / 2, 0, 0xcfcbc2);
  kit.timber.box(4.0, 0.06, 1.0, 0, TOP - 0.03, 0, 0x9a6b3f);
  kit.paint.box(4.0, 1.0, 0.08, 0, TOP + 0.5, -0.46, 0x1d2836);
  kit.paint.box(4.0, 0.07, 0.1, 0, TOP + 1.0, -0.46, ACCENT);
  kit.colliders.push(boxCollider(0, 1.0, -0.02, 4.0, 2.0, 1.0));

  /* the pump: a cylinder on a base, a column behind it and a wheel in front */
  kit.paint.box(0.38, 0.06, 0.36, PUMP.x, TOP + 0.03, -0.06, DARK);
  kit.steel.cyl(0.08, 0.08, 0.36, PUMP.x, TOP + 0.06, -0.1, BRASS, 16);
  kit.steel.box(0.07, 0.72, 0.07, PUMP.x, TOP + 0.36, -0.24, STEEL);
  kit.steel.add(place(new THREE.CylinderGeometry(0.024, 0.024, 0.4, 10), PUMP.x, PUMP.wheel[1], -0.06, Math.PI / 2), STEEL);
  kit.steel.add(place(new THREE.TorusGeometry(PUMP.radius, 0.02, 8, 30), ...PUMP.wheel), DARK);
  kit.steel.add(place(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), ...PUMP.wheel, Math.PI / 2), DARK);
  // the hose to the chamber's end, by way of the gauge and the valve
  kit.paint.beam([PUMP.x + 0.12, TOP + 0.09, -0.1], [GAUGE.x, TOP + 0.09, -0.06], 0.04, 0x30343c);
  kit.paint.beam([GAUGE.x, TOP + 0.09, -0.06], [TUBE.x0 - 0.02, TOP + 0.09, -0.06], 0.04, 0x30343c);
  kit.paint.beam([TUBE.x0 - 0.02, TOP + 0.09, -0.06], [TUBE.x0 - 0.02, TUBE.y - 0.1, -0.06], 0.04, 0x30343c);

  /* the gauge and, under it, the air valve */
  kit.steel.cyl(0.02, 0.02, GAUGE.y - TOP - GAUGE.radius + 0.02, GAUGE.x, TOP, -0.06, STEEL, 8);
  kit.paint.add(place(new THREE.CylinderGeometry(GAUGE.radius + 0.015, GAUGE.radius + 0.015, 0.07, 28), GAUGE.x, GAUGE.y, GAUGE.z - 0.04, Math.PI / 2), DARK);
  kit.plates.add(GAUGE.radius * 2, GAUGE.radius * 2, [GAUGE.x, GAUGE.y, GAUGE.z], (c, w) => {
    const r = w / 2;
    c.fillStyle = '#f6f3ea';
    c.beginPath();
    c.arc(r, r, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let k = 0; k <= 10; k++) {
      // 0 kPa at the lower left, 100 kPa at the lower right, clockwise over the top
      const a = Math.PI * 0.75 + (Math.PI * 1.5 * k) / 10;
      const long = k % 2 === 0;
      c.lineWidth = r * (long ? 0.05 : 0.025);
      c.beginPath();
      c.moveTo(r + Math.cos(a) * r * 0.92, r + Math.sin(a) * r * 0.92);
      c.lineTo(r + Math.cos(a) * r * (long ? 0.74 : 0.82), r + Math.sin(a) * r * (long ? 0.74 : 0.82));
      c.stroke();
      if (long) {
        c.font = `800 ${r * 0.2}px ${BODY}`;
        c.fillText(String(k * 10), r + Math.cos(a) * r * 0.56, r + Math.sin(a) * r * 0.56);
      }
    }
    c.font = `800 ${r * 0.22}px ${FONT}`;
    c.fillText('kPa', r, r * 1.62);
  }, { px: 420 });
  kit.steel.add(place(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), VALVE.x, VALVE.y, VALVE.z - 0.1, Math.PI / 2), STEEL);
  kit.steel.add(place(new THREE.TorusGeometry(VALVE.radius, 0.014, 8, 22), VALVE.x, VALVE.y, VALVE.z), RED);

  /* the chamber: a clear tube between two end caps on cradles, with the track and the light gates inside */
  const length = TUBE.x1 - TUBE.x0;
  const mid = (TUBE.x0 + TUBE.x1) / 2;
  for (const x of [TUBE.x0, TUBE.x1]) {
    kit.paint.add(place(new THREE.CylinderGeometry(TUBE.radius + 0.03, TUBE.radius + 0.03, 0.06, 28), x, TUBE.y, TUBE.z, 0, 0, Math.PI / 2), DARK);
    kit.paint.box(0.12, TUBE.y - TUBE.radius - TOP + 0.03, 0.42, x, TOP + (TUBE.y - TUBE.radius - TOP + 0.03) / 2, TUBE.z, 0x3a4150);
  }
  // the tube is clear glass of its own: the campus's window glass mirrors the sky and would hide the model
  const tubeGeo = place(new THREE.CylinderGeometry(TUBE.radius, TUBE.radius, length, 30, 1, true), mid, TUBE.y, TUBE.z, 0, 0, Math.PI / 2);
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  tube.name = 'chamber';
  tube.renderOrder = 3;
  object.add(tube);
  kit.steel.box(length - 0.1, 0.02, 0.07, mid, TRACK, TUBE.z, STEEL);
  for (let k = 0; k < 5; k++) kit.steel.box(0.03, TRACK - (TUBE.y - TUBE.radius) - 0.005, 0.03, TUBE.x0 + 0.2 + (k * (length - 0.4)) / 4, (TRACK + TUBE.y - TUBE.radius) / 2 - 0.005, TUBE.z, 0x7d848d);
  // the brake strip that stops the model after the second gate
  kit.paint.box(0.5, 0.012, 0.05, GATES[1] + 0.12, TRACK + 0.016, TUBE.z, 0x8a3b24);
  GATES.forEach((x) => {
    for (const s of [-1, 1]) kit.paint.box(0.022, 0.3, 0.022, x, TRACK + 0.13, TUBE.z + s * 0.1, DARK);
    kit.paint.box(0.03, 0.03, 0.23, x, TRACK + 0.29, TUBE.z, ACCENT);
  });
  // a scale on the board behind: the gates are 1.0 m apart
  kit.plates.add(1.24, 0.13, [(GATES[0] + GATES[1]) / 2, TOP + 0.84, -0.415], (c, w, h) => {
    c.fillStyle = '#f6f3ea';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.strokeStyle = '#14213a';
    c.textBaseline = 'middle';
    const x0 = (0.12 / 1.24) * w;
    const x1 = w - x0;
    for (let k = 0; k <= 10; k++) {
      const x = x0 + ((x1 - x0) * k) / 10;
      c.lineWidth = h * (k % 5 === 0 ? 0.05 : 0.03);
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h * (k % 5 === 0 ? 0.42 : 0.26));
      c.stroke();
    }
    c.font = `800 ${h * 0.4}px ${BODY}`;
    c.textAlign = 'left';
    c.fillText('0', x0 + h * 0.08, h * 0.72);
    c.textAlign = 'center';
    c.fillText('Light gates 1.0 m apart', w / 2, h * 0.72);
    c.textAlign = 'right';
    c.fillText('1.0 m', x1 - h * 0.08, h * 0.72);
  }, { px: 420 });

  /* the firing box and its lever, wired to the track */
  kit.paint.box(0.46, 0.2, 0.34, LEVER.x, TOP + 0.1, 0.14, 0x2f3b4c);
  kit.plates.add(0.4, 0.13, [LEVER.x, TOP + 0.095, 0.312], (c, w, h) => {
    c.fillStyle = '#e8eef6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.5}px ${FONT}`;
    c.fillText('FIRE', w / 2, h / 2);
  }, { px: 520 });
  kit.paint.beam([LEVER.x - 0.2, TOP + 0.04, 0.0], [TUBE.x1 + 0.02, TOP + 0.04, -0.02], 0.03, 0x30343c);
  kit.steel.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12), LEVER.x, LEVER.y, LEVER.z, Math.PI / 2), STEEL);
  // the timer's display on the board above the firing box
  kit.paint.box(0.66, 0.36, 0.05, LEVER.x, TOP + 0.7, -0.4, 0x0f151d);
  kit.plates.add(0.6, 0.085, [LEVER.x, TOP + 0.82, -0.372], (c, w, h) => {
    c.fillStyle = '#9fb4c8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.62}px ${BODY}`;
    c.fillText('TIME BETWEEN THE GATES', w / 2, h / 2);
  }, { px: 520 });

  /* ---- the model rocket: one mesh that slides along the track ---- */
  const turn = -Math.PI / 2; // a cylinder's +y end points along +x, the way the model flies
  const modelGeo = merge([
    tint(place(new THREE.CylinderGeometry(MODEL.radius, MODEL.radius, 0.2, 18), -0.04, 0, 0, 0, 0, turn), 0xf2f2ee),
    tint(place(new THREE.ConeGeometry(MODEL.radius, 0.1, 18), 0.11, 0, 0, 0, 0, turn), ACCENT),
    tint(place(new THREE.CylinderGeometry(MODEL.radius + 0.002, MODEL.radius + 0.002, 0.03, 18), 0.0, 0, 0, 0, 0, turn), ACCENT),
    tint(place(new THREE.CylinderGeometry(0.018, 0.034, 0.05, 14), -0.165, 0, 0, 0, 0, turn), 0x30343c),
    tint(place(new THREE.BoxGeometry(0.07, 0.05, 0.006), -0.11, 0.06, 0), ACCENT),
    tint(place(new THREE.BoxGeometry(0.07, 0.006, 0.05), -0.11, 0, 0.06), ACCENT),
    tint(place(new THREE.BoxGeometry(0.07, 0.006, 0.05), -0.11, 0, -0.06), ACCENT),
    tint(place(new THREE.BoxGeometry(0.18, 0.022, 0.06), -0.03, -0.055, 0), 0x3a4150),
  ]);
  const modelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.1 });
  const model = new THREE.Mesh(modelGeo, modelMat);
  model.name = 'model-rocket';
  model.castShadow = false;
  model.position.set(MODEL.x, MODEL.y, MODEL.z);
  object.add(model);

  /* ---- the small moving parts: one instanced mesh of boxes ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.4 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, BOXES);
  boxes.name = 'exhaust-parts';
  boxes.castShadow = false;
  boxes.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Color();
  const box = (index: number, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) => {
    m.compose(p.set(x, y, z), q.setFromAxisAngle(Z, angle), s.set(w, h, d));
    boxes.setMatrixAt(index, m);
    boxes.instanceMatrix.needsUpdate = true;
  };
  [RED, RED, RED, STEEL, STEEL, ACCENT, STEEL, STEEL, RED].forEach((hex, i) => boxes.setColorAt(i, c.setHex(hex)));
  if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
  object.add(boxes);

  const setGauge = (air: number) => {
    // seen from the front, 0 kPa is at the lower left and the needle swings clockwise over the top
    const a = Math.PI * 1.25 - Math.PI * 1.5 * Math.max(0, Math.min(1, air));
    box(0, GAUGE.x + Math.cos(a) * 0.05, GAUGE.y + Math.sin(a) * 0.05, GAUGE.z + 0.012, 0.115, 0.012, 0.008, a);
  };
  const setValve = (angle: number) => {
    for (const k of [0, 1]) box(1 + k, VALVE.x, VALVE.y, VALVE.z, VALVE.radius * 2, 0.016, 0.016, angle + (k * Math.PI) / 2);
  };
  const setCrank = (angle: number) => {
    const [x, y, z] = PUMP.wheel;
    for (const k of [0, 1]) box(3 + k, x, y, z, PUMP.radius * 2, 0.022, 0.016, angle + (k * Math.PI) / 2);
    box(5, x + Math.cos(angle) * PUMP.radius, y + Math.sin(angle) * PUMP.radius, z + 0.07, 0.05, 0.05, 0.13);
    box(6, PUMP.x, TOP + 0.5 + Math.sin(angle) * 0.05, -0.1, 0.024, 0.26, 0.024);
  };
  const setLever = (pull: number) => {
    // at rest the lever leans to the left; pulled, it leans to the right
    const a = Math.PI / 2 + 0.6 - 1.2 * Math.max(0, Math.min(1, pull));
    box(7, LEVER.x + Math.cos(a) * LEVER.length * 0.5, LEVER.y + Math.sin(a) * LEVER.length * 0.5, LEVER.z, LEVER.length, 0.03, 0.03, a);
    box(8, LEVER.x + Math.cos(a) * LEVER.length, LEVER.y + Math.sin(a) * LEVER.length, LEVER.z, 0.075, 0.075, 0.075, a);
  };
  setGauge(1);
  setValve(0);
  setCrank(0.6);
  setLever(0);

  /* ---- unseen shapes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grabGeo = new THREE.BoxGeometry(1, 1, 1);
  const grab = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const g = new THREE.Mesh(grabGeo, unseen);
    g.position.set(x, y, z);
    g.scale.set(w, h, d);
    object.add(g);
    return g;
  };
  const crank = grab(PUMP.wheel[0], PUMP.wheel[1], PUMP.wheel[2] + 0.04, PUMP.radius * 2 + 0.06, PUMP.radius * 2 + 0.06, 0.16);
  const valve = grab(VALVE.x, VALVE.y, VALVE.z, VALVE.radius * 2 + 0.04, VALVE.radius * 2 + 0.04, 0.06);
  const lever = grab(LEVER.x, LEVER.y + 0.17, LEVER.z, 0.42, 0.34, 0.1);

  const rig: ExhaustRig = {
    root: object,
    crank,
    valve,
    lever,
    frame(which, centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      if (which === 'crank') centre.set(...PUMP.wheel);
      else if (which === 'valve') centre.set(VALVE.x, VALVE.y, VALVE.z);
      else centre.set(LEVER.x, LEVER.y, LEVER.z);
      centre.applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    setCrank,
    setValve,
    setGauge,
    setLever,
    setModel(x) {
      model.position.x = MODEL.x + x;
    },
    setHighlight(on) {
      boxMat.emissive.setHex(on ? 0x1a1206 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.4, 1.9, 5.3], target: [0, 1.36, 0], fov: 30 },
    dispose() {
      tubeGeo.dispose();
      tubeMat.dispose();
      modelGeo.dispose();
      modelMat.dispose();
      boxes.geometry.dispose();
      boxMat.dispose();
      boxes.dispose();
      grabGeo.dispose();
      unseen.dispose();
    },
  };
}
