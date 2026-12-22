// A bench with a bell jar: an electric bell and a radio receiver with a lamp inside it, a hand-cranked vacuum
// pump, a pressure gauge and an air valve to its left, and a radio transmitter with a key to its right.
// Built around its own origin, the visitor on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface RadioRig {
  root: THREE.Object3D;
  /** unseen shapes over the parts the visitor takes hold of: the pump's wheel, the air valve and the key */
  crank: THREE.Object3D;
  valve: THREE.Object3D;
  key: THREE.Object3D;
  /** the centre of a wheel, the axis it turns about and the direction of angle zero, in world space */
  frame(which: 'crank' | 'valve', centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the pump's wheel to an angle in radians; the piston follows */
  setCrank(angle: number): void;
  /** turn the valve's wheel to an angle in radians */
  setValve(angle: number): void;
  /** the gauge: the pressure in the jar as a fraction of the 100 kPa mark at the end of its scale */
  setGauge(air: number): void;
  /** the bell's hammer: -1 to 1 through one strike */
  setHammer(swing: number): void;
  /** the key: 0 up, 1 pressed */
  setKey(down: number): void;
  setLamp(on: boolean): void;
  /** places in world space: the bell, the tip of the transmitter's aerial, the receiver's lamp, the top of the jar */
  point(which: 'bell' | 'aerial' | 'lamp' | 'jar' | 'gauge', out: THREE.Vector3): THREE.Vector3;
  /** a unit vector out of the front of the exhibit, in world space */
  front(out: THREE.Vector3): THREE.Vector3;
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
const PUMP = { x: -1.08, wheel: [-1.08, 1.5, 0.12] as const, radius: 0.2 };
const GAUGE = { x: -0.62, y: 1.36, z: -0.02, radius: 0.15 };
const VALVE = { x: -0.62, y: 1.04, z: 0.13, radius: 0.085 };
const JAR = { x: -0.02, base: TOP + 0.06, radius: 0.33, wall: 0.5 };
const BELL = { x: JAR.x, y: 1.44, z: 0.02 };
const SET = { x: 0.95, y: TOP, z: -0.1 };
const AERIAL = [SET.x - 0.14, 1.72, SET.z] as const;
const KEY = { x: 0.95, z: 0.3 };
const LAMP = [JAR.x + 0.03, JAR.base + 0.135, 0.06] as const;
const DARK = 0x232a35;
const STEEL = 0xaeb4bc;
const BRASS = 0xc9a24a;
const RED = 0xd8402c;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
/** gauge needle, hammer arm and head, key arm and knob, two valve spokes, two wheel spokes, wheel handle, piston rod */
const BOXES = 11;

export function build(kit: ExhibitKit): Exhibit<RadioRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(2.9, TOP - 0.06, 0.9, 0, (TOP - 0.06) / 2, 0, 0xcfcbc2);
  kit.timber.box(3.0, 0.06, 1.0, 0, TOP - 0.03, 0, 0x9a6b3f);
  kit.paint.box(3.0, 1.45, 0.08, 0, TOP + 0.725, -0.46, 0x1d2836);
  kit.paint.box(3.0, 0.07, 0.1, 0, TOP + 1.45, -0.46, ACCENT);
  kit.colliders.push(boxCollider(0, 1.2, -0.02, 3.0, 2.4, 1.0));

  /* the pump: a cylinder on a base, a column behind it and a wheel in front */
  kit.paint.box(0.38, 0.06, 0.36, PUMP.x, TOP + 0.03, -0.06, DARK);
  kit.steel.cyl(0.08, 0.08, 0.36, PUMP.x, TOP + 0.06, -0.1, BRASS, 16);
  kit.steel.box(0.07, 0.72, 0.07, PUMP.x, TOP + 0.36, -0.24, STEEL);
  kit.steel.add(place(new THREE.CylinderGeometry(0.024, 0.024, 0.4, 10), PUMP.x, PUMP.wheel[1], -0.06, Math.PI / 2), STEEL);
  kit.steel.add(place(new THREE.TorusGeometry(PUMP.radius, 0.02, 8, 30), ...PUMP.wheel), DARK);
  kit.steel.add(place(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), ...PUMP.wheel, Math.PI / 2), DARK);
  // the hose to the jar's base, by way of the gauge and the valve
  kit.paint.beam([PUMP.x + 0.12, TOP + 0.09, -0.1], [GAUGE.x, TOP + 0.09, -0.06], 0.04, 0x30343c);
  kit.paint.beam([GAUGE.x, TOP + 0.09, -0.06], [JAR.x - JAR.radius - 0.04, TOP + 0.05, 0], 0.04, 0x30343c);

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

  /* the bell jar on its base plate, the bell hung inside it by threads, and the receiver under the bell */
  kit.paint.cyl(JAR.radius + 0.08, JAR.radius + 0.09, 0.06, JAR.x, TOP, 0, DARK, 30);
  const profile: THREE.Vector2[] = [new THREE.Vector2(JAR.radius, 0), new THREE.Vector2(JAR.radius, JAR.wall)];
  for (let k = 1; k <= 8; k++) profile.push(new THREE.Vector2(JAR.radius * Math.cos((k / 8) * Math.PI * 0.5), JAR.wall + JAR.radius * Math.sin((k / 8) * Math.PI * 0.5)));
  // the jar is clear glass of its own: the campus's window glass mirrors the sky and would hide the bell
  const jarGeo = merge([place(new THREE.LatheGeometry(profile, 30), JAR.x, JAR.base, 0), place(new THREE.SphereGeometry(0.045, 12, 8), JAR.x, JAR.base + JAR.wall + JAR.radius + 0.035, 0)]);
  const jarMat = new THREE.MeshStandardMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.22, roughness: 0.06, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide });
  const jar = new THREE.Mesh(jarGeo, jarMat);
  jar.name = 'bell-jar';
  jar.renderOrder = 3;
  object.add(jar);
  kit.steel.cyl(0.012, 0.012, 0.72, JAR.x - 0.22, JAR.base, -0.06, STEEL, 6);
  kit.steel.beam([JAR.x - 0.22, JAR.base + 0.72, -0.06], [JAR.x + 0.06, JAR.base + 0.72, 0.01], 0.02, STEEL);
  for (const s of [-1, 1]) kit.paint.beam([BELL.x + s * 0.05, JAR.base + 0.72, 0.01], [BELL.x + s * 0.07, BELL.y + 0.07, 0.01], 0.008, 0xe9e4d6);
  kit.timber.box(0.22, 0.15, 0.025, BELL.x, BELL.y, BELL.z - 0.03, 0x7b5230);
  kit.steel.add(place(new THREE.SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), BELL.x - 0.035, BELL.y - 0.03, BELL.z, Math.PI / 2), BRASS);
  for (const s of [0, 1]) kit.paint.add(place(new THREE.CylinderGeometry(0.02, 0.02, 0.055, 10), BELL.x + 0.045 + s * 0.045, BELL.y + 0.035, BELL.z + 0.01), 0x8a3b24);
  kit.paint.box(0.2, 0.09, 0.13, LAMP[0], JAR.base + 0.045, LAMP[2], 0x2f5d50);
  kit.steel.cyl(0.006, 0.006, 0.2, LAMP[0] + 0.08, JAR.base + 0.09, LAMP[2], STEEL, 6);
  kit.plates.add(0.16, 0.045, [LAMP[0] - 0.005, JAR.base + 0.04, LAMP[2] + 0.066], (c, w, h) => {
    c.fillStyle = '#eaf4ee';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.7}px ${BODY}`;
    c.fillText('RECEIVER', w / 2, h / 2);
  }, { px: 700 });

  /* the transmitter, its aerial and its key */
  kit.paint.box(0.42, 0.26, 0.28, SET.x, SET.y + 0.13, SET.z, 0x2f3b4c);
  kit.plates.add(0.36, 0.2, [SET.x, SET.y + 0.13, SET.z + 0.142], (c, w, h) => {
    c.fillStyle = '#e8eef6';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.23}px ${FONT}`;
    c.fillText('Radio', w / 2, h * 0.33);
    c.fillText('transmitter', w / 2, h * 0.67);
  }, { px: 520 });
  kit.steel.cyl(0.01, 0.014, AERIAL[1] - (SET.y + 0.26), AERIAL[0], SET.y + 0.26, AERIAL[2], STEEL, 8);
  kit.steel.add(place(new THREE.SphereGeometry(0.03, 10, 8), ...AERIAL), ACCENT);
  kit.paint.box(0.13, 0.03, 0.36, KEY.x, TOP + 0.015, KEY.z, DARK);
  kit.steel.box(0.05, 0.05, 0.05, KEY.x, TOP + 0.055, KEY.z - 0.12, BRASS);

  /* captions on the back board */
  const caption = (text: string, x: number, w: number) =>
    kit.plates.add(w, 0.1, [x, TOP + 1.33, -0.415], (c, cw, ch) => {
      c.fillStyle = '#dfe7f1';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ch * 0.68}px ${FONT}`;
      c.fillText(text, cw / 2, ch / 2);
    }, { px: 360 });
  caption('Vacuum pump', PUMP.x + 0.1, 0.8);
  caption('Bell jar', JAR.x, 0.6);
  caption('Radio', SET.x, 0.5);

  /* ---- the small moving parts: one instanced mesh of boxes ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.4 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, BOXES);
  boxes.name = 'radio-parts';
  boxes.castShadow = false;
  boxes.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Color();
  const box = (index: number, x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) => {
    m.compose(p.set(x, y, z), q.setFromAxisAngle(Z, turn), s.set(w, h, d));
    boxes.setMatrixAt(index, m);
    boxes.instanceMatrix.needsUpdate = true;
  };
  [RED, STEEL, DARK, BRASS, DARK, RED, RED, STEEL, STEEL, ACCENT, STEEL].forEach((hex, i) => boxes.setColorAt(i, c.setHex(hex)));
  if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
  object.add(boxes);

  const setGauge = (air: number) => {
    // seen from the front, 0 kPa is at the lower left and the needle swings clockwise over the top
    const a = Math.PI * 1.25 - Math.PI * 1.5 * Math.max(0, Math.min(1, air));
    box(0, GAUGE.x + Math.cos(a) * 0.05, GAUGE.y + Math.sin(a) * 0.05, GAUGE.z + 0.012, 0.115, 0.012, 0.008, a);
  };
  const setHammer = (swing: number) => {
    // the arm hangs from beside the coils; its head strikes the rim of the gong
    const a = -2.0 - 0.1 + 0.1 * swing;
    const px = BELL.x + 0.1;
    const py = BELL.y + 0.035;
    box(1, px + Math.cos(a) * 0.05, py + Math.sin(a) * 0.05, BELL.z + 0.02, 0.1, 0.01, 0.012, a);
    box(2, px + Math.cos(a) * 0.105, py + Math.sin(a) * 0.105, BELL.z + 0.02, 0.028, 0.028, 0.028, a);
  };
  const setKey = (down: number) => {
    const d = Math.max(0, Math.min(1, down));
    box(3, KEY.x, TOP + 0.085 - d * 0.008, KEY.z, 0.03, 0.014, 0.32);
    box(4, KEY.x, TOP + 0.115 - d * 0.018, KEY.z + 0.14, 0.075, 0.04, 0.075);
  };
  const setValve = (angle: number) => {
    for (const k of [0, 1]) box(5 + k, VALVE.x, VALVE.y, VALVE.z, VALVE.radius * 2, 0.016, 0.016, angle + (k * Math.PI) / 2);
  };
  const setCrank = (angle: number) => {
    const [x, y, z] = PUMP.wheel;
    for (const k of [0, 1]) box(7 + k, x, y, z, PUMP.radius * 2, 0.022, 0.016, angle + (k * Math.PI) / 2);
    box(9, x + Math.cos(angle) * PUMP.radius, y + Math.sin(angle) * PUMP.radius, z + 0.07, 0.05, 0.05, 0.13);
    box(10, PUMP.x, TOP + 0.5 + Math.sin(angle) * 0.05, -0.1, 0.024, 0.26, 0.024);
  };
  setGauge(1);
  setHammer(0);
  setKey(0);
  setValve(0);
  setCrank(0.6);

  /* ---- the receiver's lamp ---- */
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.35, emissive: 0x000000 });
  const lampGeo = new THREE.SphereGeometry(0.04, 16, 12);
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  lamp.position.set(...LAMP);
  object.add(lamp);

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
  const key = grab(KEY.x, TOP + 0.1, KEY.z + 0.1, 0.14, 0.12, 0.2);

  const places = { bell: [BELL.x - 0.03, BELL.y - 0.02, BELL.z + 0.03], aerial: AERIAL, lamp: LAMP, jar: [JAR.x, JAR.base + JAR.wall + JAR.radius + 0.12, 0], gauge: [GAUGE.x, GAUGE.y + GAUGE.radius + 0.05, GAUGE.z] } as const;
  const rig: RadioRig = {
    root: object,
    crank,
    valve,
    key,
    frame(which, centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      if (which === 'crank') centre.set(...PUMP.wheel);
      else centre.set(VALVE.x, VALVE.y, VALVE.z);
      centre.applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    setCrank,
    setValve,
    setGauge,
    setHammer,
    setKey,
    setLamp(on) {
      lampMat.emissive.setHex(on ? 0xffc83a : 0x000000);
      lampMat.emissiveIntensity = on ? 2.4 : 1;
      lampMat.color.setHex(on ? 0xffe9a8 : 0x5b4a3a);
    },
    point(which, out) {
      object.updateWorldMatrix(true, false);
      return out.set(...(places[which] as readonly [number, number, number])).applyMatrix4(object.matrixWorld);
    },
    front(out) {
      object.updateWorldMatrix(true, false);
      return out.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    setHighlight(on) {
      boxMat.emissive.setHex(on ? 0x1a1206 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.45, 1.8, 4.6], target: [-0.08, 1.36, 0], fov: 30 },
    dispose() {
      jarGeo.dispose();
      jarMat.dispose();
      boxes.geometry.dispose();
      boxMat.dispose();
      boxes.dispose();
      lampGeo.dispose();
      lampMat.dispose();
      grabGeo.dispose();
      unseen.dispose();
    },
  };
}
