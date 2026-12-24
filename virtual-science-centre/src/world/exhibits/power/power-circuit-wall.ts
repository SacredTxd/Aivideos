// The circuit wall: a peg board with a 6.0 V battery, one loop of wire with three gaps in a row along the top
// (S1, S2, S3) and a branch with a fourth gap (P) joined across S1. Lamps and plain wire links hang on the pegs
// of the gaps. The ammeter and the voltmeter are fixed at the bottom of the board on long leads: the ammeter's
// plug goes into one of four sockets, each a break in a wire, and the voltmeter's two clips go across a part.
// Three cards inside the loop take the prediction for three lamps in series.
// Built around its own origin: the visitor stands on the +z side and the hall's wall is behind.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { cardText } from '../../../stations/sims/power/power-circuit-wall.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { OwnPlates } from './kit/own-plates';
import { fitText } from '../../../core/lettering';

type XY = [number, number];

export interface WallPose {
  /** each lamp: its middle on the board, how far it is lifted off the board (0 to 1) and how bright it is (0 to 1) */
  lamps: { x: number; y: number; lift: number; glow: number }[];
  /** each wire link */
  links: { x: number; y: number; lift: number }[];
  /** the ammeter's plug */
  plug: { x: number; y: number; lift: number };
  /** the voltmeter's two clips: the red one (nearer the battery's positive terminal), then the black one */
  probe: { red: XY; black: XY; lift: number };
  /** what the two needles show */
  amps: number;
  volts: number;
  /** the prediction card that is marked (-1 for none) and how: 0 chosen, 1 shown to be right, 2 shown to be wrong */
  choice: number;
  tone: 0 | 1 | 2;
}

