// The transformer bench and the model power line, on one long table in the switchyard.
// Left: an iron core with a fixed primary coil of 200 turns, three loose coils (100, 200 and 400 turns) on pegs,
// a supply box with an a.c./d.c. switch, a voltmeter and a lamp. The top of the core swings open so a coil can
// be lifted on to the open limb.
// Right: a model station, a line of pylons with a transformer at each end, and a model town. A big knife switch
// at each end sends the power straight on (DIRECT) or through that end's transformer.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText } from '../../../core/lettering';

export interface TransformerPose {
  /** each loose coil (100, 200 then 400 turns): where it is along the bench, and how far it is lifted (0 seated, 1 carried, 2 held high) */
  coils: { x: number; lift: number }[];
  /** the top of the core: 0 closed, 1 swung open */
  yoke: number;
  /** what the voltmeter's needle shows, in volts */
  volts: number;
  /** the supply's switch: 0 on a.c., 1 on d.c. */
  dc: number;
  /** the bench lamp, 0 to 1 */
  bulb: number;
  /** each knife switch's blade, in radians from upright, anticlockwise as the visitor sees it (so DIRECT is positive) */
  switches: [number, number];
  /** the town's lamps, 0 to 1 */
  town: number;
  /** how hot the line's conductors glow, 0 to 1 */
  heat: number;
}

