// A long bench with two ways to supply a spacecraft. On the left a Sun lamp shines along the bench at the
// panel wing of a model spacecraft, which turns about its axle. In the middle a change-over switch on the board
// connects one supply to a power meter and a bulb. On the right stands a hydrogen fuel cell with two gas
// cylinders, their hoses, a gas valve and a beaker for the water it makes. Built around its own origin, the
// visitor on the +z side; the lamp's light travels along +x.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { SOLAR } from '../../../stations/data/rocket/rocket-solar-panels';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

type Spot = readonly [number, number, number];
export type Gas = 'hydrogen' | 'oxygen';

export interface SolarRig {
  root: THREE.Object3D;
  /** unseen shapes over the parts the visitor takes hold of */
  wing: THREE.Object3D;
  lever: THREE.Object3D;
  plugs: Record<Gas, THREE.Object3D>;
  valve: THREE.Object3D;
  /** the centre of the wing's axle or of the valve's wheel, the axis it turns about and the direction of angle zero, in world space */
  frame(which: 'wing' | 'valve', centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** turn the wing: radians from facing the lamp, anticlockwise seen from the front */
  setWing(angle: number): void;
  /** the meter's needle, in watts */
  setMeter(watts: number): void;
  /** the bulb: 0 dark to 1 fully lit */
  setBulb(level: number): void;
  /** the change-over switch: -1 leans to the solar panel's contact, +1 to the fuel cell's */
  setSwitch(lean: number): void;
  /** move a hose's plug, in the exhibit's own space; the hose follows */
  setPlug(which: Gas, x: number, y: number, z: number): void;
  /** where a plug sits in its port on the fuel cell, and where it rests on the bench, in the exhibit's own space */
  port(which: Gas): Spot;
  rest(which: Gas): Spot;
  /** turn the gas valve's wheel to an angle in radians */
  setValve(angle: number): void;
  /** a drop of water on its way from the spout (0) to the beaker (1); null hides it */
  setDrop(fall: number | null): void;
  /** the water in the beaker, in grams */
  setWater(grams: number): void;
  /** the lamp's beam, in the exhibit's own space: from the lens at x0 to the screen at x1, centred on height y, and the wing's axle at px */
  beam: { x0: number; x1: number; y: number; z: readonly number[]; px: number };
  /** the switch's pivot, in the exhibit's own space */
  pivot: Spot;
  toLocal(v: THREE.Vector3): THREE.Vector3;
  toWorld(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3;
  front(out: THREE.Vector3): THREE.Vector3;
  /** where tags hang, in the exhibit's own space */
  tags: { meter: Spot; wing: Spot; beaker: Spot; cell: Spot };
  setHighlight(on: boolean): void;
}

const TOP = 0.9;
const BOARD_Z = -0.41;
/** the bench runs from x = -2.1 to x = 2.85 */
const BENCH = { x: 0.375, w: 4.95 };
const LAMP = { x: -1.72, y: 1.5, z: 0.2, r: 0.27, lens: -1.545 };
const WING = { x: -0.62, y: LAMP.y, z: 0.2, length: SOLAR.panel.length, width: SOLAR.panel.width };
const SCREEN_X = 0.03;
const SWITCH = { x: 0.8, y: TOP + 0.42, z: BOARD_Z + 0.05 };
const METER = { x: 1.38, y: TOP + 0.8, r: 0.2 };
const BULB = { x: 1.38, y: TOP + 0.2, z: 0.12 };
const CELL = { x: 1.95, w: 0.44, h: 0.32, d: 0.3, z: 0 };
const PORT: Record<Gas, Spot> = { hydrogen: [CELL.x - 0.11, TOP + CELL.h + 0.085, 0], oxygen: [CELL.x + 0.11, TOP + CELL.h + 0.085, 0] };
const REST: Record<Gas, Spot> = { hydrogen: [2.3, TOP + 0.045, 0.3], oxygen: [2.56, TOP + 0.045, 0.3] };
const TANK: Record<Gas, number> = { hydrogen: 2.4, oxygen: 2.62 };
const TANK_Z = -0.2;
const REG = { x: 2.51, y: TOP + 0.71, z: TANK_Z };
const HOSE_FROM: Record<Gas, Spot> = { hydrogen: [TANK.hydrogen, REG.y - 0.06, TANK_Z + 0.09], oxygen: [TANK.oxygen, REG.y - 0.06, TANK_Z + 0.09] };
const VALVE = { x: REG.x, y: REG.y, z: TANK_Z + 0.13, radius: 0.075 };
const BEAKER = { x: 1.64, z: 0.16, r: 0.055, h: 0.11 };
const SPOUT_Y = TOP + 0.17;
const DARK = 0x232a35;
const STEEL = 0xaeb4bc;
const WIRE = 0xd9b23a;
const GAS_COLOUR: Record<Gas, number> = { hydrogen: 0xc8372d, oxygen: 0x2f6fd0 };
const ACCENT = new THREE.Color(HALL_COLOURS.rocket.main).getHex();
/** pieces of each hose */
const SEGS = 7;
/** wing: face, back, five grid strips; needle; lever rod and knob; two plugs; two hoses; two valve spokes; drop; water */
const I = { wing: 0, needle: 7, lever: 8, plug: 10, hose: 12, valve: 12 + SEGS * 2, drop: 14 + SEGS * 2, water: 15 + SEGS * 2 };
const BOXES = I.water + 1;

export function build(kit: ExhibitKit): Exhibit<SolarRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(BENCH.w - 0.1, TOP - 0.06, 0.8, BENCH.x, (TOP - 0.06) / 2, 0, 0xcfcbc2);
  kit.timber.box(BENCH.w, 0.06, 0.9, BENCH.x, TOP - 0.03, 0, 0x9a6b3f);
  kit.paint.box(BENCH.w, 1.3, 0.08, BENCH.x, TOP + 0.65, BOARD_Z - 0.04, 0x1d2836);
  kit.paint.box(BENCH.w, 0.07, 0.1, BENCH.x, TOP + 1.3, BOARD_Z - 0.04, ACCENT);
  kit.colliders.push(boxCollider(BENCH.x, 1.12, -0.03, BENCH.w, 2.24, 0.98));

  const caption = (text: string, x: number, y: number, w: number, size = 0.085, colour = '#dfe7f1') =>
    kit.plates.add(w, size * 1.2, [x, y, BOARD_Z + 0.004], (c, cw, ch) => {
      c.fillStyle = colour;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ch * 0.7}px ${FONT}`;
      c.fillText(text, cw / 2, ch / 2);
    }, { px: 400 });
  const wire = (a: [number, number], b: [number, number]) => kit.paint.beam([a[0], a[1], BOARD_Z + 0.008], [b[0], b[1], BOARD_Z + 0.008], 0.014, WIRE);

  /* the Sun lamp: a drum on a stand, its lens towards the wing */
  kit.paint.add(place(new THREE.CylinderGeometry(LAMP.r, LAMP.r * 0.82, 0.34, 28), LAMP.x, LAMP.y, LAMP.z, 0, 0, -Math.PI / 2), 0x3a4150);
  kit.paint.add(place(new THREE.CylinderGeometry(LAMP.r - 0.03, LAMP.r - 0.03, 0.012, 28), LAMP.lens, LAMP.y, LAMP.z, 0, 0, -Math.PI / 2), 0xfff0b8);
  kit.steel.cyl(0.03, 0.03, LAMP.y - LAMP.r - TOP, LAMP.x, TOP, LAMP.z, STEEL, 10);
  kit.paint.cyl(0.16, 0.18, 0.04, LAMP.x, TOP, LAMP.z, DARK, 16);
  caption('Sun lamp', LAMP.x, TOP + 1.12, 0.6);

  /* the model spacecraft: its body on the board, a dish, and the axle the wing turns on */
  kit.paint.box(0.32, 0.32, 0.3, WING.x, WING.y, BOARD_Z + 0.15, 0xc9a24a);
  kit.paint.add(place(new THREE.CylinderGeometry(0.16, 0.03, 0.07, 20, 1, true), WING.x, WING.y + 0.2, BOARD_Z + 0.15), 0xe9ecef);
  kit.steel.add(place(new THREE.CylinderGeometry(0.014, 0.014, WING.z + WING.length / 2 + 0.03 - (BOARD_Z + 0.3), 10), WING.x, WING.y, (WING.z + WING.length / 2 + 0.03 + BOARD_Z + 0.3) / 2, Math.PI / 2), STEEL);
  caption('Spacecraft: solar panel wing', WING.x, TOP + 1.12, 1.25);
  // the screen that catches the light that misses the wing
  kit.paint.box(0.03, 0.56, 0.16, SCREEN_X + 0.015, LAMP.y, LAMP.z, 0x30343c);
  kit.steel.cyl(0.02, 0.02, LAMP.y - 0.28 - TOP, SCREEN_X + 0.015, TOP, LAMP.z, STEEL, 8);

  /* the change-over switch, the power meter and the bulb, wired up on the board */
  kit.paint.box(0.3, 0.13, 0.03, SWITCH.x, SWITCH.y + 0.02, BOARD_Z + 0.015, 0x3a4150);
  for (const s of [-1, 1]) kit.steel.box(0.035, 0.035, 0.03, SWITCH.x + s * 0.1, SWITCH.y + 0.14, BOARD_Z + 0.045, 0xc9a24a);
  kit.steel.add(place(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 12), SWITCH.x, SWITCH.y, BOARD_Z + 0.04, Math.PI / 2), STEEL);
  caption('Solar panel', SWITCH.x - 0.23, SWITCH.y + 0.26, 0.42, 0.07);
  caption('Fuel cell', SWITCH.x + 0.19, SWITCH.y + 0.26, 0.34, 0.07);
  wire([WING.x, WING.y - 0.16], [WING.x, TOP + 0.3]);
  wire([WING.x, TOP + 0.3], [SWITCH.x - 0.1, TOP + 0.3]);
  wire([SWITCH.x - 0.1, TOP + 0.3], [SWITCH.x - 0.1, SWITCH.y + 0.13]);
  wire([SWITCH.x + 0.1, SWITCH.y + 0.13], [SWITCH.x + 0.1, TOP + 0.3]);
  wire([SWITCH.x + 0.1, TOP + 0.3], [CELL.x - 0.1, TOP + 0.3]);
  kit.paint.beam([CELL.x - 0.1, TOP + 0.3, BOARD_Z + 0.008], [CELL.x - 0.1, TOP + 0.3, CELL.z - CELL.d / 2], 0.014, WIRE);
  wire([SWITCH.x, SWITCH.y - 0.02], [SWITCH.x, TOP + 0.16]);
  wire([SWITCH.x, TOP + 0.16], [METER.x, TOP + 0.16]);
  wire([METER.x, TOP + 0.16], [METER.x, METER.y - METER.r]);
  kit.paint.add(place(new THREE.CylinderGeometry(METER.r + 0.015, METER.r + 0.015, 0.05, 32), METER.x, METER.y, BOARD_Z + 0.025, Math.PI / 2), DARK);
  kit.plates.add(METER.r * 2, METER.r * 2, [METER.x, METER.y, BOARD_Z + 0.052], (c, w) => {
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
      // 0 W at the lower left, 25 W at the lower right, clockwise over the top
      const a = Math.PI * 0.75 + (Math.PI * 1.5 * k) / 10;
      const long = k % 2 === 0;
      c.lineWidth = r * (long ? 0.05 : 0.025);
      c.beginPath();
      c.moveTo(r + Math.cos(a) * r * 0.92, r + Math.sin(a) * r * 0.92);
      c.lineTo(r + Math.cos(a) * r * (long ? 0.76 : 0.83), r + Math.sin(a) * r * (long ? 0.76 : 0.83));
      c.stroke();
      if (long) {
        c.font = `800 ${r * 0.2}px ${BODY}`;
        c.fillText(String(k * 2.5), r + Math.cos(a) * r * 0.58, r + Math.sin(a) * r * 0.58);
      }
    }
    c.font = `800 ${r * 0.24}px ${FONT}`;
    c.fillText('W', r, r * 0.66);
    c.font = `800 ${r * 0.14}px ${BODY}`;
    c.fillText('power', r, r * 1.56);
  }, { px: 520 });
  kit.paint.cyl(0.07, 0.08, 0.07, BULB.x, TOP, BULB.z, DARK, 14);
  kit.steel.cyl(0.03, 0.03, 0.06, BULB.x, TOP + 0.07, BULB.z, 0xc9a24a, 12);
  kit.paint.beam([METER.x, TOP + 0.16, BOARD_Z + 0.008], [METER.x, TOP + 0.02, BULB.z - 0.08], 0.014, WIRE);

  /* the fuel cell: a block with two gas ports on top and a spout over a beaker */
  kit.paint.box(CELL.w, CELL.h, CELL.d, CELL.x, TOP + CELL.h / 2, CELL.z, 0x3f4a5a);
  for (const s of [-1, 1]) kit.steel.box(0.03, CELL.h + 0.02, CELL.d + 0.02, CELL.x + s * (CELL.w / 2 + 0.015), TOP + CELL.h / 2, CELL.z, STEEL);
  for (const gas of ['hydrogen', 'oxygen'] as const) {
    kit.steel.cyl(0.026, 0.026, 0.05, PORT[gas][0], TOP + CELL.h, CELL.z, GAS_COLOUR[gas], 12);
    kit.paint.cyl(0.045, 0.045, 0.012, PORT[gas][0], TOP + CELL.h, CELL.z, GAS_COLOUR[gas], 14);
  }
  kit.plates.add(CELL.w - 0.04, CELL.h - 0.04, [CELL.x, TOP + CELL.h / 2, CELL.z + CELL.d / 2 + 0.002], (c, w, h) => {
    c.fillStyle = '#e8eef6';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.17}px ${BODY}`;
    c.fillStyle = '#b02a20';
    c.fillText('H₂ in', w * 0.24, h * 0.16);
    c.fillStyle = '#1f55ad';
    c.fillText('O₂ in', w * 0.76, h * 0.16);
    c.fillStyle = '#14213a';
    c.font = `800 ${h * 0.25}px ${FONT}`;
    c.fillText('Fuel cell', w / 2, h * 0.5);
    c.font = `800 ${h * 0.15}px ${BODY}`;
    c.textAlign = 'left';
    c.fillText('← water out', w * 0.05, h * 0.84);
  }, { px: 620 });
  kit.steel.beam([CELL.x - CELL.w / 2 - 0.03, SPOUT_Y, BEAKER.z], [BEAKER.x, SPOUT_Y, BEAKER.z], 0.022, STEEL);
  kit.steel.box(0.022, 0.03, 0.022, BEAKER.x, SPOUT_Y - 0.015, BEAKER.z, STEEL);

