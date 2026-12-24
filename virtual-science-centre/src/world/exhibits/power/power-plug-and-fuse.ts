// Plug and fuse: a giant three-pin plug with its cover off, on a board on the wall, and a metal-cased kettle on
// a bench beside it. The plug is seen from the back with the cable coming in at the bottom: the earth terminal
// at the top, the neutral terminal at the bottom left and the live terminal at the bottom right, joined to the
// fuse. Three loose wire ends, a rack of four fuses, the switch at the socket and a fault lever on the bench are
// what the hand takes hold of. A model hand rests on the kettle's case; its lamp, a warning beacon and two
// meters show what a fault does.
// Built around its own origin: the visitor stands on the +z side and the hall's wall is behind.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { PLUG, costCents, energyKWh, type Terminal, type Wire } from '../../../stations/sims/power/power-plug-and-fuse.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { OwnPlates } from './kit/own-plates';
import { fitText } from '../../../core/lettering';

type XY = [number, number];

export interface PlugPose {
  /** where each wire's bare end is, on the board */
  tips: Record<Wire, XY>;
  /** each fuse (3 A, 5 A, 10 A, 13 A): its middle on the board, how far it is lifted (0 to 1) and whether it has melted */
  fuses: { x: number; y: number; lift: number; blown: boolean | 'overload' | 'fault' }[];
  /** the switch: 0 off, 1 on */
  rocker: number;
  /** the fault lever: 0 at rest, 1 pushed over */
  lever: number;
  /** glows, 0 to 1: the heating element, the warning beacon, the model hand's lamp and the flash of a melting fuse */
  element: number;
  beacon: number;
  hand: number;
  flash: number;
}

export interface PlugRig {
  /** the exhibit itself: its matrix takes the board's own x and y to the world */
  root: THREE.Object3D;
  /** what the hand takes hold of: the three wire ends, the four fuses, the switch and the fault lever's knob */
  tips: Record<Wire, THREE.Object3D>;
  fuses: THREE.Object3D[];
  rocker: THREE.Object3D;
  lever: THREE.Object3D;
  /** z of the plane the wires and fuses are carried in, and of the plane the lever swings in, in the exhibit's own space */
  carryZ: number;
  leverZ: number;
  /** places on the board, as x and y in the exhibit's own space */
  spots: {
    terminals: Record<Terminal, XY>;
    /** where each wire end hangs when it is in no terminal */
    free: Record<Wire, XY>;
    /** the fuses' places on the rack, and the holder in the plug */
    rack: XY[];
    holder: XY;
    /** how far the lever's knob is pushed, to the visitor's left, from rest to full over, in metres */
    leverTravel: number;
    bounds: { minX: number; maxX: number; minY: number; maxY: number };
  };
  pose(p: PlugPose): void;
  /** wire ends hanging free, fuses on the rack, switch off, lever at rest */
  reset(): void;
  tags: { fuse: THREE.Object3D; ammeter: THREE.Object3D; caseMeter: THREE.Object3D; kettle: THREE.Object3D; hand: THREE.Object3D; lever: THREE.Object3D; earth: THREE.Object3D };
  setHighlight(on: boolean): void;
}