export interface WallRig {
  /** the exhibit itself: its matrix takes the board's own x and y to the world */
  root: THREE.Object3D;
  /** what the hand takes hold of */
  lamps: THREE.Object3D[];
  links: THREE.Object3D[];
  plug: THREE.Object3D;
  probe: THREE.Object3D;
  cards: THREE.Object3D[];
  /** z of the plane the parts are carried in, in the exhibit's own space */
  carryZ: number;
  /** places on the board, as x and y in the exhibit's own space */
  spots: {
    gaps: Record<'s1' | 'p' | 's2' | 's3', XY>;
    sockets: Record<'main' | 'branch1' | 'branchP' | 'return', XY>;
    lampParks: XY[];
    linkParks: XY[];
    probePark: XY;
    battery: { plus: XY; minus: XY };
    /** half the distance between a gap's two pegs */
    halfGap: number;
    /** how far a part can be carried */
    bounds: { minX: number; maxX: number; minY: number; maxY: number };
  };
  pose(p: WallPose): void;
  /** everything back where it starts: lamps on their pegs, a link in the second and third gaps, meters at rest */
  reset(): void;
  /** where the meters' readings hang, the tails of the two arrows on the right-hand side of the loop, and where the arrows are named */
  tags: { ammeter: THREE.Object3D; voltmeter: THREE.Object3D; flowDown: THREE.Object3D; flowUp: THREE.Object3D; conventional: THREE.Object3D; electrons: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const FACE = -0.92;
const B = { w: 3.9, y0: 0.96, y1: 2.94 };
const TOP = 2.62;
const LOW = 1.62;
const BRANCH = 2.08;
const LEFT = -1.62;
const RIGHT = 1.66;
const NODE_X = -0.95;
const NODE_Y = 0.25;
const HALF = 0.15;
const GAPS: Record<'s1' | 'p' | 's2' | 's3', XY> = { s1: [-0.3, TOP], p: [-0.3, BRANCH], s2: [0.72, TOP], s3: [1.26, TOP] };
const SOCKETS: Record<'main' | 'branch1' | 'branchP' | 'return', XY> = { main: [-1.28, TOP], branch1: [-0.68, TOP], branchP: [-0.68, BRANCH], return: [0.6, LOW] };
const BATTERY = { plus: [LEFT, 2.38] as XY, minus: [LEFT, 1.86] as XY };
const LAMP_PARKS: XY[] = [
  [0.84, 1.16],
  [1.24, 1.16],
  [1.7, 1.16],
];
const LINK_PARKS: XY[] = [
  [0.34, 1.34],
  [0.34, 1.14],
];
const PROBE_PARK: XY = [-0.9, 1.24];
const AMMETER = { x: -0.25, y: 1.22, full: 5 };
const VOLTMETER = { x: -1.5, y: 1.22, full: 10 };
const METER = { w: 0.5, h: 0.36, pivot: 0.05, needle: 0.23, sweep: 1.9 };
const CARDS = { x: 0.98, w: 1.1, h: 0.15, ys: [2.14, 1.97, 1.8] };
const WIRE = 0x23262b;
const BRASS = 0xd8a24a;
const DARK = 0x2a2f38;
const RED = 0xc0392b;
const COPPER = 0xc9773a;

export function build(kit: ExhibitKit): Exhibit<WallRig> {
  const object = new THREE.Group();
  // the printed plates are on a texture of this exhibit's own: the hall's shared one is full
  const plates = new OwnPlates('power-circuit-wall-plates', 1024, 384);
  const zWire = FACE + 0.01;
  const zPart = FACE + 0.05;

  /* ---- the board, on two posts in front of the wall ---- */
  kit.paint.box(B.w, B.y1 - B.y0, 0.06, 0, (B.y0 + B.y1) / 2, FACE - 0.03, 0xece6d6);
  kit.steel.box(B.w + 0.1, 0.06, 0.1, 0, B.y1 + 0.03, FACE - 0.03, DARK);
  kit.steel.box(B.w + 0.1, 0.06, 0.1, 0, B.y0 - 0.03, FACE - 0.03, DARK);
  for (const x of [-B.w / 2 - 0.02, B.w / 2 + 0.02]) kit.steel.box(0.06, B.y1 - B.y0 + 0.12, 0.1, x, (B.y0 + B.y1) / 2, FACE - 0.03, DARK);
  for (const x of [-1.5, 1.5]) kit.steel.box(0.1, B.y1 + 0.42, 0.1, x, (B.y1 + 0.42) / 2, FACE - 0.13, 0x4b5059);
  kit.paint.box(2.6, 0.32, 0.05, 0, B.y1 + 0.24, FACE - 0.055, 0x17384a);
  kit.colliders.push(boxCollider(0, 1.65, FACE - 0.1, B.w + 0.2, 3.3, 0.5));

  /* ---- the wiring, painted on the board ---- */
  const run = (x0: number, y0: number, x1: number, y1: number) => kit.paint.box(Math.abs(x1 - x0) + 0.03, Math.abs(y1 - y0) + 0.03, 0.012, (x0 + x1) / 2, (y0 + y1) / 2, zWire, WIRE);
  const peg = (x: number, y: number, colour = BRASS) => kit.steel.add(place(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10), x, y, FACE + 0.04, Math.PI / 2), colour);
  const dot = (x: number, y: number) => kit.paint.add(place(new THREE.CylinderGeometry(0.04, 0.04, 0.016, 14), x, y, zWire, Math.PI / 2), WIRE);
  const S = 0.06;
  // top rail, left to right: the main socket, junction X, branch 1's socket, S1, junction Y, S2, S3
  run(LEFT, TOP, SOCKETS.main[0] - S, TOP);
  run(SOCKETS.main[0] + S, TOP, SOCKETS.branch1[0] - S, TOP);
  run(SOCKETS.branch1[0] + S, TOP, GAPS.s1[0] - HALF, TOP);
  run(GAPS.s1[0] + HALF, TOP, GAPS.s2[0] - HALF, TOP);
  run(GAPS.s2[0] + HALF, TOP, GAPS.s3[0] - HALF, TOP);
  run(GAPS.s3[0] + HALF, TOP, RIGHT, TOP);
  // down the right side and back along the bottom, through the return socket
  run(RIGHT, TOP, RIGHT, LOW);
  run(RIGHT, LOW, SOCKETS.return[0] + S, LOW);
  run(SOCKETS.return[0] - S, LOW, LEFT, LOW);
  run(LEFT, LOW, LEFT, BATTERY.minus[1]);
  run(LEFT, BATTERY.plus[1], LEFT, TOP);
  // the branch with gap P, joined across S1
  run(NODE_X, TOP, NODE_X, BRANCH);
  run(NODE_X, BRANCH, SOCKETS.branchP[0] - S, BRANCH);
  run(SOCKETS.branchP[0] + S, BRANCH, GAPS.p[0] - HALF, BRANCH);
  run(GAPS.p[0] + HALF, BRANCH, NODE_Y, BRANCH);
  run(NODE_Y, BRANCH, NODE_Y, TOP);
  dot(NODE_X, TOP);
  dot(NODE_Y, TOP);
  for (const [x, y] of Object.values(GAPS)) for (const s of [-1, 1]) peg(x + s * HALF, y);
  // each socket: a break in the wire with a brass sleeve on each side
  for (const [x, y] of Object.values(SOCKETS)) for (const s of [-1, 1]) kit.steel.box(0.05, 0.07, 0.03, x + s * 0.05, y, FACE + 0.015, BRASS);
  // pegs for the spare parts and for the voltmeter's clips
  for (const [x, y] of [...LAMP_PARKS, ...LINK_PARKS]) for (const s of [-1, 1]) peg(x + s * HALF, y, 0x8b929b);
  for (const s of [-1, 1]) peg(PROBE_PARK[0] + s * HALF, PROBE_PARK[1], 0x8b929b);
  // the battery, with a peg at each terminal
  kit.paint.box(0.24, 0.36, 0.1, LEFT, 2.07, FACE + 0.05, 0x23406b);
  kit.paint.box(0.24, 0.1, 0.1, LEFT, 2.3, FACE + 0.05, BRASS);
  peg(...BATTERY.plus);
  peg(...BATTERY.minus);
  // the two meters: a case each with two terminals on top; the faces are printed plates
  for (const m of [AMMETER, VOLTMETER]) {
    kit.paint.box(METER.w + 0.06, METER.h + 0.06, 0.05, m.x, m.y, FACE + 0.025, m === AMMETER ? 0x30506b : 0x5a3f6b);
    kit.steel.box(0.05, 0.05, 0.05, m.x - 0.12, m.y + METER.h / 2 + 0.05, FACE + 0.025, RED);
    kit.steel.box(0.05, 0.05, 0.05, m.x + 0.12, m.y + METER.h / 2 + 0.05, FACE + 0.025, 0x1d1f23);
  }

  /* ---- printed plates ---- */
  const zPlate = FACE + 0.002;
  plates.add(2.5, 0.26, [0, B.y1 + 0.24, FACE - 0.028], (c, w, h) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.44}px ${FONT}`;
    c.fillText('Circuit wall', w / 2, h * 0.34);
    c.font = `600 ${h * 0.24}px ${BODY}`;
    c.fillStyle = '#bfe6f0';
    c.fillText('Hang the lamps in the gaps and read the meters', w / 2, h * 0.77);
  }, { px: 300 });
  const note = (text: string, colour = '#14213a', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#f7f4ea';
    c.fillRect(0, 0, w, h);
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${h * 0.66}px ${weight === 800 ? FONT : BODY}`;
    fitText(c, text, w / 2, h * 0.55, w * 0.94);
  };
  // the meters' faces
  const dial = (full: number, unit: string, caption: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    const m = h / METER.h;
    const px = w / 2;
    const py = h - METER.pivot * m;
    c.fillStyle = '#f7f4ea';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const at = (v: number, r: number): XY => {
      const a = (v / full - 0.5) * METER.sweep;
      return [px + Math.sin(a) * r * m, py - Math.cos(a) * r * m];
    };
    c.lineWidth = Math.max(1.5, h * 0.012);
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const [x, y] = at((full * i) / 40, METER.needle);
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    for (let i = 0; i <= 10; i++) {
      const v = (full * i) / 10;
      const big = i % 2 === 0;
      const [x0, y0] = at(v, METER.needle);
      const [x1, y1] = at(v, METER.needle + (big ? 0.028 : 0.014));
      c.lineWidth = Math.max(1, h * (big ? 0.016 : 0.009));
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      if (big) {
        c.font = `800 ${h * 0.112}px ${FONT}`;
        const [tx, ty] = at(v, METER.needle + 0.062);
        // the numbers at the two ends stay clear of the edge
        const room = c.measureText(String(v)).width / 2 + w * 0.025;
        c.fillText(String(v), Math.min(w - room, Math.max(room, tx)), ty);
      }
    }
    c.font = `800 ${h * 0.2}px ${FONT}`;
    c.fillText(unit, px, py - 0.1 * m);
    c.font = `600 ${h * 0.085}px ${BODY}`;
    c.fillText(caption, px, h * 0.93);
  };
  plates.add(METER.w, METER.h, [AMMETER.x, AMMETER.y, FACE + 0.052], dial(AMMETER.full, 'A', 'ammeter'));
  plates.add(METER.w, METER.h, [VOLTMETER.x, VOLTMETER.y, FACE + 0.052], dial(VOLTMETER.full, 'V', 'voltmeter'));
  // the prediction: a heading and three cards
  plates.add(CARDS.w, 0.2, [CARDS.x, 2.345, zPlate], (c, w, h) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.36}px ${FONT}`;
    c.fillText('Three lamps in series:', w / 2, h * 0.3);
    c.fillText('what will the meters read?', w / 2, h * 0.72);
  }, { px: 360 });
  const card = (text: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#fff6d8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.lineWidth = h * 0.06;
    c.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.46}px ${FONT}`;
    fitText(c, text, w / 2, h * 0.55, w * 0.92);
  };
  // each card is what one of the series circuits really reads: one lamp, two lamps, three lamps
  CARDS.ys.forEach((y, i) => plates.add(CARDS.w, CARDS.h, [CARDS.x, y, zPlate], card(cardText(i)), { px: 360 }));
  // small lettering: the battery, the sockets and the spare parts
  plates.add(0.3, 0.1, [LEFT + 0.33, 2.12, zPlate], note('6.0 V'), { px: 360 });
  plates.add(0.1, 0.1, [LEFT + 0.14, BATTERY.plus[1] + 0.02, zPlate], note('+', '#c0392b'), { px: 360 });
  plates.add(0.1, 0.1, [LEFT + 0.14, BATTERY.minus[1] - 0.02, zPlate], note('−'), { px: 360 });
  for (const [x, y] of Object.values(SOCKETS)) plates.add(0.1, 0.1, [x, y - 0.13, zPlate], note('A', '#30506b'), { px: 360 });
  plates.add(0.76, 0.08, [1.04, 1.02, zPlate], note('Lamps: 3.0 Ω each', '#14213a', 600), { px: 360 });
  plates.add(0.46, 0.08, [LAMP_PARKS[2][0], 1.02, zPlate], note('Third lamp: predict first', '#8a2a22', 600), { px: 360 });
  plates.add(0.4, 0.08, [LINK_PARKS[0][0], 1.02, zPlate], note('Wire links', '#14213a', 600), { px: 360 });
  plates.add(0.4, 0.08, [PROBE_PARK[0], 1.02, zPlate], note('Voltmeter clips', '#14213a', 600), { px: 360 });

  /* ---- everything that moves, as boxes in one mesh ---- */
  // 0-8 the lamps' holders and clips, 9-14 the links, 15-17 the plug and its two leads, 18-21 the voltmeter's
  // clips and leads, 22-23 the needles, 24 the mark beside the chosen card
  const COUNT = 25;
  const moverMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.25 });
  const movers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), moverMat, COUNT);
  movers.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.95, FACE), 2.6);
  const colour = new THREE.Color();
  const paint = (i: number, hex: number) => movers.setColorAt(i, colour.setHex(hex));
  for (let i = 0; i < 3; i++) {
    paint(i * 3, DARK);
    paint(i * 3 + 1, BRASS);
    paint(i * 3 + 2, BRASS);
  }
  for (let j = 0; j < 2; j++) {
    paint(9 + j * 3, COPPER);
    paint(10 + j * 3, BRASS);
    paint(11 + j * 3, BRASS);
  }
  [0x30506b, RED, 0x1d1f23, RED, 0x1d1f23, RED, 0x1d1f23, RED, RED, 0x2b62b8].forEach((hex, k) => paint(15 + k, hex));

  /* ---- the three bulbs, in one mesh: only their colour changes with the current ---- */
  const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), glowMat, 3);
  bulbs.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.95, FACE), 2.6);
  object.add(movers, bulbs);
  const printed = plates.build();
  if (printed) object.add(printed);

  // unseen blocks the hand takes hold of
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    object.add(m);
    return m;
  };
  // a lamp is held by its bulb and holder; the strip below its pegs is left for the voltmeter's clips
  const lampGrips = [0, 1, 2].map(() => proxy(0.38, 0.26, 0.12));
  const linkGrips = [0, 1].map(() => proxy(0.4, 0.13, 0.1));
  const plugGrip = proxy(0.2, 0.16, 0.1);
  const probeGrip = proxy(0.44, 0.16, 0.1);
  const cardGrips = CARDS.ys.map((y) => {
    const m = proxy(CARDS.w, CARDS.h, 0.02);
    m.position.set(CARDS.x, y, FACE + 0.01);
    return m;
  });

  const tag = (x: number, y: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, FACE + 0.06);
    object.add(o);
    return o;
  };
  const tags = {
    ammeter: tag(AMMETER.x, AMMETER.y + METER.h / 2 + 0.1),
    voltmeter: tag(VOLTMETER.x, VOLTMETER.y + METER.h / 2 + 0.1),
    flowDown: tag(RIGHT + 0.11, 2.5),
    flowUp: tag(RIGHT + 0.21, 2.0),
    conventional: tag(RIGHT + 0.3, 2.54),
    electrons: tag(RIGHT + 0.3, 1.7),
  };

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const NOQ = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const SC = new THREE.Vector3();
  const E = new THREE.Euler();
  const box = (i: number, x: number, y: number, z: number, w: number, h: number, d: number) => movers.setMatrixAt(i, M.compose(P.set(x, y, z), NOQ, SC.set(w, h, d)));
  /** a thin lead from one point of the board to another */
  const lead = (i: number, ax: number, ay: number, bx: number, by: number, z: number) => {
    const len = Math.hypot(bx - ax, by - ay);
    Q.setFromEuler(E.set(0, 0, Math.atan2(by - ay, bx - ax)));
    movers.setMatrixAt(i, M.compose(P.set((ax + bx) / 2, (ay + by) / 2, z), Q, SC.set(Math.max(0.001, len), 0.014, 0.014)));
  };
  /** a needle: 0 at the left end of the scale, `full` at the right */
  const needle = (i: number, m: { x: number; y: number; full: number }, value: number) => {
    const a = (Math.max(0, Math.min(m.full, value)) / m.full - 0.5) * METER.sweep;
    Q.setFromEuler(E.set(0, 0, -a));
    P.set(0, METER.needle / 2, 0).applyQuaternion(Q);
    movers.setMatrixAt(i, M.compose(P.set(m.x + P.x, m.y - METER.h / 2 + METER.pivot + P.y, FACE + 0.062), Q, SC.set(0.012, METER.needle, 0.008)));
  };
  const cold = new THREE.Color(0x565046);
  const lit = new THREE.Color(0xfff2b0);
  const tones = [0x2b62b8, 0x2e9c5a, 0xc0392b];

  const pose = (p: WallPose) => {
    p.lamps.forEach((l, i) => {
      const z = zPart + l.lift * 0.09;
      box(i * 3, l.x, l.y, z, 0.3, 0.07, 0.05);
      box(i * 3 + 1, l.x - HALF, l.y, z, 0.06, 0.1, 0.07);
      box(i * 3 + 2, l.x + HALF, l.y, z, 0.06, 0.1, 0.07);
      const g = Math.max(0, Math.min(1, l.glow));
      const r = 0.085 * (1 + g * 0.12);
      bulbs.setMatrixAt(i, M.compose(P.set(l.x, l.y + 0.105, z + 0.01), NOQ, SC.set(r, r, r)));
      bulbs.setColorAt(i, colour.copy(cold).lerp(lit, g));
      lampGrips[i].position.set(l.x, l.y + 0.1, z);
    });
    p.links.forEach((l, j) => {
      const z = zPart + l.lift * 0.09;
      box(9 + j * 3, l.x, l.y, z, 0.3, 0.035, 0.035);
      box(10 + j * 3, l.x - HALF, l.y, z, 0.06, 0.09, 0.07);
      box(11 + j * 3, l.x + HALF, l.y, z, 0.06, 0.09, 0.07);
      linkGrips[j].position.set(l.x, l.y, z);
    });
    // the plug, and its two leads from the ammeter's terminals
    const zPlug = zPart + p.plug.lift * 0.09;
    box(15, p.plug.x, p.plug.y, zPlug, 0.17, 0.1, 0.07);
    // the red lead goes on the side the current comes in: the left along the top and the branch, the right on the way back
    const side = Math.abs(p.plug.y - LOW) < 0.05 ? -1 : 1;
    lead(16, AMMETER.x - 0.12, AMMETER.y + METER.h / 2 + 0.05, p.plug.x - 0.05 * side, p.plug.y - 0.05, FACE + 0.085);
    lead(17, AMMETER.x + 0.12, AMMETER.y + METER.h / 2 + 0.05, p.plug.x + 0.05 * side, p.plug.y - 0.05, FACE + 0.085);
    plugGrip.position.set(p.plug.x, p.plug.y, zPlug);
    // the voltmeter's clips and leads
    const zClip = FACE + 0.085 + p.probe.lift * 0.06;
    box(18, p.probe.red[0], p.probe.red[1], zClip, 0.07, 0.11, 0.05);
    box(19, p.probe.black[0], p.probe.black[1], zClip, 0.07, 0.11, 0.05);
    lead(20, VOLTMETER.x - 0.12, VOLTMETER.y + METER.h / 2 + 0.05, p.probe.red[0], p.probe.red[1] - 0.05, FACE + 0.1);
    lead(21, VOLTMETER.x + 0.12, VOLTMETER.y + METER.h / 2 + 0.05, p.probe.black[0], p.probe.black[1] - 0.05, FACE + 0.1);
    probeGrip.position.set((p.probe.red[0] + p.probe.black[0]) / 2, (p.probe.red[1] + p.probe.black[1]) / 2, zClip);
    // the block covers both clips, however they lie: side by side on a gap's pegs, or one above the other on the battery
    probeGrip.scale.set((Math.abs(p.probe.red[0] - p.probe.black[0]) + 0.14) / 0.44, (Math.abs(p.probe.red[1] - p.probe.black[1]) + 0.16) / 0.16, 1);
    needle(22, AMMETER, p.amps);
    needle(23, VOLTMETER, p.volts);
    // the mark beside the chosen card
    if (p.choice >= 0) {
      box(24, CARDS.x - CARDS.w / 2 - 0.05, CARDS.ys[p.choice], FACE + 0.02, 0.06, CARDS.h, 0.03);
      paint(24, tones[p.tone]);
    } else box(24, CARDS.x, CARDS.ys[0], FACE - 0.02, 0.001, 0.001, 0.001);
    movers.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    if (movers.instanceColor) movers.instanceColor.needsUpdate = true;
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
  };
  const REST: WallPose = {
    lamps: LAMP_PARKS.map(([x, y]) => ({ x, y, lift: 0, glow: 0 })),
    links: [
      { x: GAPS.s2[0], y: GAPS.s2[1], lift: 0 },
      { x: GAPS.s3[0], y: GAPS.s3[1], lift: 0 },
    ],
    plug: { x: SOCKETS.main[0], y: SOCKETS.main[1], lift: 0 },
    probe: { red: [PROBE_PARK[0] - HALF, PROBE_PARK[1]], black: [PROBE_PARK[0] + HALF, PROBE_PARK[1]], lift: 0 },
    amps: 0,
    volts: 0,
    choice: -1,
    tone: 0,
  };
  pose(REST);

  const rig: WallRig = {
    root: object,
    lamps: lampGrips,
    links: linkGrips,
    plug: plugGrip,
    probe: probeGrip,
    cards: cardGrips,
    carryZ: zPart + 0.09,
    spots: {
      gaps: GAPS,
      sockets: SOCKETS,
      lampParks: LAMP_PARKS,
      linkParks: LINK_PARKS,
      probePark: PROBE_PARK,
      battery: BATTERY,
      halfGap: HALF,
      bounds: { minX: -B.w / 2 + 0.2, maxX: B.w / 2 - 0.2, minY: B.y0 + 0.1, maxY: B.y1 - 0.2 },
    },
    pose,
    reset: () => pose(REST),
    tags,
    setHighlight(on) {
      moverMat.emissive.setHex(on ? 0x14100a : 0x000000);
    },
  };

  return {
    object,
    rig,
    // square on to the board. The game slides the picture up so that the target sits in the middle of the
    // space the panel leaves free; it is a little above the board's middle, to keep the top row clear of the question.
    shot: { position: [0, 2.12, 4.4], target: [0, 2.06, FACE], fov: 47 },
    dispose() {
      plates.dispose();
      movers.geometry.dispose();
      bulbs.geometry.dispose();
      for (const o of [...lampGrips, ...linkGrips, plugGrip, probeGrip, ...cardGrips]) o.geometry.dispose();
      moverMat.dispose();
      glowMat.dispose();
      unseen.dispose();
    },
  };
}