export interface TransformerRig {
  /** what the hand takes hold of: the three loose coils, the supply's switch and the two knife switches' handles */
  coils: THREE.Object3D[];
  supply: THREE.Object3D;
  knives: [THREE.Object3D, THREE.Object3D];
  /** the line the coils are carried along: a point on it and its direction (to the visitor's right), in world space */
  rail(origin: THREE.Vector3, dir: THREE.Vector3): void;
  /** places along that line, in metres: each coil's peg, and the core's open limb */
  spots: { pegs: number[]; limb: number };
  /** a knife switch's pivot, the direction towards the visitor and straight up, in world space */
  pivot(which: 0 | 1, centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  /** how far a blade swings from upright to its jaws, in radians */
  throwAngle: number;
  pose(p: TransformerPose): void;
  tags: { primary: THREE.Object3D; meter: THREE.Object3D; coils: THREE.Object3D[]; line: THREE.Object3D; town: THREE.Object3D; stepUp: THREE.Object3D; stepDown: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const TOP = 0.85;
const LIMB_P = -2.72;
const LIMB_S = -1.92;
const PEGS = [-1.36, -0.88, -0.4];
/** the loose coils are as tall as they have turns */
const HEIGHTS = [0.18, 0.3, 0.46];
const CORE = 0x4a4f58;
const COPPER = 0xc9773a;
const STEEL = 0x8b929b;
const DARK = 0x2a2f38;
const YELLOW = 0xe2a51f;
const BRASS = 0xd8a24a;
const METER = { x: -1.45, z: -0.5, y: TOP + 0.8, w: 0.8, h: 0.52, pivot: 0.08, needle: 0.3, sweep: (Math.PI * 2) / 3, full: 30 };
const SUPPLY = { x: -3.12, z: 0.42 };
const BULB = { x: -0.72, z: -0.5, y: TOP + 0.6 };
const KNIFE = { x: [0.62, 2.3], z: 0.4, y: TOP + 0.1, blade: 0.3, grip: 0.35, throw: 1.2 };
/** the line: a transformer at each end and three pylons between */
const LINE = { x: [1.0, 1.45, 1.95, 2.45, 2.95], z: -0.3, apart: 0.12, low: TOP + 0.5, high: TOP + 0.72 };
const HOUSES: [number, number][] = [
  [2.85, 0.18],
  [3.05, 0.18],
  [3.25, 0.18],
  [2.85, 0.5],
  [3.05, 0.5],
  [3.25, 0.5],
];
const STREET: [number, number][] = [
  [2.95, 0.34],
  [3.15, 0.34],
];

export function build(kit: ExhibitKit): Exhibit<TransformerRig> {
  const object = new THREE.Group();

  /* ---- the table ---- */
  kit.stone.box(6.5, TOP - 0.08, 1.3, 0, (TOP - 0.08) / 2, 0, 0xb9b4a8);
  kit.timber.box(6.8, 0.08, 1.5, 0, TOP - 0.04, 0, 0xc8a878);
  kit.colliders.push(boxCollider(0, 0.75, 0, 6.9, 1.5, 1.6));

  /* ---- the bench transformer ---- */
  // the iron core: a bottom yoke and two limbs; the top yoke is a moving part
  kit.paint.box(0.94, 0.14, 0.14, (LIMB_P + LIMB_S) / 2, TOP + 0.07, 0, CORE);
  for (const x of [LIMB_P, LIMB_S]) kit.paint.box(0.14, 0.5, 0.14, x, TOP + 0.39, 0, CORE);
  kit.steel.add(place(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), LIMB_P, TOP + 0.64, 0, Math.PI / 2), STEEL);
  // the primary coil: 200 turns, the same size as the loose 200-turn coil
  kit.paint.cyl(0.19, 0.19, 0.3, LIMB_P, TOP + 0.14, 0, COPPER, 20);
  kit.paint.cyl(0.22, 0.22, 0.018, LIMB_P, TOP + 0.14, 0, 0x3a2a1c, 20);
  kit.paint.cyl(0.22, 0.22, 0.018, LIMB_P, TOP + 0.422, 0, 0x3a2a1c, 20);
  // the supply box and its leads to the primary coil
  kit.paint.box(0.4, 0.26, 0.3, SUPPLY.x, TOP + 0.13, SUPPLY.z, 0x30506b);
  kit.steel.beam([SUPPLY.x + 0.1, TOP + 0.02, SUPPLY.z - 0.15], [LIMB_P - 0.05, TOP + 0.2, 0.19], 0.016, 0x8a2a22);
  kit.steel.beam([SUPPLY.x + 0.16, TOP + 0.02, SUPPLY.z - 0.15], [LIMB_P + 0.05, TOP + 0.36, 0.19], 0.016, 0x23262b);
  // the pegs the loose coils stand on
  for (const x of PEGS) {
    kit.paint.cyl(0.24, 0.24, 0.03, x, TOP, 0, DARK, 20);
    kit.steel.cyl(0.03, 0.03, 0.14, x, TOP + 0.03, 0, STEEL, 10);
  }
  // voltmeter board, lamp, and the leads to them from the secondary coil's terminals
  kit.paint.box(METER.w + 0.04, METER.h + 0.04, 0.04, METER.x, METER.y, METER.z - 0.022, DARK);
  for (const dx of [-0.3, 0.3]) kit.steel.cyl(0.02, 0.02, METER.y - METER.h / 2 - TOP, METER.x + dx, TOP, METER.z - 0.022, STEEL, 8);
  kit.steel.cyl(0.03, 0.03, BULB.y - TOP - 0.1, BULB.x, TOP, BULB.z, DARK, 10);
  kit.paint.cyl(0.05, 0.05, 0.06, BULB.x, BULB.y - 0.13, BULB.z, BRASS, 12);
  for (const dz of [-0.06, 0.06]) kit.steel.cyl(0.02, 0.02, 0.07, LIMB_S + 0.06, TOP, -0.34 + dz, BRASS, 8);
  kit.steel.beam([LIMB_S + 0.06, TOP + 0.02, -0.34], [METER.x + 0.3, TOP + 0.02, METER.z], 0.014, 0x23262b);
  kit.steel.beam([METER.x + 0.3, TOP + 0.02, METER.z], [BULB.x, TOP + 0.02, BULB.z], 0.014, 0x23262b);

  /* ---- the model station, the line and the town ---- */
  kit.paint.box(0.42, 0.26, 0.3, 0.15, TOP + 0.13, -0.3, 0x9a5a48);
  kit.paint.box(0.46, 0.03, 0.34, 0.15, TOP + 0.275, -0.3, 0x4b5059);
  for (const dx of [-0.1, 0.08]) kit.paint.cyl(0.03, 0.04, 0.3, 0.15 + dx, TOP + 0.26, -0.36, 0xb9b4a8, 10);
  // a transformer at each end of the line
  for (const x of [LINE.x[0], LINE.x[4]]) {
    kit.paint.box(0.24, 0.3, 0.2, x, TOP + 0.15, LINE.z, 0x5f6b62);
    for (const dz of [-0.14, 0.14]) kit.paint.box(0.2, 0.22, 0.03, x, TOP + 0.15, LINE.z + dz, 0x4d574f);
    for (const dz of [-LINE.apart, LINE.apart]) kit.paint.cyl(0.018, 0.026, LINE.low - TOP - 0.3, x, TOP + 0.3, LINE.z + dz, 0xe8e4d8, 8);
  }
  // three pylons
  for (const x of LINE.x.slice(1, 4)) {
    for (const s of [-1, 1]) kit.steel.beam([x + s * 0.1, TOP, LINE.z], [x, LINE.high + 0.08, LINE.z], 0.02, STEEL);
    kit.steel.box(0.16, 0.016, 0.016, x, TOP + 0.3, LINE.z, STEEL);
    kit.steel.box(0.03, 0.02, LINE.apart * 2 + 0.1, x, LINE.high + 0.03, LINE.z, STEEL);
    for (const dz of [-LINE.apart, LINE.apart]) kit.paint.cyl(0.012, 0.012, 0.035, x, LINE.high - 0.01, LINE.z + dz, 0xe8e4d8, 6);
  }
  // each knife switch stands on a board at the front; its two pairs of jaws are fixed
  KNIFE.x.forEach((x) => {
    kit.paint.box(0.64, 0.48, 0.04, x, TOP + 0.24, KNIFE.z - 0.022, DARK);
    for (const s of [-1, 1]) kit.steel.box(0.06, 0.05, 0.05, x - s * Math.sin(KNIFE.throw) * 0.27, KNIFE.y + Math.cos(KNIFE.throw) * 0.27, KNIFE.z + 0.03, BRASS);
    kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), x, KNIFE.y, KNIFE.z + 0.03, Math.PI / 2), BRASS);
  });
  // wires on the table: station to its switch, then straight to the line or through the transformer; the same at the town end
  const wire = (points: [number, number][], colour: number) => {
    for (let i = 1; i < points.length; i++) kit.steel.beam([points[i - 1][0], TOP + 0.012, points[i - 1][1]], [points[i][0], TOP + 0.012, points[i][1]], 0.016, colour);
  };
  const [A, B] = KNIFE.x;
  wire([[0.3, -0.14], [A, 0.2], [A, KNIFE.z - 0.04]], 0x23262b);
  wire([[A - 0.25, KNIFE.z - 0.04], [A - 0.25, 0.08], [LINE.x[1] - 0.08, 0.08], [LINE.x[1], LINE.z + 0.04]], 0x8a2a22);
  wire([[A + 0.25, KNIFE.z - 0.04], [LINE.x[0], LINE.z + 0.13]], 0x2b62b8);
  wire([[LINE.x[3], LINE.z + 0.04], [B - 0.25, 0.08], [B - 0.25, KNIFE.z - 0.04]], 0x8a2a22);
  wire([[LINE.x[4], LINE.z + 0.13], [B + 0.25, 0.2], [B + 0.25, KNIFE.z - 0.04]], 0x2b62b8);
  wire([[B, KNIFE.z - 0.04], [B, 0.22], [2.7, 0.3]], 0x23262b);
  // the town: six houses and two street lamps on a green
  kit.paint.box(0.72, 0.02, 0.62, 3.05, TOP + 0.01, 0.33, 0x6f9a58);
  HOUSES.forEach(([x, z], i) => {
    kit.paint.box(0.13, 0.11, 0.13, x, TOP + 0.075, z, [0xe6dccb, 0xd9c7a6, 0xcfd6d9][i % 3]);
    kit.paint.add(place(new THREE.CylinderGeometry(0, 0.105, 0.07, 4), x, TOP + 0.165, z, 0, Math.PI / 4), [0x9a4a38, 0x6b4a3a, 0x7a3b32][i % 3]);
  });
  for (const [x, z] of STREET) kit.steel.cyl(0.008, 0.008, 0.17, x, TOP + 0.02, z, DARK, 6);

  /* ---- printed plates ---- */
  const title = (name: string, line: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.4}px ${FONT}`;
    c.fillText(name, w / 2, h * 0.36);
    c.font = `600 ${h * 0.2}px ${BODY}`;
    c.fillStyle = '#bfe6f0';
    c.fillText(line, w / 2, h * 0.76);
  };
  kit.plates.add(2.3, 0.32, [-1.95, 0.42, 0.652], title('Transformer', 'Lift a coil on to the iron core and read the voltmeter'));
  kit.plates.add(2.3, 0.32, [1.75, 0.42, 0.652], title('Model power line', '2000 W sent along a line of resistance 10 Ω'));
  const flat = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.62}px ${FONT}`;
    fitText(c, text, w / 2, h * 0.54, w * 0.94);
  };
  [100, 200, 400].forEach((turns, i) => kit.plates.add(0.34, 0.1, [PEGS[i], TOP + 0.003, 0.34], flat(`${turns} turns`), { rx: -Math.PI / 2 }));
  kit.plates.add(0.6, 0.1, [LIMB_P + 0.05, TOP + 0.003, 0.3], flat('Primary: 200 turns'), { rx: -Math.PI / 2 });
  kit.plates.add(0.38, 0.22, [SUPPLY.x, TOP + 0.13, SUPPLY.z + 0.152], (c, w, h) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.3}px ${FONT}`;
    c.fillText('12 V supply', w / 2, h * 0.3);
    c.font = `800 ${h * 0.26}px ${FONT}`;
    c.fillText('a.c.', w * 0.24, h * 0.74);
    c.fillText('d.c.', w * 0.76, h * 0.74);
  });
  // the voltmeter's face: 0 to 30 V over a third of a circle
  kit.plates.add(METER.w, METER.h, [METER.x, METER.y, METER.z], (c, w, h) => {
    const m = h / METER.h;
    const px = w / 2;
    const py = h - METER.pivot * m;
    c.fillStyle = '#f7f4ea';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const at = (v: number, r: number): [number, number] => {
      const a = (v / METER.full - 0.5) * METER.sweep;
      return [px + Math.sin(a) * r * m, py - Math.cos(a) * r * m];
    };
    c.lineWidth = Math.max(1.5, h * 0.012);
    c.beginPath();
    for (let v = 0; v <= METER.full; v += 0.5) {
      const [x, y] = at(v, METER.needle);
      if (v === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    for (let v = 0; v <= METER.full; v += 2) {
      const big = v % 6 === 0;
      const [x0, y0] = at(v, METER.needle);
      const [x1, y1] = at(v, METER.needle + (big ? 0.035 : 0.018));
      c.lineWidth = Math.max(1, h * (big ? 0.014 : 0.008));
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      if (big) {
        c.font = `800 ${h * 0.11}px ${FONT}`;
        const [tx, ty] = at(v, METER.needle + 0.085);
        c.fillText(String(v), tx, ty);
      }
    }
    c.font = `800 ${h * 0.15}px ${FONT}`;
    c.fillText('V', px, py - 0.13 * m);
    c.font = `600 ${h * 0.075}px ${BODY}`;
    c.fillText('across the secondary coil', px, h * 0.94);
  });
  // the knife switches' boards
  const board = (end: string, through: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#f4f1e8';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.11}px ${FONT}`;
    c.fillStyle = '#8a2a22';
    c.textAlign = 'left';
    c.fillText('DIRECT', w * 0.04, h * 0.3);
    c.fillStyle = '#2b62b8';
    c.textAlign = 'right';
    fitText(c, through, w * 0.96, h * 0.3, w * 0.46);
    c.textAlign = 'center';
    c.fillStyle = '#14213a';
    c.font = `800 ${h * 0.085}px ${FONT}`;
    c.fillText(end, w / 2, h * 0.93);
  };
  kit.plates.add(0.6, 0.44, [A, TOP + 0.24, KNIFE.z], board('STATION END', 'STEP-UP'), { px: 340 });
  kit.plates.add(0.6, 0.44, [B, TOP + 0.24, KNIFE.z], board('TOWN END', 'STEP-DOWN'), { px: 340 });
  kit.plates.add(0.22, 0.09, [LINE.x[0], TOP + 0.003, LINE.z + 0.26], flat('1 : 10'), { rx: -Math.PI / 2 });
  kit.plates.add(0.22, 0.09, [LINE.x[4], TOP + 0.003, LINE.z + 0.26], flat('10 : 1'), { rx: -Math.PI / 2 });
  kit.plates.add(0.48, 0.09, [0.13, TOP + 0.003, -0.08], flat('Station: 2000 W'), { rx: -Math.PI / 2 });

  /* ---- the three loose coils: one spool, stretched to each coil's height ---- */
  const spool = merge([
    tint(new THREE.CylinderGeometry(0.19, 0.19, 1, 20), 0xffffff),
    tint(place(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), 0, 0.47, 0), 0x4a4038),
    tint(place(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 20), 0, -0.47, 0), 0x4a4038),
  ]);
  const coilMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
  const coils = new THREE.InstancedMesh(spool, coilMat, 3);
  coils.frustumCulled = false;
  const colour = new THREE.Color();
  [0xe6a257, COPPER, 0xa86230].forEach((hex, i) => coils.setColorAt(i, colour.setHex(hex)));

  /* ---- everything else that moves, as boxes in one mesh: the top of the core, the needle, the supply's switch and the two knife switches ---- */
  const moverMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 });
  const movers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), moverMat, 7);
  movers.frustumCulled = false;
  [CORE, 0xc0392b, YELLOW, BRASS, YELLOW, BRASS, YELLOW].forEach((hex, i) => movers.setColorAt(i, colour.setHex(hex)));

  /* ---- what glows: the bench lamp, the town's lamps and the line's conductors, as stretched spheres in one mesh ---- */
  const GLOWS = 1 + HOUSES.length + STREET.length + 8;
  const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const glows = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), glowMat, GLOWS);
  glows.frustumCulled = false;
  object.add(coils, movers, glows);

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const D = new THREE.Vector3();
  const E = new THREE.Euler();
  const NOQ = new THREE.Quaternion();
  const ALONG = new THREE.Vector3(1, 0, 0);
  // the glows never move: only their colours change
  glows.setMatrixAt(0, M.compose(P.set(BULB.x, BULB.y, BULB.z), NOQ, S.set(0.085, 0.1, 0.085)));
  HOUSES.forEach(([x, z], i) => glows.setMatrixAt(1 + i, M.compose(P.set(x, TOP + 0.08, z + 0.066), NOQ, S.set(0.034, 0.03, 0.008))));
  STREET.forEach(([x, z], i) => glows.setMatrixAt(1 + HOUSES.length + i, M.compose(P.set(x, TOP + 0.2, z), NOQ, S.set(0.026, 0.026, 0.026))));
  const WIRES = 1 + HOUSES.length + STREET.length;
  for (let span = 0; span < 4; span++)
    for (const side of [0, 1]) {
      const y0 = span === 0 ? LINE.low : LINE.high;
      const y1 = span === 3 ? LINE.low : LINE.high;
      const z = LINE.z + (side ? LINE.apart : -LINE.apart);
      D.set(LINE.x[span + 1] - LINE.x[span], y1 - y0, 0);
      const len = D.length();
      Q.setFromUnitVectors(ALONG, D.normalize());
      glows.setMatrixAt(WIRES + span * 2 + side, M.compose(P.set((LINE.x[span] + LINE.x[span + 1]) / 2, (y0 + y1) / 2, z), Q, S.set(len / 2 + 0.01, 0.011, 0.011)));
    }
  glows.instanceMatrix.needsUpdate = true;

  // unseen blocks the hand takes hold of
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    object.add(m);
    return m;
  };
  const coilGrips = HEIGHTS.map((h) => proxy(0.4, h, 0.4));
  const supply = proxy(0.3, 0.26, 0.26);
  supply.position.set(SUPPLY.x, TOP + 0.36, SUPPLY.z);
  const knives: [THREE.Mesh, THREE.Mesh] = [proxy(0.15, 0.16, 0.12), proxy(0.15, 0.16, 0.12)];

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = {
    primary: tag(LIMB_P - 0.5, TOP + 0.86, 0),
    meter: tag(METER.x, METER.y + METER.h / 2 + 0.06, METER.z),
    coils: HEIGHTS.map(() => tag(0, 0, 0)),
    line: tag(LINE.x[2], LINE.high + 0.2, LINE.z),
    town: tag(3.05, TOP + 0.36, 0.3),
    stepUp: tag(LINE.x[0], TOP + 0.62, LINE.z),
    stepDown: tag(LINE.x[4], TOP + 0.62, LINE.z),
  };

  /** a box of the movers, turned by `angle` about the z axis through (px, py), its middle `out` metres from that point */
  const swing = (i: number, px: number, py: number, pz: number, angle: number, out: number, w: number, h: number, d: number, across = 0) => {
    Q.setFromEuler(E.set(0, 0, angle));
    P.set(across, out, 0).applyQuaternion(Q);
    movers.setMatrixAt(i, M.compose(P.set(px + P.x, py + P.y, pz), Q, S.set(w, h, d)));
  };
  const cold = new THREE.Color(0x2b2b2b);
  const hot = new THREE.Color(0xff6a1a);
  const dark = new THREE.Color(0x3a3630);
  const lit = new THREE.Color(0xfff0a8);

  const pose = (p: TransformerPose) => {
    /* the loose coils */
    for (let i = 0; i < 3; i++) {
      const h = HEIGHTS[i];
      const c = p.coils[i];
      const seat = (Math.abs(c.x - LIMB_S) < 0.03 ? TOP + 0.14 : TOP + 0.03) + h / 2;
      const carry = TOP + 0.82 + h / 2;
      const y = c.lift <= 1 ? seat + (carry - seat) * Math.max(0, c.lift) : carry + (c.lift - 1) * 0.5;
      coils.setMatrixAt(i, M.compose(P.set(c.x, y, 0), NOQ, S.set(1, h, 1)));
      coilGrips[i].position.set(c.x, y, 0);
      tags.coils[i].position.set(c.x, y + h / 2 + 0.05, 0);
    }
    coils.instanceMatrix.needsUpdate = true;

    /* the top of the core, hinged over the primary limb */
    swing(0, LIMB_P, TOP + 0.64, 0, p.yoke * 1.15, 0.07, 0.94, 0.14, 0.14, 0.4);
    /* the voltmeter's needle */
    const a = (Math.max(0, Math.min(METER.full, p.volts)) / METER.full - 0.5) * METER.sweep;
    swing(1, METER.x, METER.y - METER.h / 2 + METER.pivot, METER.z + 0.012, -a, METER.needle / 2, 0.012, METER.needle, 0.008);
    /* the supply's switch: leaning left on a.c., right on d.c. */
    swing(2, SUPPLY.x, TOP + 0.26, SUPPLY.z, 0.55 - p.dc * 1.1, 0.08, 0.04, 0.17, 0.04);
    /* the two knife switches */
    for (let k = 0; k < 2; k++) {
      const angle = p.switches[k];
      swing(3 + k * 2, KNIFE.x[k], KNIFE.y, KNIFE.z + 0.035, angle, KNIFE.blade / 2, 0.03, KNIFE.blade, 0.016);
      swing(4 + k * 2, KNIFE.x[k], KNIFE.y, KNIFE.z + 0.035, angle, KNIFE.grip, 0.055, 0.13, 0.055);
      knives[k].position.set(KNIFE.x[k] - Math.sin(angle) * KNIFE.grip, KNIFE.y + Math.cos(angle) * KNIFE.grip, KNIFE.z + 0.035);
    }
    movers.instanceMatrix.needsUpdate = true;

    /* the glows */
    glows.setColorAt(0, colour.copy(dark).lerp(lit, Math.max(0, Math.min(1, p.bulb))));
    const town = Math.max(0, Math.min(1, p.town));
    for (let i = 0; i < HOUSES.length + STREET.length; i++) glows.setColorAt(1 + i, colour.copy(dark).lerp(lit, town));
    const heat = Math.max(0, Math.min(1, p.heat));
    for (let i = 0; i < 8; i++) glows.setColorAt(WIRES + i, colour.copy(cold).lerp(hot, heat));
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  };
  const REST: TransformerPose = { coils: PEGS.map((x) => ({ x, lift: 0 })), yoke: 0, volts: 0, dc: 0, bulb: 0, switches: [0, 0], town: 0, heat: 0 };
  pose(REST);

  const rig: TransformerRig = {
    coils: coilGrips,
    supply,
    knives,
    rail(origin, dir) {
      object.updateWorldMatrix(true, false);
      origin.set(0, TOP + 0.9, 0).applyMatrix4(object.matrixWorld);
      dir.setFromMatrixColumn(object.matrixWorld, 0).normalize();
    },
    spots: { pegs: PEGS, limb: LIMB_S },
    pivot(which, centre, axis, zero) {
      object.updateWorldMatrix(true, false);
      centre.set(KNIFE.x[which], KNIFE.y, KNIFE.z + 0.035).applyMatrix4(object.matrixWorld);
      axis.setFromMatrixColumn(object.matrixWorld, 2).normalize();
      zero.setFromMatrixColumn(object.matrixWorld, 1).normalize();
    },
    throwAngle: KNIFE.throw,
    pose,
    tags,
    setHighlight(on) {
      coilMat.emissive.setHex(on ? 0x1c1206 : 0x000000);
    },
  };

  return {
    object,
    rig,
    // from in front and well above, so the whole table is seen over the switch boards
    shot: { position: [0, 3.65, 5.1], target: [0, 1.18, 0], fov: 46 },
    dispose() {
      spool.dispose();
      movers.geometry.dispose();
      glows.geometry.dispose();
      for (const o of [...coilGrips, supply, ...knives]) o.geometry.dispose();
      coilMat.dispose();
      moverMat.dispose();
      glowMat.dispose();
      unseen.dispose();
    },
  };
}