const FACE = -1.05;
const B = { w: 3.7, y0: 0.95, y1: 2.9 };
/** the plug: its middle, and its size */
const PX = -0.95;
const PY = 1.95;
const PW = 1.3;
const PH = 1.42;
const TERMINALS: Record<Terminal, XY> = { top: [PX, 2.3], left: [PX - 0.43, 1.66], right: [PX + 0.43, 1.6] };
const ROOTS: Record<Wire, XY> = { live: [PX + 0.05, 1.38], neutral: [PX - 0.05, 1.38], earth: [PX, 1.4] };
const FREE: Record<Wire, XY> = { live: [PX + 0.16, 1.5], neutral: [PX - 0.16, 1.5], earth: [PX, 1.66] };
const HOLDER: XY = [PX + 0.43, 2.08];
const RACK: XY[] = [0.5, 0.87, 1.24, 1.61].map((x) => [x, 2.44] as XY);
const SWITCH = { x: -0.05, y: 2.42 };
const AMMETER = { x: -0.05, y: 1.86 };
const CASE_METER = { x: -0.05, y: 1.42 };
const BENCH = { x: 1.0, w: 1.7, top: 0.9, z: -0.7, d: 0.62 };
const KETTLE = { x: 0.78, z: -0.68, r: 0.22, base: 0.14, h: 0.42 };
const LEVER = { x: 1.62, z: -0.5, pivot: 0.98, arm: 0.3, lean: 0.55 };
const HAND = { x: 1.2, z: -0.52 };
const BEACON = { x: 0.3, y: 1.27, z: -0.74 };
const BRASS = 0xd8a24a;
const DARK = 0x2a2f38;
const STEEL = 0xc3c9cf;
const WIRE_HEX: Record<Wire, number> = { live: 0x7a4a2a, neutral: 0x2b62b8, earth: 0x3a9a4a };
const YELLOW = 0xe8d23a;
const COPPER = 0xd08a4a;
/** the fuses are told apart by the colour of their bodies; the rack's labels use the same colours */
const FUSE_HEX = [0xc8504a, 0x6b7280, 0x3b7dd8, 0x8a5a3a];
const FUSE_CSS = ['#c8504a', '#6b7280', '#3b7dd8', '#8a5a3a'];
const SOOT = 0x2b2622;
const EARTH_BITS = 5;

