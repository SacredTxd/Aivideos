// The electromagnet crane: a coil hangs from a small gantry over a tray of paper clips. Two cores (soft iron and
// steel) stand on the left and go up into the coil from below; a winder on the gantry's left post winds wire on
// to the coil. On the right are a knife switch, a battery holder that turns round on a pivot, two spare cells
// and an ammeter with its zero in the middle. A compass needle, standing on edge, is fixed beside the top of the
// coil. The magnet itself is pulled down to the tray and lifted.
// Built around its own origin: the visitor stands on the +z side, looking east, so north is to their left.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { MAGNET } from '../../../stations/sims/power/power-electromagnet.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { OwnPlates } from './kit/own-plates';
import { fitText } from '../../../core/lettering';

type XYZ = [number, number, number];

export interface CranePose {
  /** the magnet: 0 down at the tray, 1 up */
  height: number;
  /** the middle of each core */
  iron: XYZ;
  steel: XYZ;
  /** wire on the coil, in turns (may be part of a turn), and whether the winder is running */
  turns: number;
  winding: boolean;
  /** how far the winder's handle has turned, clockwise as the visitor sees it, in radians */
  crank: number;
  /** the battery holder: 0 with its positive end on the left, π turned round */
  battery: number;
  /** the two spare cells: their middles, how far each has turned with the holder, and whether each is in its place there */
  cells: { at: XYZ; turn: number; home: boolean }[];
  /** the switch: 0 open, 1 closed */
  blade: number;
  /** the ammeter's needle, in amperes; negative when the current is reversed */
  amps: number;
  /** the compass needle's direction, in radians anticlockwise from the visitor's right */
  compass: number;
  /** each clip: 0 lying in the tray, 1 on the magnet */
  clips: number[];
}

