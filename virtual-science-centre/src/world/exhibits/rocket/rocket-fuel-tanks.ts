// A bench in front of the propellant store, in three parts. Left: a board with ball-and-stick models of two
// hydrogen molecules and one oxygen molecule, to pull apart and put together as water. Middle: an energy
// level board that builds as the bonds are broken and made. Right: a clear cylinder of hydrogen with a piston
// to push, a chiller with a wheel to turn, and a thermometer. Built around its own origin, the visitor on
// the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export interface FuelRig {
  root: THREE.Object3D;
  /** unseen shapes over the six atoms (0 to 3 hydrogen, 4 and 5 oxygen), the piston's handle and the chiller's wheel */
  atoms: THREE.Object3D[];
  piston: THREE.Object3D;
  wheel: THREE.Object3D;
  /** the centre of the chiller's wheel, the axis it turns about and the direction of angle zero, in world space */
  frame(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** move an atom on the board: x and y in the exhibit's own space */
  setAtom(index: number, x: number, y: number): void;
  /** draw the bonds: a stick between two places on the board, or two sticks for a double bond; at most four sticks */
  setSticks(list: readonly { ax: number; ay: number; bx: number; by: number; double: boolean }[]): void;
  /** the energy level board: the level at the start (0) and after each step so far, in kJ */
  setLevels(levels: readonly number[]): void;
  /** the piston: height of its underside above the floor of the cylinder, in metres */
  setPiston(height: number): void;
  /** turn the chiller's wheel to an angle in radians */
  setWheel(angle: number): void;
  /** the thermometer's needle: temperature in °C */
  setThermometer(celsius: number): void;
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
/** the molecule board: the plane the atoms move in and how far their centres may go, in the exhibit's own space */
export const BOARD = { minX: -1.97, maxX: -0.73, minY: 1.1, maxY: 1.78, z: -0.33 } as const;
/** radius of each atom: four hydrogen, two oxygen */
export const RADIUS = [0.06, 0.06, 0.06, 0.06, 0.085, 0.085] as const;
/** where each atom starts: two H₂ molecules on the left, one O₂ on the right */
export const START: readonly (readonly [number, number])[] = [[-1.82, 1.62], [-1.63, 1.62], [-1.82, 1.26], [-1.63, 1.26], [-1.2, 1.44], [-0.98, 1.44]];
/** the length of each bond as it is drawn, in metres */
export const LENGTH = { HH: 0.19, OO: 0.22, OH: 0.15 } as const;
/** the energy level board: where the first level is drawn, the step between levels, the height of zero and the metres drawn for each kJ */
export const ENERGY = { x0: -0.4, dx: 0.125, zero: 1.235, perKJ: 0.00041, z: -0.4 } as const;
/** the cylinder of hydrogen: its axis, its floor, the height of the piston with the gas at room temperature, and its radius */
export const TANK = { x: 1.12, z: -0.05, floor: 1.0, height: 0.44, radius: 0.2 } as const;
/** the chiller's thermometer: the tag hangs over it */
export const THERMOMETER = [1.72, 1.78, -0.36] as const;
const WHEEL = { x: 1.72, y: 1.17, z: 0.16, radius: 0.15 };
const DIAL = { x: 1.72, y: 1.62, z: -0.378, radius: 0.15 };
const DARK = 0x232a35;
const STEEL = 0xaeb4bc;
const NAVY = 0x14213a;
const UP = 0xd8602c;
const DOWN = 0x2a7fb8;
const COLD = 0x2a8fd0;
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
/** instanced boxes: 4 bond sticks, 8 energy levels, 7 steps between them, 2 wheel spokes, the wheel's knob, the thermometer's needle */
const STICK = 0;
const LEVEL = 4;
const RISER = 12;
const SPOKE = 19;
const KNOB = 21;
const NEEDLE = 22;
const BOXES = 23;

export function build(kit: ExhibitKit): Exhibit<FuelRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(4.1, TOP - 0.06, 0.9, 0, (TOP - 0.06) / 2, 0, 0xcfcbc2);
  kit.timber.box(4.2, 0.06, 1.0, 0, TOP - 0.03, 0, 0x9a6b3f);
  kit.paint.box(4.2, 1.0, 0.08, 0, TOP + 0.5, -0.46, 0x1d2836);
  kit.paint.box(4.2, 0.07, 0.1, 0, TOP + 1.0, -0.46, ACCENT);
  kit.colliders.push(boxCollider(0, 1.0, -0.02, 4.2, 2.0, 1.0));

  /* the molecule board */
  kit.paint.box(1.38, 0.88, 0.02, -1.35, 1.42, -0.412, 0x2b3c52);
  kit.plates.add(1.3, 0.07, [-1.35, 1.025, -0.4], (c, w, h) => {
    c.fillStyle = '#dfe7f1';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.6}px ${BODY}`;
    c.fillText('Pull apart to break a bond. Push H onto O to make one.', w / 2, h / 2);
  }, { px: 520 });

  /*
   * The energy level board: a pale panel with the energy axis, the dashed starting level and a key. The
   * lines are thin bars in the paint batch and only the words are printed plates, which keeps this board's
   * share of the hall's plate texture small. The levels themselves are moving parts.
   */
  kit.paint.box(1.22, 0.9, 0.012, 0, 1.42, -0.415, 0xd9d4c6);
  // the panel's face is a plain plate of a few pixels, so that it has the same shade as the words printed on it
  kit.plates.add(1.2, 0.88, [0, 1.42, -0.4075], (c, w, h) => {
    c.fillStyle = '#f6f3ea';
    c.fillRect(0, 0, w, h);
  }, { px: 24 });
  kit.paint.box(0.008, 0.82, 0.004, -0.52, 1.41, -0.406, NAVY);
  kit.paint.add(place(new THREE.ConeGeometry(0.018, 0.045, 8), -0.52, 1.84, -0.406), NAVY);
  for (let x = -0.49; x < 0.56; x += 0.07) kit.paint.box(0.04, 0.005, 0.004, x, ENERGY.zero, -0.406, 0x8a93a3);
  const words = (width: number, height: number, x: number, y: number, lines: readonly (readonly [string, string])[], size: number, font = BODY) =>
    kit.plates.add(width, height, [x, y, -0.405], (c, w, h) => {
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `800 ${(size / height) * h}px ${font}`;
      lines.forEach(([text, colour], i) => {
        c.fillStyle = colour;
        c.fillText(text, h * 0.06, ((i + 0.5) / lines.length) * h);
      });
    }, { px: 340 });
  words(0.2, 0.055, -0.39, 1.825, [['Energy', '#14213a']], 0.046, FONT);
  words(0.26, 0.05, -0.36, ENERGY.zero - 0.038, [['2H₂ + O₂', '#14213a']], 0.04);
  // the key, below the starting level where no step reaches
  words(0.66, 0.15, -0.17, 1.08, [['Up: energy taken in', '#b5451b'], ['Down: energy given out', '#1f6a9c'], ['for 2 mol of H₂ and 1 mol of O₂', '#5b6577']], 0.04);

  /* the cylinder of hydrogen on its cold plate */
  kit.paint.cyl(TANK.radius + 0.06, TANK.radius + 0.08, TANK.floor - TOP, TANK.x, TOP, TANK.z, DARK, 28);
  kit.steel.cyl(TANK.radius - 0.005, TANK.radius - 0.005, 0.004, TANK.x, TANK.floor, TANK.z, 0xdfe5ea, 28);
  const glassHeight = TANK.height + 0.06;
  kit.steel.add(place(new THREE.TorusGeometry(TANK.radius, 0.011, 8, 30), TANK.x, TANK.floor + glassHeight, TANK.z, Math.PI / 2), STEEL);
  // clear glass of its own: the campus's window glass mirrors the sky and would hide the particles
  const glassGeo = place(new THREE.CylinderGeometry(TANK.radius, TANK.radius, glassHeight, 30, 1, true), TANK.x, TANK.floor + glassHeight / 2, TANK.z);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.name = 'hydrogen-cylinder';
  glass.renderOrder = 3;
  object.add(glass);

  // a sign in front of it: this is a model
  kit.paint.box(0.6, 0.09, 0.02, TANK.x, TOP + 0.045, TANK.z + 0.36, DARK);
  kit.plates.add(0.58, 0.07, [TANK.x, TOP + 0.045, TANK.z + 0.372], (c, w, h) => {
    c.fillStyle = '#dfe7f1';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.5}px ${BODY}`;
    c.fillText('Model: particles not to scale', w / 2, h / 2);
  }, { px: 520 });

  /* the chiller: a box with a wheel on its front, piped to the cold plate, and a thermometer on the board behind */
  kit.paint.box(0.46, 0.5, 0.4, WHEEL.x, TOP + 0.25, -0.1, 0x2f5d6e);
  for (const z of [-0.14, 0.02]) kit.paint.beam([WHEEL.x - 0.23, TOP + 0.05, z], [TANK.x + TANK.radius + 0.05, TOP + 0.05, z], 0.045, 0x9fc4d8);
  kit.plates.add(0.36, 0.07, [WHEEL.x, TOP + 0.44, 0.102], (c, w, h) => {
    c.fillStyle = '#e8f3f8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.72}px ${FONT}`;
    c.fillText('CHILLER', w / 2, h / 2);
  }, { px: 520 });
  kit.steel.add(place(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), WHEEL.x, WHEEL.y, WHEEL.z - 0.03, Math.PI / 2), STEEL);
  kit.steel.add(place(new THREE.TorusGeometry(WHEEL.radius, 0.018, 8, 28), WHEEL.x, WHEEL.y, WHEEL.z), COLD);
  kit.paint.add(place(new THREE.CylinderGeometry(DIAL.radius + 0.015, DIAL.radius + 0.015, 0.04, 28), DIAL.x, DIAL.y, DIAL.z - 0.022, Math.PI / 2), DARK);
  kit.plates.add(DIAL.radius * 2, DIAL.radius * 2, [DIAL.x, DIAL.y, DIAL.z], (c, w) => {
    const r = w / 2;
    c.fillStyle = '#f6f3ea';
    c.beginPath();
    c.arc(r, r, r, 0, Math.PI * 2);
    c.fill();
    // −273 °C at the lower left, 27 °C at the lower right, clockwise over the top
    const at = (t: number) => Math.PI * 0.75 + (Math.PI * 1.5 * (t + 273)) / 300;
    // where hydrogen (−253 °C) and oxygen (−183 °C) boil
    c.lineWidth = r * 0.12;
    c.strokeStyle = '#2a8fd0';
    for (const t of [-253, -183]) {
      c.beginPath();
      c.arc(r, r, r * 0.86, at(t) - 0.035, at(t) + 0.035);
      c.stroke();
    }
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let t = -250; t <= 0; t += 50) {
      const a = at(t);
      const long = t % 100 === 0;
      c.lineWidth = r * (long ? 0.05 : 0.025);
      c.beginPath();
      c.moveTo(r + Math.cos(a) * r * 0.92, r + Math.sin(a) * r * 0.92);
      c.lineTo(r + Math.cos(a) * r * (long ? 0.74 : 0.82), r + Math.sin(a) * r * (long ? 0.74 : 0.82));
      c.stroke();
      if (long) {
        c.font = `800 ${r * 0.18}px ${BODY}`;
        c.fillText(t === 0 ? '0' : `−${-t}`, r + Math.cos(a) * r * 0.52, r + Math.sin(a) * r * 0.52);
      }
    }
    c.font = `800 ${r * 0.22}px ${FONT}`;
    c.fillText('°C', r, r * 1.62);
  }, { px: 420 });

  /* ---- the atoms: six balls in one mesh ---- */
  const atomMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 });
  const atomGeo = new THREE.SphereGeometry(1, 20, 14);
  const balls = new THREE.InstancedMesh(atomGeo, atomMat, 6);
  balls.name = 'atoms';
  balls.castShadow = false;
  balls.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const Z = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Color();
  RADIUS.forEach((_, i) => balls.setColorAt(i, c.setHex(i < 4 ? 0xf4f4f0 : 0xd8402c)));
  if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
  object.add(balls);

  /* ---- unseen shapes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grabGeo = new THREE.BoxGeometry(1, 1, 1);
  const grab = (parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const g = new THREE.Mesh(grabGeo, unseen);
    g.position.set(x, y, z);
    g.scale.set(w, h, d);
    parent.add(g);
    return g;
  };
  const atoms = RADIUS.map((r, i) => grab(object, START[i][0], START[i][1], BOARD.z, r * 2, r * 2, r * 2));
  const setAtom = (i: number, x: number, y: number) => {
    m.compose(p.set(x, y, BOARD.z), q.identity(), s.setScalar(RADIUS[i]));
    balls.setMatrixAt(i, m);
    balls.instanceMatrix.needsUpdate = true;
    atoms[i].position.set(x, y, BOARD.z);
  };
  START.forEach(([x, y], i) => setAtom(i, x, y));

  /* ---- the small moving parts: one instanced mesh of boxes ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, BOXES);
  boxes.name = 'fuel-parts';
  boxes.castShadow = false;
  boxes.frustumCulled = false;
  const box = (index: number, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0, colour?: number) => {
    m.compose(p.set(x, y, z), q.setFromAxisAngle(Z, angle), s.set(w, h, d));
    boxes.setMatrixAt(index, m);
    boxes.instanceMatrix.needsUpdate = true;
    if (colour !== undefined) {
      boxes.setColorAt(index, c.setHex(colour));
      if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
    }
  };
  const hide = (index: number) => box(index, 0, -5, 0, 0, 0, 0);
  for (let i = 0; i < BOXES; i++) box(i, 0, -5, 0, 0, 0, 0, 0, STEEL);
  object.add(boxes);

  const setSticks: FuelRig['setSticks'] = (list) => {
    let n = 0;
    for (const b of list) {
      const dx = b.bx - b.ax;
      const dy = b.by - b.ay;
      const length = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const mx = (b.ax + b.bx) / 2;
      const my = (b.ay + b.by) / 2;
      for (const side of b.double ? [-1, 1] : [0]) {
        if (n >= LEVEL - STICK) break;
        box(STICK + n++, mx - Math.sin(a) * side * 0.022, my + Math.cos(a) * side * 0.022, BOARD.z - 0.01, length, 0.026, 0.026, a, 0xc9ced6);
      }
    }
    for (; n < LEVEL - STICK; n++) hide(STICK + n);
  };
  const setLevels: FuelRig['setLevels'] = (levels) => {
    for (let i = 0; i < 8; i++) {
      if (i >= levels.length) {
        hide(LEVEL + i);
        if (i > 0) hide(RISER + i - 1);
        continue;
      }
      const y = ENERGY.zero + levels[i] * ENERGY.perKJ;
      box(LEVEL + i, ENERGY.x0 + i * ENERGY.dx, y, ENERGY.z, 0.11, 0.016, 0.012, 0, NAVY);
      if (i > 0) {
        const before = ENERGY.zero + levels[i - 1] * ENERGY.perKJ;
        box(RISER + i - 1, ENERGY.x0 + (i - 0.5) * ENERGY.dx, (y + before) / 2, ENERGY.z, 0.014, Math.abs(y - before), 0.01, 0, y > before ? UP : DOWN);
      }
    }
  };
  const setWheel = (angle: number) => {
    for (const k of [0, 1]) box(SPOKE + k, WHEEL.x, WHEEL.y, WHEEL.z, WHEEL.radius * 2, 0.02, 0.016, angle + (k * Math.PI) / 2, STEEL);
    box(KNOB, WHEEL.x + Math.cos(angle) * WHEEL.radius, WHEEL.y + Math.sin(angle) * WHEEL.radius, WHEEL.z + 0.05, 0.05, 0.05, 0.1, 0, COLD);
  };
  const setThermometer = (celsius: number) => {
    const a = Math.PI * 1.25 - (Math.PI * 1.5 * (Math.max(-273, Math.min(27, celsius)) + 273)) / 300;
    box(NEEDLE, DIAL.x + Math.cos(a) * 0.05, DIAL.y + Math.sin(a) * 0.05, DIAL.z + 0.012, 0.115, 0.012, 0.008, a, 0xd8402c);
  };

  /* ---- the piston: a disc, a rod and a handle in one mesh ---- */
  const pistonGeo = merge([
    tint(place(new THREE.CylinderGeometry(TANK.radius - 0.012, TANK.radius - 0.012, 0.035, 28), 0, 0.0175, 0), 0x4a5560),
    tint(place(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 10), 0, 0.145, 0), STEEL),
    tint(place(new THREE.BoxGeometry(0.3, 0.045, 0.05), 0, 0.265, 0), ACCENT),
  ]);
  const pistonMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 });
  const pistonMesh = new THREE.Mesh(pistonGeo, pistonMat);
  pistonMesh.name = 'piston';
  pistonMesh.castShadow = false;
  pistonMesh.position.set(TANK.x, TANK.floor + TANK.height, TANK.z);
  object.add(pistonMesh);
  const piston = grab(pistonMesh, 0, 0.245, 0, 0.36, 0.16, 0.14);
  const wheel = grab(object, WHEEL.x, WHEEL.y, WHEEL.z + 0.03, WHEEL.radius * 2 + 0.06, WHEEL.radius * 2 + 0.06, 0.14);

  setSticks([
    { ax: START[0][0], ay: START[0][1], bx: START[1][0], by: START[1][1], double: false },
    { ax: START[2][0], ay: START[2][1], bx: START[3][0], by: START[3][1], double: false },
    { ax: START[4][0], ay: START[4][1], bx: START[5][0], by: START[5][1], double: true },
  ]);
  setLevels([0]);
  setWheel(0.5);
  setThermometer(27);

  const rig: FuelRig = {
    root: object,
    atoms,
    piston,
    wheel,
    frame(centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      centre.set(WHEEL.x, WHEEL.y, WHEEL.z).applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    setAtom,
    setSticks,
    setLevels,
    setPiston(height) {
      pistonMesh.position.y = TANK.floor + height;
    },
    setWheel,
    setThermometer,
    setHighlight(on) {
      atomMat.emissive.setHex(on ? 0x1a1206 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [0.3, 1.9, 5.5], target: [0, 1.36, 0], fov: 30 },
    dispose() {
      glassGeo.dispose();
      glassMat.dispose();
      atomGeo.dispose();
      atomMat.dispose();
      balls.dispose();
      boxes.geometry.dispose();
      boxMat.dispose();
      boxes.dispose();
      pistonGeo.dispose();
      pistonMat.dispose();
      grabGeo.dispose();
      unseen.dispose();
    },
  };
}