export function build(kit: ExhibitKit): Exhibit<PlugRig> {
  const object = new THREE.Group();
  // the printed plates are on a texture of this exhibit's own: the hall's shared one is full
  const plates = new OwnPlates('power-plug-and-fuse-plates', 1024, 384);
  const zPlate = FACE + 0.002;

  /* ---- the board, on two posts in front of the wall ---- */
  kit.paint.box(B.w, B.y1 - B.y0, 0.06, 0, (B.y0 + B.y1) / 2, FACE - 0.03, 0xece6d6);
  kit.steel.box(B.w + 0.1, 0.06, 0.1, 0, B.y1 + 0.03, FACE - 0.03, DARK);
  kit.steel.box(B.w + 0.1, 0.06, 0.1, 0, B.y0 - 0.03, FACE - 0.03, DARK);
  for (const x of [-B.w / 2 - 0.02, B.w / 2 + 0.02]) kit.steel.box(0.06, B.y1 - B.y0 + 0.12, 0.1, x, (B.y0 + B.y1) / 2, FACE - 0.03, DARK);
  for (const x of [-1.5, 1.5]) kit.steel.box(0.1, B.y1 + 0.42, 0.1, x, (B.y1 + 0.42) / 2, FACE - 0.13, 0x4b5059);
  kit.paint.box(2.6, 0.32, 0.05, 0, B.y1 + 0.24, FACE - 0.055, 0x17384a);

  /* ---- the plug, seen from the back with its cover off ---- */
  kit.paint.box(PW, PH, 0.07, PX, PY, FACE + 0.035, 0xf1ede2);
  kit.paint.box(PW - 0.12, PH - 0.12, 0.012, PX, PY, FACE + 0.076, 0x4a5058);
  // earth: the terminal and the long pin behind it
  kit.steel.box(0.2, 0.16, 0.04, PX, 2.42, FACE + 0.1, BRASS);
  // neutral
  kit.steel.box(0.26, 0.16, 0.04, PX - 0.43, 1.78, FACE + 0.1, BRASS);
  // live: the terminal, a strap up to the fuse's lower clip, the upper clip and the pin above it
  kit.steel.box(0.2, 0.14, 0.04, PX + 0.43, 1.72, FACE + 0.1, BRASS);
  kit.steel.box(0.05, 0.12, 0.03, PX + 0.43, 1.83, FACE + 0.095, BRASS);
  for (const y of [HOLDER[1] - 0.17, HOLDER[1] + 0.17]) kit.steel.box(0.15, 0.07, 0.05, HOLDER[0], y, FACE + 0.1, BRASS);
  kit.steel.box(0.26, 0.13, 0.04, PX + 0.43, 2.4, FACE + 0.1, BRASS);
  // a screw in each terminal
  for (const [x, y] of [[PX, 2.42], [PX - 0.43, 1.78], [PX + 0.43, 1.72]]) kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12), x, y, FACE + 0.13, Math.PI / 2), 0x8b929b);
  // the cable grip, and the cable down and along to the kettle
  kit.paint.box(0.42, 0.09, 0.05, PX, 1.32, FACE + 0.105, 0xd8d2c4);
  for (const dx of [-0.16, 0.16]) kit.steel.add(place(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), PX + dx, 1.32, FACE + 0.14, Math.PI / 2), 0x8b929b);
  const CABLE = 0xe4e0d6;
  kit.paint.box(0.13, 0.3, 0.07, PX, 1.19, FACE + 0.045, CABLE);
  kit.paint.box(1.38, 0.1, 0.07, PX + 0.64, 1.09, FACE + 0.045, CABLE);
  kit.paint.beam([PX + 1.3, 1.09, FACE + 0.045], [KETTLE.x - 0.2, BENCH.top + 0.07, KETTLE.z - 0.2], 0.08, CABLE);

  /* ---- the switch, the two meters and the fuse rack ---- */
  kit.paint.box(0.3, 0.42, 0.04, SWITCH.x, SWITCH.y, FACE + 0.02, 0xf4f1e8);
  for (const m of [AMMETER, CASE_METER]) kit.paint.box(0.46, 0.2, 0.05, m.x, m.y, FACE + 0.025, 0x1f2a36);
  kit.paint.box(1.5, 0.6, 0.03, 1.055, RACK[0][1], FACE + 0.015, 0x3a4150);
  for (const [x, y] of RACK) for (const s of [-1, 1]) kit.steel.box(0.15, 0.06, 0.05, x, y + s * 0.17, FACE + 0.05, BRASS);

  /* ---- the bench, the kettle, the model hand, the beacon and the lever's block ---- */
  kit.stone.box(BENCH.w - 0.1, BENCH.top - 0.08, BENCH.d - 0.08, BENCH.x, (BENCH.top - 0.08) / 2, BENCH.z, 0xb9b4a8);
  kit.timber.box(BENCH.w, 0.08, BENCH.d, BENCH.x, BENCH.top - 0.04, BENCH.z, 0xc8a878);
  kit.colliders.push(boxCollider(0, 1.65, -0.82, B.w + 0.2, 3.3, 1.0));
  const K = KETTLE;
  const top = BENCH.top;
  kit.paint.box(0.56, K.base, 0.46, K.x, top + K.base / 2, K.z, 0x30353d);
  kit.steel.cyl(K.r - 0.02, K.r, K.h, K.x, top + K.base, K.z, STEEL, 24);
  kit.steel.cyl(K.r - 0.05, K.r - 0.02, 0.03, K.x, top + K.base + K.h, K.z, 0xaab1b8, 24);
  kit.paint.cyl(0.035, 0.035, 0.05, K.x, top + K.base + K.h + 0.03, K.z, 0x1d1f23, 12);
  // spout on the left, a handle over the top
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.06, 0.22, 10), K.x - K.r - 0.05, top + K.base + K.h * 0.72, K.z, 0, 0, 0.9), STEEL);
  for (const s of [-1, 1]) kit.paint.box(0.03, 0.2, 0.04, K.x + s * 0.15, top + K.base + K.h + 0.1, K.z, 0x1d1f23);
  kit.paint.box(0.34, 0.035, 0.05, K.x, top + K.base + K.h + 0.2, K.z, 0x1d1f23);
  // the cut-away front of the base: the brass tab is part of the metal case
  kit.paint.box(0.5, 0.1, 0.012, K.x, top + K.base / 2, K.z + 0.236, 0x14171b);
  kit.steel.box(0.04, 0.1, 0.03, K.x + 0.22, top + K.base / 2, K.z + 0.245, STEEL);
  // the model hand on its stand: an arm from the post to the kettle's side, earthed through its lamp
  kit.steel.cyl(0.022, 0.022, 0.42, HAND.x, top, HAND.z, 0x8b929b, 10);
  kit.paint.box(0.2, 0.03, 0.2, HAND.x, top + 0.015, HAND.z, DARK);
  const SKIN = 0xe3d5c0;
  const wrist: [number, number, number] = [HAND.x - 0.02, top + 0.42, HAND.z];
  const palm: [number, number, number] = [K.x + K.r + 0.05, top + K.base + 0.26, K.z + 0.1];
  kit.paint.beam(wrist, palm, 0.06, SKIN);
  kit.paint.box(0.05, 0.13, 0.12, palm[0] - 0.02, palm[1], palm[2], SKIN);
  for (let f = 0; f < 4; f++) kit.paint.box(0.07, 0.026, 0.026, palm[0] - 0.05, palm[1] + 0.05 - f * 0.033, palm[2] - 0.02, SKIN);
  kit.steel.box(0.14, 0.012, 0.14, HAND.x + 0.24, top + 0.006, HAND.z, BRASS);
  kit.steel.beam([HAND.x + 0.05, top + 0.02, HAND.z], [HAND.x + 0.24, top + 0.02, HAND.z], 0.014, 0x3a9a4a);
  // the warning beacon on its post
  kit.steel.cyl(0.02, 0.02, BEACON.y - top - 0.05, BEACON.x, top, BEACON.z, 0x8b929b, 8);
  kit.paint.cyl(0.06, 0.06, 0.03, BEACON.x, BEACON.y - 0.07, BEACON.z, DARK, 12);
  // the fault lever's block, and the rod that carries its push to the wire inside the kettle's base
  kit.paint.box(0.2, 0.08, 0.16, LEVER.x, top + 0.04, LEVER.z, 0x8a2a22);
  kit.steel.beam([LEVER.x - 0.1, top + 0.05, LEVER.z], [K.x + 0.3, top + 0.07, K.z + 0.25], 0.016, 0x8b929b);

  /* ---- printed plates ---- */
  plates.add(2.5, 0.26, [0, B.y1 + 0.24, FACE - 0.028], (c, w, h) => {
    c.fillStyle = '#17384a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.44}px ${FONT}`;
    c.fillText('Plug and fuse', w / 2, h * 0.34);
    c.font = `600 ${h * 0.24}px ${BODY}`;
    c.fillStyle = '#bfe6f0';
    c.fillText('Wire the plug, choose the fuse, then try a fault', w / 2, h * 0.77);
  }, { px: 300 });
  const note = (text: string, colour = '#14213a', back = '#f7f4ea', weight = 800) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${weight} ${h * 0.66}px ${weight === 800 ? FONT : BODY}`;
    fitText(c, text, w / 2, h * 0.55, w * 0.94);
  };
  const lines = (rows: string[], back: string, colour: string, bold = 0) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = back;
    c.fillRect(0, 0, w, h);
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    rows.forEach((row, i) => {
      c.font = i === bold ? `800 ${(h / rows.length) * 0.6}px ${FONT}` : `600 ${(h / rows.length) * 0.52}px ${BODY}`;
      fitText(c, row, w / 2, (h * (i + 0.55)) / rows.length, w * 0.95);
    });
  };
  // the terminals' letters, as on a real plug, and the fuse
  plates.add(0.12, 0.12, [PX + 0.17, 2.42, FACE + 0.083], note('E', '#f7f4ea', '#4a5058'), { px: 360 });
  plates.add(0.12, 0.12, [PX - 0.43, 1.94, FACE + 0.083], note('N', '#f7f4ea', '#4a5058'), { px: 360 });
  plates.add(0.12, 0.12, [PX + 0.23, 1.72, FACE + 0.083], note('L', '#f7f4ea', '#4a5058'), { px: 360 });
  plates.add(0.22, 0.09, [HOLDER[0] - 0.24, HOLDER[1], FACE + 0.083], note('fuse', '#f7f4ea', '#4a5058', 600), { px: 360 });
  plates.add(0.86, 0.2, [-1.4, 1.09, zPlate], (c, w, h) => {
    c.fillStyle = '#f7f4ea';
    c.fillRect(0, 0, w, h);
    // the double-insulation symbol: a square inside a square
    c.strokeStyle = '#14213a';
    c.lineWidth = h * 0.07;
    c.strokeRect(h * 0.2, h * 0.16, h * 0.68, h * 0.68);
    c.strokeRect(h * 0.36, h * 0.32, h * 0.36, h * 0.36);
    c.fillStyle = '#14213a';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `600 ${h * 0.25}px ${BODY}`;
    fitText(c, 'Double insulation: with an', h * 1.1, h * 0.2, w - h * 1.2);
    fitText(c, 'insulating case, an appliance', h * 1.1, h * 0.5, w - h * 1.2);
    fitText(c, 'needs no earth wire', h * 1.1, h * 0.8, w - h * 1.2);
  }, { px: 360 });
  // the switch
  plates.add(0.3, 0.09, [SWITCH.x, SWITCH.y + 0.27, zPlate], note('Switch'), { px: 360 });
  plates.add(0.34, 0.07, [SWITCH.x, SWITCH.y - 0.26, zPlate], note('in the live wire', '#8a2a22', '#f7f4ea', 600), { px: 360 });
  plates.add(0.1, 0.06, [SWITCH.x + 0.09, SWITCH.y + 0.16, FACE + 0.042], note('ON', '#2e7d4f', '#f4f1e8'), { px: 360 });
  // the meters
  plates.add(0.5, 0.07, [AMMETER.x, AMMETER.y - 0.15, zPlate], note('Current in the live wire', '#14213a', '#f7f4ea', 600), { px: 360 });
  plates.add(0.5, 0.07, [CASE_METER.x, CASE_METER.y - 0.15, zPlate], note('Kettle’s case to earth', '#14213a', '#f7f4ea', 600), { px: 360 });
  // the rack
  plates.add(0.5, 0.09, [1.055, RACK[0][1] + 0.36, zPlate], note('Fuses'), { px: 360 });
  PLUG.fuses.forEach((rating, i) => plates.add(0.26, 0.1, [RACK[i][0], RACK[i][1] - 0.36, zPlate], note(`${rating} A`, '#ffffff', FUSE_CSS[i]), { px: 360 }));
  // the kettle's rating plate, with the energy sum
  const kW = PLUG.kettleWatts / 1000;
  const kWh = energyKWh(kW, PLUG.hours);
  plates.add(1.5, 0.36, [1.055, 1.82, zPlate], lines([`Kettle: ${PLUG.kettleWatts} W, ${PLUG.volts} V, metal case`, `In ${PLUG.hours * 60} minutes: ${kW.toFixed(1)} kW × ${PLUG.hours.toFixed(2)} h = ${kWh.toFixed(2)} kWh`, `At ${PLUG.centsPerKWh} cents per kWh (an example price) that costs ${costCents(kWh, PLUG.centsPerKWh).toFixed(0)} cents`], '#17384a', '#ffffff'), { px: 330 });

  /* ---- everything that moves, as boxes in one mesh ---- */
  // 0-1 the live wire and its bare end, 2-3 the neutral wire, 4-9 the earth wire in green and yellow lengths and
  // its end, 10-25 the four fuses (body, two caps, the fuse wire), 26 the switch, 27-28 the lever, 29 the live
  // wire's loose end inside the kettle's base
  const COUNT = 30;
  const moverMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 });
  const movers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), moverMat, COUNT);
  movers.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.8, -0.8), 2.7);
  const colour = new THREE.Color();
  const paint = (i: number, hex: number) => movers.setColorAt(i, colour.setHex(hex));
  paint(0, WIRE_HEX.live);
  paint(2, WIRE_HEX.neutral);
  for (let k = 0; k < EARTH_BITS; k++) paint(4 + k, k % 2 ? YELLOW : WIRE_HEX.earth);
  for (const i of [1, 3, 9]) paint(i, COPPER);
  for (let f = 0; f < 4; f++) {
    paint(10 + f * 4, FUSE_HEX[f]);
    paint(11 + f * 4, BRASS);
    paint(12 + f * 4, BRASS);
    paint(13 + f * 4, 0xe9edf0);
  }
  paint(26, 0xd94f43);
  paint(27, 0x8b929b);
  paint(28, 0xe2a51f);
  paint(29, WIRE_HEX.live);

  /* ---- what glows, as spheres in one mesh: the heating element, the beacon, the model hand's lamp and the fuse's flash ---- */
  const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
  const glows = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), glowMat, 4);
  glows.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.8, -0.8), 2.7);
  object.add(movers, glows);
  const printed = plates.build();
  if (printed) object.add(printed);

  // unseen blocks the hand takes hold of
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    object.add(m);
    return m;
  };
  const tipGrips: Record<Wire, THREE.Mesh> = { live: proxy(0.16, 0.18, 0.1), neutral: proxy(0.16, 0.18, 0.1), earth: proxy(0.16, 0.18, 0.1) };
  const fuseGrips = RACK.map(() => proxy(0.2, 0.44, 0.12));
  const rockerGrip = proxy(0.24, 0.3, 0.08);
  rockerGrip.position.set(SWITCH.x, SWITCH.y, FACE + 0.06);
  const leverGrip = proxy(0.16, 0.16, 0.16);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = {
    fuse: tag(HOLDER[0] + 0.02, HOLDER[1] + 0.3, FACE + 0.12),
    ammeter: tag(AMMETER.x, AMMETER.y - 0.06, FACE + 0.06),
    caseMeter: tag(CASE_METER.x, CASE_METER.y - 0.06, FACE + 0.06),
    kettle: tag(K.x, top + K.base + K.h + 0.24, K.z),
    hand: tag(HAND.x + 0.08, top + 0.56, HAND.z),
    lever: tag(LEVER.x, LEVER.pivot + LEVER.arm + 0.08, LEVER.z),
    earth: tag(PX - 0.3, 2.06, FACE + 0.12),
  };

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const NOQ = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const SC = new THREE.Vector3();
  const E = new THREE.Euler();
  const box = (i: number, x: number, y: number, z: number, w: number, h: number, d: number) => movers.setMatrixAt(i, M.compose(P.set(x, y, z), NOQ, SC.set(w, h, d)));
  /** a length of wire on the board, from one point to another */
  const run = (i: number, ax: number, ay: number, bx: number, by: number, thick: number) => {
    const len = Math.hypot(bx - ax, by - ay);
    Q.setFromEuler(E.set(0, 0, Math.atan2(by - ay, bx - ax)));
    movers.setMatrixAt(i, M.compose(P.set((ax + bx) / 2, (ay + by) / 2, FACE + 0.12), Q, SC.set(Math.max(0.001, len), thick, thick)));
  };
  const glow = (i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, from: THREE.Color, to: THREE.Color, t: number) => {
    glows.setMatrixAt(i, M.compose(P.set(x, y, z), NOQ, SC.set(sx, sy, sz)));
    glows.setColorAt(i, colour.copy(from).lerp(to, Math.max(0, Math.min(1, t))));
  };
  const cold = new THREE.Color(0x3a2a22);
  const hot = new THREE.Color(0xff7a2a);
  const redOff = new THREE.Color(0x4a1614);
  const redOn = new THREE.Color(0xff3a2a);
  const lampOff = new THREE.Color(0x4a4636);
  const lampOn = new THREE.Color(0xfff0a8);
  const white = new THREE.Color(0xfff6d0);

  const pose = (p: PlugPose) => {
    /* the three wires: from the cable grip to wherever their ends are */
    const wire = (w: Wire, at: number, bits: number) => {
      const [rx, ry] = ROOTS[w];
      const [tx, ty] = p.tips[w];
      for (let k = 0; k < bits; k++) run(at + k, rx + ((tx - rx) * k) / bits, ry + ((ty - ry) * k) / bits, rx + ((tx - rx) * (k + 1)) / bits, ry + ((ty - ry) * (k + 1)) / bits, 0.05);
      // the bare end points the way the wire runs
      const a = Math.atan2(ty - ry, tx - rx);
      Q.setFromEuler(E.set(0, 0, a));
      movers.setMatrixAt(at + bits, M.compose(P.set(tx + Math.cos(a) * 0.03, ty + Math.sin(a) * 0.03, FACE + 0.12), Q, SC.set(0.1, 0.03, 0.03)));
      tipGrips[w].position.set(tx, ty, FACE + 0.12);
    };
    wire('live', 0, 1);
    wire('neutral', 2, 1);
    wire('earth', 4, EARTH_BITS);
    /* the fuses */
    p.fuses.forEach((f, i) => {
      const z = FACE + 0.1 + f.lift * 0.08;
      box(10 + i * 4, f.x, f.y, z, 0.1, 0.28, 0.1);
      box(11 + i * 4, f.x, f.y + 0.17, z, 0.115, 0.07, 0.115);
      box(12 + i * 4, f.x, f.y - 0.17, z, 0.115, 0.07, 0.115);
      // the fuse wire shows through a window in the body: once melted, only a stub is left and the body is sooty
      if (f.blown) box(13 + i * 4, f.x, f.y + 0.1, z + 0.052, 0.02, 0.05, 0.006);
      else box(13 + i * 4, f.x, f.y, z + 0.052, 0.02, 0.24, 0.006);
      paint(10 + i * 4, f.blown ? SOOT : FUSE_HEX[i]);
      fuseGrips[i].position.set(f.x, f.y, z);
    });
    /* the switch: its lower half out when off, its upper half out when on */
    const tilt = (p.rocker - 0.5) * 0.5;
    Q.setFromEuler(E.set(tilt, 0, 0));
    movers.setMatrixAt(26, M.compose(P.set(SWITCH.x, SWITCH.y - 0.02, FACE + 0.05), Q, SC.set(0.16, 0.24, 0.04)));
    /* the fault lever leans to the right at rest and is pushed over to the left */
    const lean = LEVER.lean * (1 - 2 * p.lever);
    Q.setFromEuler(E.set(0, 0, -lean));
    P.set(0, LEVER.arm / 2, 0).applyQuaternion(Q);
    movers.setMatrixAt(27, M.compose(P.set(LEVER.x + P.x, LEVER.pivot + P.y, LEVER.z), Q, SC.set(0.03, LEVER.arm, 0.03)));
    const kx = LEVER.x + Math.sin(lean) * LEVER.arm;
    const ky = LEVER.pivot + Math.cos(lean) * LEVER.arm;
    box(28, kx, ky, LEVER.z, 0.09, 0.09, 0.09);
    leverGrip.position.set(kx, ky, LEVER.z);
    /* inside the kettle's base: the live wire's loose end lies flat until the lever pushes it up against the case */
    const swing = p.lever * 1.2;
    Q.setFromEuler(E.set(0, 0, swing));
    P.set(0.07, 0, 0).applyQuaternion(Q);
    movers.setMatrixAt(29, M.compose(P.set(K.x + 0.08 + P.x, top + 0.035 + P.y, K.z + 0.25), Q, SC.set(0.14, 0.022, 0.022)));
    /* the glows */
    glow(0, K.x - 0.08, top + K.base / 2, K.z + 0.244, 0.13, 0.022, 0.008, cold, hot, p.element);
    glow(1, BEACON.x, BEACON.y, BEACON.z, 0.065, 0.065, 0.065, redOff, redOn, p.beacon);
    glow(2, HAND.x, top + 0.46, HAND.z, 0.045, 0.045, 0.045, lampOff, lampOn, p.hand);
    const flash = Math.max(0, Math.min(1, p.flash));
    glow(3, HOLDER[0], HOLDER[1], FACE + 0.17, 0.2 * flash + 0.001, 0.2 * flash + 0.001, 0.02 * flash + 0.001, white, white, 1);
    movers.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
    if (movers.instanceColor) movers.instanceColor.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
  };
  const REST: PlugPose = { tips: FREE, fuses: RACK.map(([x, y]) => ({ x, y, lift: 0, blown: false })), rocker: 0, lever: 0, element: 0, beacon: 0, hand: 0, flash: 0 };
  pose(REST);

  const rig: PlugRig = {
    root: object,
    tips: tipGrips,
    fuses: fuseGrips,
    rocker: rockerGrip,
    lever: leverGrip,
    carryZ: FACE + 0.14,
    leverZ: LEVER.z,
    spots: {
      terminals: TERMINALS,
      free: FREE,
      rack: RACK,
      holder: HOLDER,
      leverTravel: 2 * Math.sin(LEVER.lean) * LEVER.arm,
      bounds: { minX: -B.w / 2 + 0.15, maxX: B.w / 2 - 0.15, minY: B.y0 + 0.15, maxY: B.y1 - 0.15 },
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
    // square on to the board; the game slides the picture up so that the target sits in the middle of the space the panel leaves free
    shot: { position: [0, 2.07, 4.65], target: [0, 1.9, FACE], fov: 47 },
    dispose() {
      plates.dispose();
      movers.geometry.dispose();
      glows.geometry.dispose();
      for (const o of [...Object.values(tipGrips), ...fuseGrips, rockerGrip, leverGrip]) o.geometry.dispose();
      moverMat.dispose();
      glowMat.dispose();
      unseen.dispose();
    },
  };
}