export interface CraneRig {
  /** the exhibit itself: its matrix takes its own x, y and z to the world */
  root: THREE.Object3D;
  /** what the hand takes hold of */
  iron: THREE.Object3D;
  steel: THREE.Object3D;
  crank: THREE.Object3D;
  magnet: THREE.Object3D;
  blade: THREE.Object3D;
  battery: THREE.Object3D;
  cells: THREE.Object3D[];
  /** the middle of the winder's handle circle, its axis (towards the visitor) and the direction of angle zero, in world space */
  axis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  spots: {
    /** the middle of each core on its stand, and just under the coil when that is up, in front of it and in line with it */
    rack: { iron: XYZ; steel: XYZ };
    front: XYZ;
    under: XYZ;
    /** the middle of a core in the coil, for a height from 0 to 1 */
    seat(height: number): XYZ;
    /** how far the magnet travels, in metres */
    travel: number;
    /** the compass, from the core's axis, and above the core's top and bottom ends for a height */
    compass(height: number): { dx: number; fromTop: number; fromBottom: number };
    /** each spare cell on its shelf, its place in the holder when that has turned by an angle, and the middle of the holder */
    shelf: XYZ[];
    slot(i: number, battery: number): XYZ;
    holder: XYZ;
    /** the switch: its hinge, its length to the handle and its open angle */
    hinge: XYZ;
    bladeLength: number;
    bladeOpen: number;
  };
  pose(p: CranePose): void;
  reset(): void;
  tags: { top: THREE.Object3D; bottom: THREE.Object3D; load: THREE.Object3D; ammeter: THREE.Object3D; coil: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const TOP = 0.7;
/** the core's lower end when the magnet is down and when it is up */
const LOW = 0.79;
const HIGH = 1.32;
const CORE = { r: 0.066, h: 0.5 };
const COIL = { from: 0.1, len: 0.32, r: 0.094, flange: 0.2, plate: 0.025 };
const WIRE = { perLayer: 10, layers: 4, seg: 16, r: 0.1, step: 0.018 };
const POST = 0.74;
const BEAM = 2.24;
const RACK: { iron: XYZ; steel: XYZ } = { iron: [-1.66, TOP + 0.06 + CORE.h / 2, 0.06], steel: [-1.36, TOP + 0.06 + CORE.h / 2, 0.06] };
const REEL: XYZ = [-1.0, 1.56, 0.1];
const HANDLE = 0.15;
const COMPASS = { x: 0.47, y: HIGH + CORE.h, z: 0, r: 0.15 };
const HOLDER: XYZ = [1.5, TOP + 0.145, 0.28];
const CELL = { r: 0.062, len: 0.2, gap: 0.212 };
const SHELF: XYZ[] = [
  [1.42, 1.115, -0.22],
  [1.68, 1.115, -0.22],
];
const HINGE: XYZ = [0.8, TOP + 0.1, 0.38];
const BLADE = 0.27;
const OPEN = 1.05;
const AMMETER = { x: 1.2, y: 1.62, z: -0.24, w: 0.56, h: 0.38, full: 2, pivot: 0.05, needle: 0.23, sweep: 1.9 };
const DARK = 0x2a2f38;
const BRASS = 0xd8a24a;
const STEEL_GREY = 0x8b929b;
const LEAD = 0x23262b;
const COPPER = 0xc9773a;
const YELLOW = 0xe2a51f;
const RED = 0xc0392b;
const IRON_HEX = 0x4d535b;
const STEEL_HEX = 0xc9d3dc;

/** wire wound round the coil in four layers of ten turns: one long ridge, anticlockwise from above as it goes on, so that part of it can be drawn */
function winding(): THREE.BufferGeometry {
  const { perLayer, layers, seg, r, step } = WIRE;
  const w = (COIL.len - COIL.plate * 2) / perLayer / 2;
  const pos: number[] = [];
  const index: number[] = [];
  const total = perLayer * layers * seg;
  for (let i = 0; i <= total; i++) {
    const p = windAt(i / seg, r, step);
    const a = (i / seg) * Math.PI * 2;
    for (const [dr, dy] of [[0, -w], [step, 0], [0, w]]) pos.push((p.r + dr) * Math.cos(a), p.y + dy, -(p.r + dr) * Math.sin(a));
    if (i === total) break;
    const k = i * 3;
    index.push(k, k + 3, k + 4, k, k + 4, k + 1, k + 1, k + 4, k + 5, k + 1, k + 5, k + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** the radius and height (above the coil's lower plate) of the wire after so many turns */
function windAt(turns: number, r = WIRE.r, step = WIRE.step): { r: number; y: number } {
  const layer = Math.min(WIRE.layers - 1, Math.max(0, Math.ceil(turns / WIRE.perLayer - 1e-6) - 1));
  const f = turns / WIRE.perLayer - layer;
  const len = COIL.len - COIL.plate * 2;
  const w = len / WIRE.perLayer / 2;
  return { r: r + layer * step, y: w + (layer % 2 ? 1 - f : f) * (len - w * 2) };
}

/** a paper clip standing up: one wire bent into a long loop with a shorter one inside it, as seven straight bars */
function clipShape(): THREE.BufferGeometry {
  const t = 0.0105;
  const path: [number, number][] = [[-0.03, -0.035], [-0.03, 0.075], [0.03, 0.075], [0.03, -0.075], [-0.016, -0.075], [-0.016, 0.053], [0.016, 0.053], [0.016, -0.035]];
  const bars: THREE.BufferGeometry[] = [];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    bars.push(place(new THREE.BoxGeometry(Math.abs(bx - ax) + t, Math.abs(by - ay) + t, t), (ax + bx) / 2, (ay + by) / 2, 0));
  }
  const g = merge(bars);
  for (const b of bars) b.dispose();
  return g;
}

export function build(kit: ExhibitKit): Exhibit<CraneRig> {
  const object = new THREE.Group();
  // the printed plates are on a texture of this exhibit's own: the hall's shared one is full
  const plates = new OwnPlates('power-electromagnet-plates', 1024, 384);

  /* ---- the bench ---- */
  kit.stone.box(3.76, TOP - 0.08, 1.0, 0, (TOP - 0.08) / 2, 0, 0xb9b4a8);
  kit.timber.box(3.96, 0.08, 1.2, 0, TOP - 0.04, 0, 0xc8a878);
  kit.colliders.push(boxCollider(0, 1.15, 0, 4.0, 2.3, 1.3));

  /* ---- the gantry, with the name board above it ---- */
  for (const s of [-1, 1]) {
    kit.paint.box(0.08, BEAM - TOP + 0.1, 0.08, s * POST, TOP + (BEAM - TOP + 0.1) / 2, 0, 0xe2a51f);
    kit.paint.box(0.2, 0.04, 0.34, s * POST, TOP + 0.02, 0, DARK);
  }
  kit.paint.box(POST * 2 + 0.3, 0.1, 0.1, 0, BEAM, 0, YELLOW);
  kit.paint.box(0.26, 0.1, 0.16, 0, BEAM - 0.08, 0, DARK);
  kit.paint.box(1.76, 0.3, 0.05, 0, BEAM + 0.22, 0, 0x17384a);
  // the tray
  kit.paint.box(0.98, 0.02, 0.52, 0, TOP + 0.01, 0.02, 0x3d5a6b);
  for (const s of [-1, 1]) {
    kit.paint.box(0.98, 0.045, 0.02, 0, TOP + 0.022, 0.02 + s * 0.26, 0x2f4756);
    kit.paint.box(0.02, 0.045, 0.52, s * 0.48, TOP + 0.022, 0.02, 0x2f4756);
  }
  // the stand for the cores
  kit.timber.box(0.6, 0.06, 0.24, (RACK.iron[0] + RACK.steel[0]) / 2, TOP + 0.03, RACK.iron[2], 0x8a6a45);
  // the winder's bracket on the left post
  kit.steel.box(Math.abs(REEL[0]) - POST + 0.06, 0.06, 0.05, (REEL[0] - POST) / 2, REEL[1], -0.02, STEEL_GREY);
  kit.steel.add(place(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), REEL[0], REEL[1], 0.11, Math.PI / 2), STEEL_GREY);
  // the compass on its arm from the right post
  kit.steel.box(POST - COMPASS.x, 0.03, 0.03, (POST + COMPASS.x) / 2, COMPASS.y, -0.04, STEEL_GREY);
  kit.steel.add(place(new THREE.CylinderGeometry(COMPASS.r + 0.015, COMPASS.r + 0.015, 0.03, 24), COMPASS.x, COMPASS.y, COMPASS.z - 0.012, Math.PI / 2), BRASS);

  /* ---- the circuit: battery holder's pivot and contacts, switch, resistor, ammeter, shelf and wires ---- */
  const [hx, , hz] = HOLDER;
  kit.paint.cyl(0.15, 0.17, 0.035, hx, TOP, hz, DARK, 16);
  for (const s of [-1, 1]) kit.steel.box(0.022, 0.17, 0.12, hx + s * 0.362, TOP + 0.085, hz, BRASS);
  kit.paint.box(0.42, 0.03, 0.16, HINGE[0] + 0.12, TOP + 0.015, HINGE[2], 0x5a2f28);
  kit.steel.box(0.04, 0.09, 0.07, HINGE[0], TOP + 0.07, HINGE[2], BRASS);
  for (const dz of [-0.022, 0.022]) kit.steel.box(0.05, 0.09, 0.014, HINGE[0] + BLADE - 0.05, TOP + 0.07, HINGE[2] + dz, BRASS);
  kit.timber.box(0.62, 0.03, 0.17, (SHELF[0][0] + SHELF[1][0]) / 2, SHELF[0][1] - CELL.r - 0.015, SHELF[0][2], 0x8a6a45);
  for (const s of [-1, 1]) kit.steel.box(0.03, 0.34, 0.03, (SHELF[0][0] + SHELF[1][0]) / 2 + s * 0.28, TOP + 0.17, SHELF[0][2], STEEL_GREY);
  const A = AMMETER;
  kit.steel.box(0.05, A.y - TOP, 0.05, A.x - 0.16, TOP + (A.y - TOP) / 2, A.z - 0.04, STEEL_GREY);
  kit.paint.box(A.w + 0.06, A.h + 0.06, 0.05, A.x, A.y, A.z - 0.03, 0x30506b);
  const wire = (...points: XYZ[]) => {
    for (let i = 1; i < points.length; i++) kit.paint.beam(points[i - 1], points[i], 0.016, LEAD);
  };
  const Z = 0.056;
  // battery's left contact to the switch, on to the right post, up it and along the beam to the coil's lower end
  wire([hx - 0.37, TOP + 0.02, hz + 0.03], [HINGE[0] + BLADE - 0.03, TOP + 0.04, HINGE[2]]);
  wire([HINGE[0], TOP + 0.04, HINGE[2]], [POST - 0.02, TOP + 0.045, Z], [POST - 0.02, BEAM - 0.02, Z], [0.235, BEAM - 0.02, Z]);
  // the coil's upper end, along the beam and through the resistor to the ammeter, and back to the battery's right contact
  const rx = 0.98;
  wire([0.11, BEAM + 0.025, Z], [POST + 0.02, BEAM + 0.025, Z], [POST + 0.02, 1.3, Z], [rx - 0.1, 1.3, A.z]);
  kit.paint.box(0.24, 0.1, 0.08, rx, 1.3, A.z, 0xd9c7a0);
  wire([rx + 0.1, 1.3, A.z], [A.x + 0.02, 1.3, A.z], [A.x + 0.02, A.y - A.h / 2, A.z]);
  wire([A.x + 0.16, A.y - A.h / 2, A.z], [A.x + 0.16, 1.36, A.z], [1.88, 1.36, A.z], [1.88, TOP + 0.02, A.z], [hx + 0.37, TOP + 0.02, hz - 0.03]);

  /* ---- printed plates ---- */
  const lines = (rows: string[], back: string, colour: string, bold = 0) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    rows.forEach((row, i) => {
      const size = rows.length === 1 ? h * 0.62 : (h / rows.length) * (i === bold ? 0.74 : 0.64);
      c.font = i === bold ? `800 ${size}px ${FONT}` : `600 ${size}px ${BODY}`;
      fitText(c, row, w / 2, (h * (i + 0.54)) / rows.length, w * 0.94);
    });
  };
  plates.add(1.7, 0.26, [0, BEAM + 0.22, 0.027], lines(['Electromagnet crane', `Lift ${MAGNET.target} clips, then let them go`], '#17384a', '#ffffff'), { px: 300 });
  plates.add(0.98, 0.11, [0, TOP + 0.045, 0.45], lines([`Lift ${MAGNET.target} clips, then let them go`], '#17384a', '#ffffff'), { px: 360, rx: -0.75 });
  kit.paint.add(place(new THREE.BoxGeometry(1.0, 0.12, 0.02), 0, TOP + 0.037, 0.44, -0.75), 0x17384a);
  plates.add(0.4, 0.14, [REEL[0] + 0.04, TOP + 0.055, 0.42], lines(['The numbers', 'are a model’s'], '#17384a', '#ffffff', -1), { px: 360, rx: -0.75 });
  kit.paint.add(place(new THREE.BoxGeometry(0.42, 0.15, 0.02), REEL[0] + 0.04, TOP + 0.047, 0.41, -0.75), 0x17384a);
  const CARD = { y: TOP + 0.055, z: 0.32 };
  plates.add(0.28, 0.11, [RACK.iron[0], CARD.y, CARD.z], lines(['Soft iron'], '#4d535b', '#ffffff'), { px: 380, rx: -0.6 });
  plates.add(0.28, 0.11, [RACK.steel[0], CARD.y, CARD.z], lines(['Steel'], '#dfe6ec', '#14213a'), { px: 380, rx: -0.6 });
  kit.paint.add(place(new THREE.BoxGeometry(0.6, 0.12, 0.02), (RACK.iron[0] + RACK.steel[0]) / 2, CARD.y - 0.009, CARD.z - 0.012, -0.6), DARK);
  plates.add(0.5, 0.17, [REEL[0] - 0.04, REEL[1] + 0.31, 0.02], lines(['1 turn of the handle', `winds on ${MAGNET.turnStep} turns`], '#f7f4ea', '#14213a', -1), { px: 400 });
  kit.paint.box(0.52, 0.19, 0.02, REEL[0] - 0.04, REEL[1] + 0.31, 0.008, DARK);
  kit.steel.box(0.03, 0.28, 0.02, REEL[0], REEL[1] + 0.12, -0.02, STEEL_GREY);
  plates.add(0.5, 0.15, [HINGE[0] + 0.1, TOP + 0.05, HINGE[2] + 0.15], lines(['Open it between lifts:', 'the coil gets warm'], '#f7f4ea', '#14213a', -1), { px: 400, rx: -0.8 });
  plates.add(0.26, 0.075, [COMPASS.x, COMPASS.y - COMPASS.r - 0.07, 0.01], lines(['Compass'], '#f7f4ea', '#14213a'), { px: 400 });
  kit.steel.box(0.03, 0.1, 0.012, COMPASS.x, COMPASS.y - COMPASS.r - 0.05, 0, BRASS);
  plates.add(0.24, 0.09, [rx, 1.3, A.z + 0.042], lines([`${MAGNET.ohms.toFixed(1)} Ω`], '#f7f4ea', '#14213a'), { px: 420 });
  plates.add(0.4, 0.08, [(SHELF[0][0] + SHELF[1][0]) / 2, SHELF[0][1] - CELL.r - 0.075, SHELF[0][2] + 0.09], lines([`Cells: ${MAGNET.cellVolts} V each`], '#f7f4ea', '#14213a'), { px: 380 });
  // the ammeter's face, with zero in the middle so that it shows which way the current flows
  plates.add(A.w, A.h, [A.x, A.y, A.z - 0.004], (c, w, h) => {
    const m = h / A.h;
    const px = w / 2;
    const py = h - A.pivot * m;
    c.fillStyle = '#f7f4ea';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const at = (v: number, r: number): [number, number] => {
      const a = (v / A.full / 2) * A.sweep;
      return [px + Math.sin(a) * r * m, py - Math.cos(a) * r * m];
    };
    c.lineWidth = Math.max(1.5, h * 0.014);
    c.beginPath();
    for (let i = 0; i <= 40; i++) c.lineTo(...at(-A.full + (i / 20) * A.full, A.needle));
    c.stroke();
    for (let i = 0; i <= 8; i++) {
      const v = -A.full + i * 0.5;
      const big = i % 2 === 0;
      c.lineWidth = Math.max(1, h * (big ? 0.018 : 0.01));
      c.beginPath();
      c.moveTo(...at(v, A.needle));
      c.lineTo(...at(v, A.needle + (big ? 0.028 : 0.016)));
      c.stroke();
      if (big) {
        c.font = `800 ${h * 0.13}px ${FONT}`;
        c.fillText(String(Math.abs(v)), ...at(v, A.needle + 0.066));
      }
    }
    c.font = `800 ${h * 0.2}px ${FONT}`;
    c.fillText('A', px, py - 0.1 * m);
  }, { px: 380 });
  // the compass's dial
  plates.add(COMPASS.r * 2, COMPASS.r * 2, [COMPASS.x, COMPASS.y, COMPASS.z + 0.005], (c, w) => {
    const m = w / 2;
    c.fillStyle = '#f7f4ea';
    c.beginPath();
    c.arc(m, m, m * 0.98, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14213a';
    c.lineWidth = Math.max(1, m * 0.03);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      c.beginPath();
      c.moveTo(m + Math.cos(a) * m * 0.93, m + Math.sin(a) * m * 0.93);
      c.lineTo(m + Math.cos(a) * m * (i % 4 ? 0.85 : 0.78), m + Math.sin(a) * m * (i % 4 ? 0.85 : 0.78));
      c.stroke();
    }
  }, { px: 420 });

  /* ---- everything that moves: boxes in one mesh, cylinders in another, the clips and the wire on the coil ---- */
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 2.6);
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const BOXES = [DARK, DARK, DARK, DARK, LEAD, LEAD, COPPER, COPPER, BRASS, YELLOW, RED, RED, STEEL_GREY, BRASS, BRASS, DARK, BRASS, BRASS, 0xf4e3a1, 0x14213a, 0x14213a, DARK, 0xf1ede2, 0xf1ede2];
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, BOXES.length);
  const rodMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.35 });
  const CELL_HEX = [0x23406b, BRASS, 0xc9ced4];
  const RODS = [0xe8e0cc, 0xb98a52, 0xb98a52, IRON_HEX, STEEL_HEX, ...CELL_HEX, ...CELL_HEX, ...CELL_HEX, COPPER, YELLOW, YELLOW, YELLOW];
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14), rodMat, RODS.length);
  const clipMat = new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.3, metalness: 0.45 });
  const clips = new THREE.InstancedMesh(clipShape(), clipMat, MAGNET.clips);
  const wireMat = new THREE.MeshStandardMaterial({ color: COPPER, roughness: 0.4, metalness: 0.4 });
  const coil = new THREE.Mesh(winding(), wireMat);
  const colour = new THREE.Color();
  BOXES.forEach((hex, i) => boxes.setColorAt(i, colour.setHex(hex)));
  RODS.forEach((hex, i) => rods.setColorAt(i, colour.setHex(hex)));
  for (const m of [boxes, rods, clips]) m.boundingSphere = sphere;
  object.add(boxes, rods, clips, coil);
  const printed = plates.build();
  if (printed) object.add(printed);

  /* ---- where each clip lies in the tray, and where it hangs: five on the core's end, then more on those ---- */
  const X = new THREE.Vector3(1, 0, 0);
  const UP = new THREE.Vector3(0, 1, 0);
  const TIERS = [5, 4, 3, 4];
  const rest: { p: THREE.Vector3; q: THREE.Quaternion }[] = [];
  const hung: { p: THREE.Vector3; q: THREE.Quaternion }[] = [];
  TIERS.forEach((many, tier) => {
    for (let k = 0; k < many; k++) {
      const i = hung.length;
      const a = ((k + tier * 0.5) / many) * Math.PI * 2 + 0.5;
      const r = 0.048 + tier * 0.014;
      const lean = 0.1 + tier * 0.07;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), lean).multiply(new THREE.Quaternion().setFromAxisAngle(UP, a + i * 1.3));
      hung.push({ p: new THREE.Vector3(Math.sin(a) * r, -0.066 - tier * 0.128, Math.cos(a) * r), q });
      const u = (i * 0.618034) % 1;
      const v = (i * 0.4142 + 0.2) % 1;
      rest.push({
        p: new THREE.Vector3((u - 0.5) * 0.74, TOP + 0.028 + (i % 3) * 0.011, 0.02 + (v - 0.5) * 0.34),
        q: new THREE.Quaternion().setFromAxisAngle(UP, i * 2.1).multiply(new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2)),
      });
    }
  });

  /* ---- unseen blocks the hand takes hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    object.add(m);
    return m;
  };
  const grips = {
    iron: proxy(CORE.r * 2 + 0.04, CORE.h, CORE.r * 2),
    steel: proxy(CORE.r * 2 + 0.04, CORE.h, CORE.r * 2),
    crank: proxy(0.1, 0.1, 0.12),
    magnet: proxy(0.44, 0.52, 0.4),
    blade: proxy(0.14, 0.12, 0.1),
    battery: proxy(0.16, 0.12, 0.1),
  };
  const cellGrips = SHELF.map(() => proxy(CELL.len + 0.02, CELL.r * 2 + 0.02, CELL.r * 2));
  grips.battery.position.set(hx, TOP + 0.07, hz + 0.2);
  const axle = new THREE.Object3D();
  axle.position.set(REEL[0], REEL[1], 0.3);
  object.add(axle);

  const tag = () => {
    const o = new THREE.Object3D();
    object.add(o);
    return o;
  };
  const tags = { top: tag(), bottom: tag(), load: tag(), ammeter: tag(), coil: tag() };
  tags.ammeter.position.set(A.x, A.y + A.h / 2 + 0.02, A.z);

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const NOQ = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const D = new THREE.Vector3();
  const box = (i: number, x: number, y: number, z: number, w: number, h: number, d: number, q = NOQ) => boxes.setMatrixAt(i, M.compose(P.set(x, y, z), q, S.set(w, h, d)));
  /** a thin square bar from one point to another */
  const bar = (i: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, thick: number) => {
    D.set(bx - ax, by - ay, bz - az);
    const len = Math.max(0.001, D.length());
    Q.setFromUnitVectors(UP, D.normalize());
    boxes.setMatrixAt(i, M.compose(P.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q, S.set(thick, len, thick)));
  };
  const hide = (i: number) => box(i, 0, TOP - 0.1, 0, 0.001, 0.001, 0.001);
  const rod = (i: number, x: number, y: number, z: number, r: number, h: number, q = NOQ) => rods.setMatrixAt(i, M.compose(P.set(x, y, z), q, S.set(r, h, r)));
  const yOf = (height: number) => LOW + (HIGH - LOW) * height;
  const seat = (height: number): XYZ => [0, yOf(height) + CORE.h / 2, 0];
  const seated = (at: XYZ, height: number) => Math.abs(at[0]) + Math.abs(at[2]) + Math.abs(at[1] - yOf(height) - CORE.h / 2) < 1e-4;
  const slot = (i: number, battery: number): XYZ => {
    // the first cell is at the positive end; the spares go in beside it
    const d = CELL.gap * i;
    return [hx + d * Math.cos(battery), HOLDER[1], hz - d * Math.sin(battery)];
  };
  const turnQ = new THREE.Quaternion();
  const layQ = new THREE.Quaternion();
  const cell = (i: number, at: XYZ, turn: number) => {
    // a cell lies with its positive cap pointing left when the holder has not been turned
    const dx = -Math.cos(turn);
    const dz = Math.sin(turn);
    layQ.setFromUnitVectors(UP, D.set(dx, 0, dz));
    const put = (k: number, along: number, r: number, len: number) => rod(5 + i * 3 + k, at[0] + dx * along, at[1], at[2] + dz * along, r, len, layQ);
    put(0, -0.022, CELL.r, 0.146);
    put(1, 0.068, CELL.r + 0.001, 0.036);
    put(2, 0.093, 0.022, 0.016);
  };
  const FORE = new THREE.Quaternion().setFromAxisAngle(X, Math.PI / 2);
  const ZED = new THREE.Vector3(0, 0, 1);

  const pose = (p: CranePose) => {
    const y = yOf(p.height);
    const foot = y + COIL.from;
    const head = foot + COIL.len;
    /* the magnet on its rope, and the coil's two leads from the beam */
    const cross = y + CORE.h + 0.05;
    box(0, 0, (cross + BEAM - 0.1) / 2, 0, 0.022, BEAM - 0.1 - cross, 0.022);
    for (const s of [-1, 1]) box(s < 0 ? 1 : 2, s * 0.125, (head + cross) / 2, 0, 0.02, cross - head, 0.03);
    box(3, 0, cross, 0, 0.27, 0.03, 0.05);
    bar(4, 0.11, BEAM + 0.02, 0.056, 0.17, head, 0.06, 0.013);
    bar(5, 0.235, BEAM - 0.02, 0.056, 0.215, foot + 0.01, 0.04, 0.013);
    rod(0, 0, (foot + head) / 2, 0, COIL.r, COIL.len - 0.01);
    rod(1, 0, foot + COIL.plate / 2, 0, COIL.flange, COIL.plate);
    rod(2, 0, head - COIL.plate / 2, 0, COIL.flange, COIL.plate);
    /* the wire: only the top layer and the one it lies on are drawn */
    coil.position.set(0, foot + COIL.plate, 0);
    const full = Math.ceil(p.turns / WIRE.perLayer - 1e-6) - 1;
    const from = Math.max(0, p.turns / WIRE.perLayer - full > 1 - 1e-6 ? full : full - 1);
    const steps = Math.round(p.turns * WIRE.seg);
    coil.geometry.setDrawRange(from * WIRE.perLayer * WIRE.seg * 12, (steps - from * WIRE.perLayer * WIRE.seg) * 12);
    const end = windAt(p.turns);
    const a = p.turns * Math.PI * 2;
    const ex = Math.cos(a) * (end.r + 0.01);
    const ez = -Math.sin(a) * (end.r + 0.01);
    bar(6, ex, foot + COIL.plate + end.y, ez, ex, head - 0.01, ez, 0.012);
    if (p.winding) bar(7, REEL[0], REEL[1] + 0.1, REEL[2], ex, foot + COIL.plate + end.y, ez + 0.02, 0.01);
    else hide(7);
    /* the winder: a drum of wire that thins as the coil grows, and its handle */
    const left = 0.075 + 0.04 * (1 - p.turns / MAGNET.maxTurns);
    turnQ.setFromAxisAngle(ZED, -p.crank);
    rod(14, REEL[0], REEL[1], REEL[2], left, 0.15, FORE);
    const kx = Math.sin(p.crank) * HANDLE;
    const ky = Math.cos(p.crank) * HANDLE;
    box(21, REEL[0] + kx / 2, REEL[1] + ky / 2, 0.23, 0.045, HANDLE + 0.05, 0.024, turnQ);
    rod(15, REEL[0] + kx, REEL[1] + ky, 0.3, 0.032, 0.12, FORE);
    for (const s of [-1, 1]) box(s < 0 ? 22 : 23, REEL[0] + s * kx * 0.38, REEL[1] + s * ky * 0.38, 0.178, 0.018, 0.04, 0.008, turnQ);
    grips.crank.position.set(REEL[0] + kx, REEL[1] + ky, 0.3);
    /* the two cores: one in the coil is held by its lower end */
    for (const [i, k] of [[3, 'iron'], [4, 'steel']] as const) {
      rod(i, p[k][0], p[k][1], p[k][2], CORE.r, CORE.h);
      const inCoil = seated(p[k], p.height);
      grips[k].position.set(p[k][0], inCoil ? p[k][1] - CORE.h / 2 + 0.045 : p[k][1], p[k][2]);
      grips[k].scale.set(1, inCoil ? 0.18 : 1, 1);
    }
    grips.magnet.position.set(0, foot + 0.22, 0);
    /* the battery holder and its cells */
    const c = Math.cos(p.battery);
    const s = Math.sin(p.battery);
    const at = (along: number, side: number): [number, number] => [hx + along * c + side * s, hz - along * s + side * c];
    turnQ.setFromAxisAngle(UP, p.battery);
    box(15, hx, TOP + 0.055, hz, 0.7, 0.035, 0.12, turnQ);
    for (const e of [-1, 1]) {
      const [x, z] = at(e * 0.338, 0);
      box(e < 0 ? 16 : 17, x, TOP + 0.13, z, 0.014, 0.15, 0.11, turnQ);
      const [bx, bz] = at(0, e * 0.15);
      rod(e < 0 ? 16 : 17, bx, TOP + 0.07, bz, 0.036, 0.1, layQ.copy(turnQ).multiply(FORE));
    }
    // the flag at the positive end, with its plus sign on both faces
    const [fx, fz] = at(-0.3, 0);
    box(18, fx, HOLDER[1] + 0.12, fz, 0.1, 0.1, 0.014, turnQ);
    box(19, fx, HOLDER[1] + 0.12, fz, 0.07, 0.018, 0.02, turnQ);
    box(20, fx, HOLDER[1] + 0.12, fz, 0.018, 0.07, 0.02, turnQ);
    cell(0, slot(-1, p.battery), p.battery);
    p.cells.forEach((k, i) => {
      cell(i + 1, k.at, k.turn);
      cellGrips[i].position.set(...k.at);
      cellGrips[i].rotation.y = k.turn;
      // a brass link bridges a place with no cell in it
      if (k.home) hide(13 + i);
      else {
        const [x, , z] = slot(i, p.battery);
        box(13 + i, x, HOLDER[1], z, CELL.gap, 0.02, 0.02, turnQ);
      }
    });
    /* the switch */
    const lift = OPEN * (1 - p.blade);
    turnQ.setFromAxisAngle(ZED, lift);
    box(8, HINGE[0] + (Math.cos(lift) * BLADE) / 2, HINGE[1] + (Math.sin(lift) * BLADE) / 2, HINGE[2], BLADE, 0.034, 0.014, turnQ);
    const tx = HINGE[0] + Math.cos(lift) * (BLADE + 0.05);
    const ty = HINGE[1] + Math.sin(lift) * (BLADE + 0.05);
    box(9, tx, ty, HINGE[2], 0.11, 0.05, 0.05, turnQ);
    grips.blade.position.set(tx, ty, HINGE[2]);
    /* the ammeter's needle and the compass needle, red at its north-seeking end */
    turnQ.setFromAxisAngle(ZED, -(Math.max(-A.full, Math.min(A.full, p.amps)) / A.full / 2) * A.sweep);
    P.set(0, A.needle / 2, 0).applyQuaternion(turnQ);
    box(10, A.x + P.x, A.y - A.h / 2 + A.pivot + P.y, A.z + 0.004, 0.012, A.needle, 0.006, turnQ);
    turnQ.setFromAxisAngle(ZED, p.compass);
    const nx = Math.cos(p.compass) * COMPASS.r * 0.39;
    const ny = Math.sin(p.compass) * COMPASS.r * 0.39;
    box(11, COMPASS.x + nx, COMPASS.y + ny, COMPASS.z + 0.022, COMPASS.r * 0.78, 0.032, 0.012, turnQ);
    box(12, COMPASS.x - nx, COMPASS.y - ny, COMPASS.z + 0.022, COMPASS.r * 0.78, 0.032, 0.012, turnQ);
    /* the clips: on the magnet, in the tray, or on the way */
    for (let i = 0; i < MAGNET.clips; i++) {
      const t = p.clips[i] ?? 0;
      P.copy(hung[i].p);
      P.y += y;
      P.lerpVectors(rest[i].p, P, t);
      Q.copy(rest[i].q).slerp(hung[i].q, t);
      clips.setMatrixAt(i, M.compose(P, Q, S.set(1, 1, 1)));
    }
    tags.top.position.set(-0.4, y + CORE.h - 0.04, 0.05);
    tags.bottom.position.set(-0.4, y - 0.05, 0.05);
    tags.load.position.set(0.42, y - 0.12, 0.05);
    tags.coil.position.set(0, (foot + head) / 2, COIL.flange + 0.03);
    for (const m of [boxes, rods, clips]) m.instanceMatrix.needsUpdate = true;
  };
  const REST: CranePose = {
    height: 1,
    iron: RACK.iron,
    steel: RACK.steel,
    turns: MAGNET.minTurns,
    winding: false,
    crank: 0,
    battery: 0,
    cells: SHELF.map((at) => ({ at, turn: 0, home: false })),
    blade: 0,
    amps: 0,
    compass: Math.PI,
    clips: [],
  };
  pose(REST);

  const m = new THREE.Matrix4();
  const rig: CraneRig = {
    root: object,
    ...grips,
    cells: cellGrips,
    axis(centre, axis, zero) {
      axle.updateWorldMatrix(true, false);
      m.copy(axle.matrixWorld);
      centre.setFromMatrixPosition(m);
      axis.setFromMatrixColumn(m, 2).normalize();
      zero.setFromMatrixColumn(m, 1).normalize();
    },
    spots: {
      rack: RACK,
      front: [0, TOP + 0.11 + CORE.h / 2, 0.36],
      under: [0, TOP + 0.11 + CORE.h / 2, 0],
      seat,
      travel: HIGH - LOW,
      compass: (height) => ({ dx: COMPASS.x, fromTop: COMPASS.y - yOf(height) - CORE.h, fromBottom: COMPASS.y - yOf(height) }),
      shelf: SHELF,
      slot,
      holder: HOLDER,
      hinge: HINGE,
      bladeLength: BLADE + 0.05,
      bladeOpen: OPEN,
    },
    pose,
    reset: () => pose(REST),
    tags,
    setHighlight(on) {
      boxMat.emissive.setHex(on ? 0x14100a : 0x000000);
    },
  };

  return {
    object,
    rig,
    // the game puts the target in the middle of the space the panel leaves free
    shot: { position: [0, 2.3, 4.5], target: [0, 1.42, 0], fov: 46 },
    dispose() {
      plates.dispose();
      for (const o of [boxes, rods, clips, coil, ...Object.values(grips), ...cellGrips]) o.geometry.dispose();
      for (const mat of [boxMat, rodMat, clipMat, wireMat, unseen]) mat.dispose();
    },
  };
}