  /* the gas cylinders, the regulator across their tops and its valve */
  for (const gas of ['hydrogen', 'oxygen'] as const) {
    const x = TANK[gas];
    kit.paint.cyl(0.085, 0.085, 0.52, x, TOP, TANK_Z, GAS_COLOUR[gas], 18);
    kit.paint.add(place(new THREE.SphereGeometry(0.085, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), x, TOP + 0.52, TANK_Z), GAS_COLOUR[gas]);
    kit.steel.cyl(0.02, 0.02, 0.1, x, TOP + 0.58, TANK_Z, STEEL, 8);
    kit.plates.add(0.13, 0.1, [x, TOP + 0.3, TANK_Z + 0.087], (c, w, h) => {
      c.fillStyle = '#f6f3ea';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.62}px ${BODY}`;
      c.fillText(gas === 'hydrogen' ? 'H₂' : 'O₂', w / 2, h / 2);
    }, { px: 700 });
    kit.steel.cyl(0.016, 0.016, 0.05, HOSE_FROM[gas][0], HOSE_FROM[gas][1], HOSE_FROM[gas][2], GAS_COLOUR[gas], 8);
  }
  kit.paint.box(0.42, 0.12, 0.16, REG.x, REG.y, REG.z, 0x3a4150);
  kit.steel.add(place(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), VALVE.x, VALVE.y, VALVE.z - 0.04, Math.PI / 2), STEEL);
  kit.steel.add(place(new THREE.TorusGeometry(VALVE.radius, 0.014, 8, 22), VALVE.x, VALVE.y, VALVE.z), 0xe2a51f);
  caption('Hydrogen and oxygen', REG.x - 0.14, TOP + 1.12, 0.9);
  caption('gas valve', REG.x, TOP + 0.93, 0.42, 0.065);

  /* ---- the beaker: clear glass of its own (the campus's window glass mirrors the sky) ---- */
  const beakerGeo = place(new THREE.CylinderGeometry(BEAKER.r, BEAKER.r * 0.92, BEAKER.h, 20, 1, true), BEAKER.x, TOP + BEAKER.h / 2, BEAKER.z);
  const beakerMat = new THREE.MeshStandardMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const beaker = new THREE.Mesh(beakerGeo, beakerMat);
  beaker.name = 'beaker';
  beaker.renderOrder = 3;
  object.add(beaker);

  /* ---- the bulb: it lights, so it has a material of its own ---- */
  const bulbGeo = new THREE.SphereGeometry(0.06, 18, 12);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x6b5a45, roughness: 0.35, emissive: 0xffc83a, emissiveIntensity: 0 });
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.name = 'bulb';
  bulb.position.set(BULB.x, BULB.y, BULB.z);
  object.add(bulb);

  /* ---- everything else that moves: one instanced mesh of boxes ---- */
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.3 });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, BOXES);
  boxes.name = 'solar-parts';
  boxes.castShadow = false;
  boxes.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const d = new THREE.Vector3();
  const a0 = new THREE.Vector3();
  const a1 = new THREE.Vector3();
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const c = new THREE.Color();
  /** a box turned about the z axis */
  const box = (index: number, x: number, y: number, z: number, w: number, h: number, dp: number, turn = 0) => {
    m.compose(p.set(x, y, z), q.setFromAxisAngle(Z, turn), s.set(w, h, dp));
    boxes.setMatrixAt(index, m);
    boxes.instanceMatrix.needsUpdate = true;
  };
  /** a square bar from one point to another */
  const bar = (index: number, from: THREE.Vector3, to: THREE.Vector3, thick: number) => {
    d.copy(to).sub(from);
    const len = d.length();
    m.compose(p.copy(from).add(to).multiplyScalar(0.5), q.setFromUnitVectors(X, d.normalize()), s.set(len + thick * 0.4, thick, thick));
    boxes.setMatrixAt(index, m);
    boxes.instanceMatrix.needsUpdate = true;
  };
  const colours: number[] = new Array<number>(BOXES).fill(STEEL);
  colours[I.wing] = 0x1b3f92;
  colours[I.wing + 1] = 0xb8bec6;
  for (let k = 2; k < 7; k++) colours[I.wing + k] = 0xcfd6de;
  colours[I.needle] = 0xd8402c;
  colours[I.lever] = 0xe9ecef;
  colours[I.lever + 1] = 0xd8402c;
  for (const [k, gas] of (['hydrogen', 'oxygen'] as const).entries()) {
    colours[I.plug + k] = GAS_COLOUR[gas];
    for (let n = 0; n < SEGS; n++) colours[I.hose + k * SEGS + n] = GAS_COLOUR[gas];
  }
  colours[I.valve] = colours[I.valve + 1] = 0xe2a51f;
  colours[I.drop] = colours[I.water] = 0x4aa8e0;
  colours.forEach((hex, i) => boxes.setColorAt(i, c.setHex(hex)));
  if (boxes.instanceColor) boxes.instanceColor.needsUpdate = true;
  object.add(boxes);

  const setWing = (angle: number) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // a piece of the wing, given in the wing's own frame: ox along the lit face's inward normal, oy across the wing
    const part = (index: number, ox: number, oy: number, oz: number, w: number, h: number, dp: number) =>
      box(index, WING.x + ox * cos - oy * sin, WING.y + ox * sin + oy * cos, WING.z + oz, w, h, dp, angle);
    part(I.wing, -0.006, 0, 0, 0.012, WING.width, WING.length);
    part(I.wing + 1, 0.006, 0, 0, 0.012, WING.width + 0.012, WING.length + 0.012);
    for (const [k, oy] of [-0.1, 0, 0.1].entries()) part(I.wing + 2 + k, -0.0135, oy, 0, 0.004, 0.007, WING.length);
    for (const [k, oz] of [-0.083, 0.083].entries()) part(I.wing + 5 + k, -0.0135, 0, oz, 0.004, WING.width, 0.007);
  };
  const setMeter = (watts: number) => {
    // seen from the front, 0 W is at the lower left and the needle swings clockwise over the top
    const a = Math.PI * 1.25 - Math.PI * 1.5 * Math.max(0, Math.min(1, watts / 25));
    box(I.needle, METER.x + Math.cos(a) * 0.07, METER.y + Math.sin(a) * 0.07, BOARD_Z + 0.064, 0.16, 0.014, 0.008, a);
  };
  const setSwitch = (lean: number) => {
    const a = -0.62 * Math.max(-1, Math.min(1, lean));
    box(I.lever, SWITCH.x - Math.sin(a) * 0.08, SWITCH.y + Math.cos(a) * 0.08, SWITCH.z + 0.012, 0.026, 0.19, 0.016, a);
    box(I.lever + 1, SWITCH.x - Math.sin(a) * 0.19, SWITCH.y + Math.cos(a) * 0.19, SWITCH.z + 0.02, 0.06, 0.06, 0.05, a);
  };
  const setValve = (angle: number) => {
    for (const k of [0, 1]) box(I.valve + k, VALVE.x, VALVE.y, VALVE.z, VALVE.radius * 2, 0.016, 0.016, angle + (k * Math.PI) / 2);
  };
  const setDrop = (fall: number | null) => {
    if (fall === null) box(I.drop, BEAKER.x, TOP - 0.2, BEAKER.z, 0.001, 0.001, 0.001);
    else box(I.drop, BEAKER.x, SPOUT_Y - 0.04 - (SPOUT_Y - 0.06 - TOP) * fall * fall, BEAKER.z, 0.012, 0.018, 0.012);
  };
  const setWater = (grams: number) => {
    // drawn deeper than life, or it could not be seen: 0.02 g would wet the bottom of the beaker and no more
    const depth = grams <= 0 ? 0.0005 : Math.min(0.03, 0.004 + grams * 0.1);
    box(I.water, BEAKER.x, TOP + 0.002 + depth / 2, BEAKER.z, BEAKER.r * 1.25, depth, BEAKER.r * 1.25);
  };

  /* ---- unseen shapes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grabGeo = new THREE.BoxGeometry(1, 1, 1);
  const grab = (x: number, y: number, z: number, w: number, h: number, dp: number) => {
    const g = new THREE.Mesh(grabGeo, unseen);
    g.position.set(x, y, z);
    g.scale.set(w, h, dp);
    object.add(g);
    return g;
  };
  const wing = grab(WING.x, WING.y, WING.z, WING.width + 0.04, WING.width + 0.04, WING.length);
  const lever = grab(SWITCH.x, SWITCH.y + 0.1, SWITCH.z + 0.02, 0.32, 0.3, 0.08);
  const plugs: Record<Gas, THREE.Object3D> = { hydrogen: grab(0, 0, 0, 0.1, 0.14, 0.1), oxygen: grab(0, 0, 0, 0.1, 0.14, 0.1) };
  const valve = grab(VALVE.x, VALVE.y, VALVE.z, VALVE.radius * 2 + 0.05, VALVE.radius * 2 + 0.05, 0.06);

  const setPlug = (which: Gas, x: number, y: number, z: number) => {
    const k = which === 'hydrogen' ? 0 : 1;
    box(I.plug + k, x, y, z, 0.05, 0.09, 0.05);
    plugs[which].position.set(x, y, z);
    // the hose: a curve that leaves the regulator downwards and comes into the top of the plug from above
    const [fx, fy, fz] = HOSE_FROM[which];
    const ty = y + 0.045;
    const reach = Math.hypot(x - fx, ty - fy, z - fz);
    const point = (t: number, out: THREE.Vector3) => {
      const u = 1 - t;
      const b0 = u * u * u;
      const b1 = 3 * u * u * t;
      const b2 = 3 * u * t * t;
      const b3 = t * t * t;
      return out.set(
        b0 * fx + b1 * fx + b2 * x + b3 * x,
        b0 * fy + b1 * (fy - 0.1 - reach * 0.25) + b2 * (ty + 0.12 + reach * 0.2) + b3 * ty,
        b0 * fz + b1 * (fz + 0.12) + b2 * (z + 0.03) + b3 * z,
      );
    };
    for (let n = 0; n < SEGS; n++) bar(I.hose + k * SEGS + n, point(n / SEGS, a0), point((n + 1) / SEGS, a1), 0.022);
  };

  setWing((SOLAR.startAngle * Math.PI) / 180);
  setMeter(0);
  setSwitch(-1);
  setValve(0);
  setDrop(null);
  setWater(0);
  setPlug('hydrogen', ...REST.hydrogen);
  setPlug('oxygen', ...REST.oxygen);

  const rig: SolarRig = {
    root: object,
    wing,
    lever,
    plugs,
    valve,
    frame(which, centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      if (which === 'wing') centre.set(WING.x, WING.y, WING.z);
      else centre.set(VALVE.x, VALVE.y, VALVE.z);
      centre.applyMatrix4(object.matrixWorld);
      axis.set(0, 0, 1).transformDirection(object.matrixWorld);
      zero.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    setWing,
    setMeter,
    setBulb(level) {
      const on = Math.max(0, Math.min(1, level));
      bulbMat.emissiveIntensity = on * 2.6;
      bulbMat.color.setHex(on > 0.02 ? 0xffe9a8 : 0x6b5a45);
    },
    setSwitch,
    setPlug,
    port: (which) => PORT[which],
    rest: (which) => REST[which],
    setValve,
    setDrop,
    setWater,
    beam: { x0: LAMP.lens, x1: SCREEN_X, y: LAMP.y, z: [WING.z], px: WING.x },
    pivot: [SWITCH.x, SWITCH.y, SWITCH.z],
    toLocal(v) {
      object.updateWorldMatrix(true, false);
      return object.worldToLocal(v);
    },
    toWorld(x, y, z, out) {
      object.updateWorldMatrix(true, false);
      return out.set(x, y, z).applyMatrix4(object.matrixWorld);
    },
    front(out) {
      object.updateWorldMatrix(true, false);
      return out.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    tags: {
      meter: [METER.x, METER.y + METER.r + 0.03, BOARD_Z + 0.06],
      wing: [WING.x, WING.y + WING.width / 2 + 0.08, WING.z],
      beaker: [BEAKER.x, TOP + BEAKER.h + 0.04, BEAKER.z],
      cell: [CELL.x, TOP + CELL.h + 0.2, CELL.z],
    },
    setHighlight(on) {
      boxMat.emissive.setHex(on ? 0x120e08 : 0x000000);
    },
  };

  return {
    object,
    rig,
    shot: { position: [-2.1, 2.0, 5.8], target: [0.35, 1.5, 0], fov: 34 },
    dispose() {
      beakerGeo.dispose();
      beakerMat.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      boxes.geometry.dispose();
      boxMat.dispose();
      boxes.dispose();
      grabGeo.dispose();
      unseen.dispose();
    },
  };
}
