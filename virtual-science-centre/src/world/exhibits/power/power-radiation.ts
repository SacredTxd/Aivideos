// What stops radiation: a bench in the shielded corner with a GM tube and counter, a holder for one source at
// a time, a slot for an absorber between the two, three absorbers in a row (paper, 5 mm of aluminium, 5 cm of
// lead), a lead-lined box of alpha, beta and gamma sources, a pot with a short-lived sample, and a pair of long
// tongs. Two boards on the wall behind fill in as the student works: a tally of the counts in one minute, and
// the short-lived sample's decay curve with a cursor to read it by.
// Distances and thicknesses on the bench are not to scale (the model file says why that matters for alpha).
// Built around its own origin: the visitor stands on the +z side and the wall is behind. Under 3 m tall.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { ABSORBERS, HELD, RAD, SHEETS, SOURCES, shortRate, type Absorber, type Held, type Sheet } from '../../../stations/sims/power/power-radiation.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { OwnPlates } from './kit/own-plates';
import { fitText } from '../../../core/lettering';

type XY = [number, number];

export interface RadPose {
  /** the middle of each source's capsule, on the bench's line */
  capsules: Record<Held, { x: number; y: number }>;
  /** where the tongs' tips are, and how far they are closed (0 open, 1 gripping) */
  tongs: { x: number; y: number; grip: number };
  /** the middle of each absorber */
  sheets: Record<Sheet, { x: number; y: number }>;
  /** the thirteen bars of the tally, in counts: background, then each source with nothing, paper, aluminium and lead in the way. A negative number hides a bar */
  bars: readonly number[];
  /** the decay graph: the points counted so far, how far the smooth curve is drawn (in seconds) and where the cursor is (null hides it) */
  points: readonly { t: number; rate: number }[];
  curveTo: number;
  cursor: number | null;
  /** the counter's lamp, 0 to 1 */
  lamp: number;
}

export interface RadRig {
  /** the exhibit itself: its matrix takes the bench's own x and y to the world */
  root: THREE.Object3D;
  /** what the hand takes hold of */
  capsules: Record<Held, THREE.Object3D>;
  sheets: Record<Sheet, THREE.Object3D>;
  cursor: THREE.Object3D;
  /** z of the plane things on the bench are carried in, and of the graph's face, in the exhibit's own space */
  carryZ: number;
  boardZ: number;
  spots: {
    /** where each capsule's middle is in its well (or pot), and in the holder */
    wells: Record<Held, XY>;
    holder: XY;
    /** where each absorber's middle is in the row, and in the slot */
    rack: Record<Sheet, XY>;
    slot: XY;
    /** where the tongs' tips rest, and the height things are carried at */
    tongs: XY;
    travel: number;
    /** how far above a capsule's middle the tongs grip it */
    gripAbove: number;
    /** the line the radiation travels along: from the source's face to the tube's window, and the absorber's near face */
    beam: { from: number; to: number; y: number; z: number; face: Record<Sheet, number> };
    /** the decay graph's time axis: x at 0 s and at the end, and the time at the end */
    graph: { x0: number; x1: number; tMax: number };
    bounds: { minX: number; maxX: number; minY: number; maxY: number };
  };
  pose(p: RadPose): void;
  /** sources in the box, absorbers in their row, boards blank */
  reset(): void;
  tags: { counter: THREE.Object3D; holder: THREE.Object3D; cursor: THREE.Object3D; bar: THREE.Object3D };
  /** Put the bar tag on top of bar i of the tally. */
  tagBar(i: number, counts: number): void;
  setHighlight(on: boolean): void;
}

const BOARD_Z = -1.3;
const LINE_Z = -0.85;
const TOP = 0.9;
const BEAM = 1.15;
const BENCH = { w: 4.4, d: 0.8 };
const TUBE = { x0: -0.8, x1: -0.4, r: 0.05 };
const SLOT = -0.2;
const HOLDER = 0.08;
const COUNTER = { x: -1.84, w: 0.44, h: 0.36, d: 0.3 };
const RACK: Record<Sheet, number> = { paper: -1.5, aluminium: -1.25, lead: -0.98 };
const THICK: Record<Sheet, number> = { paper: 0.012, aluminium: 0.035, lead: 0.15 };
const SHEET = { h: 0.36, d: 0.3 };
const SHEET_Y = TOP + SHEET.h / 2;
const WELLS: Record<Held, number> = { alpha: 0.72, beta: 1.0, gamma: 1.28, short: 1.88 };
const WELL_Y = 1.12;
const CAPSULE = { w: 0.09, h: 0.13 };
const TONGS: XY = [0.42, 0.97];
const TONG_LENGTH = 0.42;
const TRAVEL = 1.56;
const CHART = { y0: 1.42, y1: 2.52, w: 1.9 };
const BARS = { cx: -1.05, x0: -1.74, x1: -0.16, y0: 1.6, y1: 2.36, max: 600 };
const GRAPH = { cx: 1.05, x0: 0.44, x1: 1.9, y0: 1.62, y1: 2.36, tMax: RAD.short.runFor, max: 1000 };
const DARK = 0x2a2f38;
const CAPSULE_HEX: Record<Held, number> = { alpha: 0xd9534f, beta: 0x3b7dd8, gamma: 0xe2a51f, short: 0x8a5fc9 };
const CAPSULE_CSS: Record<Held, string> = { alpha: '#d9534f', beta: '#3b7dd8', gamma: '#b9820f', short: '#8a5fc9' };
const SHEET_HEX: Record<Sheet, number> = { paper: 0xf3ecd8, aluminium: 0xb4bec8, lead: 0x555060 };
/** the tally's bars are coloured by what was in the way */
const BAR_HEX: Record<Absorber, number> = { none: 0x2f6fb0, paper: 0xc9a66b, aluminium: 0x8fa3b5, lead: 0x4a4458 };
const BAR_CSS: Record<Absorber, string> = { none: '#2f6fb0', paper: '#c9a66b', aluminium: '#8fa3b5', lead: '#4a4458' };
const BAR_NAME: Record<Absorber, string> = { none: 'nothing', paper: 'paper', aluminium: 'aluminium', lead: 'lead' };
/** the tally's bars sit in slots: background, a gap, then three groups of four with gaps between */
const GROUP_START = [0, 1.4, 5.8, 10.2];
const BAR_SLOT = (BARS.x1 - BARS.x0) / 14.2;
const barX = (i: number): number => {
  const group = i === 0 ? 0 : 1 + Math.floor((i - 1) / 4);
  const within = i === 0 ? 0 : (i - 1) % 4;
  return BARS.x0 + (GROUP_START[group] + within + 0.5) * BAR_SLOT;
};
const barY = (counts: number): number => BARS.y0 + (Math.min(BARS.max, Math.max(0, counts)) / BARS.max) * (BARS.y1 - BARS.y0);
const graphX = (t: number): number => GRAPH.x0 + (t / GRAPH.tMax) * (GRAPH.x1 - GRAPH.x0);
const graphY = (rate: number): number => GRAPH.y0 + (Math.min(GRAPH.max, Math.max(0, rate)) / GRAPH.max) * (GRAPH.y1 - GRAPH.y0);
const SEGMENTS = 24;
const POINTS = RAD.short.runFor / RAD.short.every;

export function build(kit: ExhibitKit): Exhibit<RadRig> {
  const object = new THREE.Group();

  /* ---- the bench ---- */
  kit.stone.box(BENCH.w - 0.12, TOP - 0.08, BENCH.d - 0.1, 0, (TOP - 0.08) / 2, LINE_Z, 0xb9b4a8);
  kit.timber.box(BENCH.w, 0.08, BENCH.d, 0, TOP - 0.04, LINE_Z, 0xc8a878);
  // a rail along the front edge carries the names of what stands behind it
  const RAIL_Z = LINE_Z + BENCH.d / 2 - 0.02;
  kit.paint.box(BENCH.w - 0.1, 0.12, 0.02, 0, TOP + 0.06, RAIL_Z, 0x17384a);
  kit.colliders.push(boxCollider(0, 1.4, -0.92, BENCH.w + 0.1, 2.8, 1.0));

  /* ---- the counter, the GM tube on its stand and the lead between them ---- */
  kit.paint.box(COUNTER.w, COUNTER.h, COUNTER.d, COUNTER.x, TOP + COUNTER.h / 2, LINE_Z, 0x39424f);
  kit.paint.box(COUNTER.w - 0.08, 0.14, 0.01, COUNTER.x, TOP + 0.25, LINE_Z + COUNTER.d / 2 + 0.005, 0x10151c);
  kit.steel.add(place(new THREE.CylinderGeometry(TUBE.r, TUBE.r, TUBE.x1 - TUBE.x0, 16), (TUBE.x0 + TUBE.x1) / 2, BEAM, LINE_Z, 0, 0, Math.PI / 2), 0x6b7280);
  // the thin window at the end that faces the source
  kit.steel.add(place(new THREE.CylinderGeometry(TUBE.r * 0.82, TUBE.r * 0.82, 0.012, 16), TUBE.x1 + 0.004, BEAM, LINE_Z, 0, 0, Math.PI / 2), 0xd8dde2);
  kit.steel.cyl(0.02, 0.02, BEAM - TOP - TUBE.r, -0.62, TOP, LINE_Z, 0x8b929b, 10);
  kit.steel.box(0.12, 0.02, 0.14, -0.62, TOP + 0.01, LINE_Z, 0x4b5059);
  kit.paint.beam([TUBE.x0, BEAM, LINE_Z], [-0.92, TOP + 0.03, LINE_Z - 0.12], 0.018, 0x1d1f23);
  kit.paint.beam([-0.92, TOP + 0.03, LINE_Z - 0.12], [COUNTER.x + COUNTER.w / 2, TOP + 0.08, LINE_Z - 0.1], 0.018, 0x1d1f23);

  /* ---- the slot for an absorber, and the holder for a source ---- */
  for (const dz of [-0.17, 0.17]) for (const dx of [-0.1, 0.1]) kit.steel.box(0.02, 0.07, 0.02, SLOT + dx, TOP + 0.035, LINE_Z + dz, 0x8b929b);
  kit.steel.cyl(0.018, 0.018, BEAM - CAPSULE.h / 2 - TOP - 0.02, HOLDER, TOP, LINE_Z, 0x8b929b, 10);
  kit.steel.box(0.13, 0.02, 0.13, HOLDER, BEAM - CAPSULE.h / 2 - 0.01, LINE_Z, 0x4b5059);

  /* ---- the tongs' stand ---- */
  kit.steel.cyl(0.05, 0.06, 0.08, TONGS[0], TOP, LINE_Z, 0x4b5059, 12);

  /* ---- the lead-lined box: a timber case, the grey lead showing round the wells, and its lid standing open ---- */
  const BOX = { x: 1.0, w: 0.92, d: 0.4, h: 0.2 };
  kit.timber.box(BOX.w, BOX.h, BOX.d, BOX.x, TOP + BOX.h / 2, LINE_Z, 0x8a6a48);
  kit.stone.box(BOX.w - 0.06, 0.02, BOX.d - 0.06, BOX.x, TOP + BOX.h + 0.01, LINE_Z, 0x6a6672);
  for (const s of SOURCES) kit.paint.box(0.13, 0.006, 0.13, WELLS[s], TOP + BOX.h + 0.022, LINE_Z, 0x1a1c20);
  kit.timber.box(BOX.w, 0.34, 0.03, BOX.x, TOP + BOX.h + 0.17, LINE_Z - BOX.d / 2 - 0.015, 0x8a6a48);
  kit.stone.box(BOX.w - 0.06, 0.3, 0.02, BOX.x, TOP + BOX.h + 0.17, LINE_Z - BOX.d / 2 + 0.008, 0x6a6672);
  /* ---- the short-lived sample's own lead pot ---- */
  kit.stone.cyl(0.11, 0.12, 0.2, WELLS.short, TOP, LINE_Z, 0x6a6672, 16);
  kit.paint.cyl(0.07, 0.07, 0.006, WELLS.short, TOP + 0.2, LINE_Z, 0x1a1c20, 12);

  /* ---- the two boards on the wall ---- */
  for (const cx of [BARS.cx, GRAPH.cx]) {
    kit.paint.box(CHART.w + 0.1, CHART.y1 - CHART.y0 + 0.1, 0.04, cx, (CHART.y0 + CHART.y1) / 2, BOARD_Z - 0.022, DARK);
    for (const dx of [-0.7, 0.7]) kit.steel.box(0.06, CHART.y0, 0.06, cx + dx, CHART.y0 / 2, BOARD_Z - 0.06, 0x4b5059);
  }

  /* ---- printed plates, on a texture of this exhibit's own: the hall's shared one is full ---- */
  const plates = new OwnPlates('power-radiation-plates', 1032, 512);
  const INK = '#14213a';
  const zPlate = BOARD_Z;
  /** the two boards are printed at this many pixels a metre, so that they sit side by side on the texture */
  const CHART_PX = 269;
  // the tally of counts in one minute
  plates.add(CHART.w, CHART.y1 - CHART.y0, [BARS.cx, (CHART.y0 + CHART.y1) / 2, zPlate], (c, w, h) => {
    const X = (x: number) => ((x - (BARS.cx - CHART.w / 2)) / CHART.w) * w;
    const Y = (y: number) => ((CHART.y1 - y) / (CHART.y1 - CHART.y0)) * h;
    const m = w / CHART.w;
    c.fillStyle = '#fbfaf4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = INK;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `800 ${0.075 * m}px ${FONT}`;
    fitText(c, 'Counts in one minute', X(BARS.cx - CHART.w / 2 + 0.05), Y(2.45), 0.7 * m);
    // what was in the way, by colour
    ABSORBERS.forEach((a, i) => {
      const x = BARS.x1 - (4 - i) * 0.265;
      c.fillStyle = BAR_CSS[a];
      c.fillRect(X(x), Y(2.49), 0.25 * m, 0.08 * m);
      c.fillStyle = a === 'paper' || a === 'aluminium' ? INK : '#ffffff';
      c.textAlign = 'center';
      c.font = `700 ${0.048 * m}px ${BODY}`;
      fitText(c, BAR_NAME[a], X(x + 0.125), Y(2.45), 0.23 * m);
    });
    // the scale
    c.strokeStyle = '#c9cdd6';
    c.lineWidth = Math.max(1, 0.004 * m);
    c.textAlign = 'right';
    c.font = `600 ${0.05 * m}px ${BODY}`;
    for (let v = 0; v <= BARS.max; v += 100) {
      const y = Y(barY(v));
      c.beginPath();
      c.moveTo(X(BARS.x0), y);
      c.lineTo(X(BARS.x1), y);
      c.stroke();
      c.fillStyle = INK;
      if (v % 200 === 0) c.fillText(String(v), X(BARS.x0 - 0.03), y);
    }
    c.strokeStyle = INK;
    c.lineWidth = Math.max(1.5, 0.008 * m);
    c.beginPath();
    c.moveTo(X(BARS.x0), Y(BARS.y1));
    c.lineTo(X(BARS.x0), Y(BARS.y0));
    c.lineTo(X(BARS.x1), Y(BARS.y0));
    c.stroke();
    // the groups
    c.textAlign = 'center';
    c.font = `800 ${0.06 * m}px ${FONT}`;
    c.fillStyle = INK;
    fitText(c, 'none', X(barX(0)), Y(1.535), 0.2 * m);
    c.font = `600 ${0.038 * m}px ${BODY}`;
    fitText(c, '(background)', X(barX(0) + 0.02), Y(1.47), 0.3 * m);
    SOURCES.forEach((s, g) => {
      c.fillStyle = CAPSULE_CSS[s];
      c.font = `800 ${0.06 * m}px ${FONT}`;
      fitText(c, `${s} source`, X((barX(1 + g * 4) + barX(4 + g * 4)) / 2), Y(1.52), 0.44 * m);
    });
  }, { px: CHART_PX });
  // the decay graph
  plates.add(CHART.w, CHART.y1 - CHART.y0, [GRAPH.cx, (CHART.y0 + CHART.y1) / 2, zPlate], (c, w, h) => {
    const X = (x: number) => ((x - (GRAPH.cx - CHART.w / 2)) / CHART.w) * w;
    const Y = (y: number) => ((CHART.y1 - y) / (CHART.y1 - CHART.y0)) * h;
    const m = w / CHART.w;
    c.fillStyle = '#fbfaf4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = INK;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = `800 ${0.07 * m}px ${FONT}`;
    fitText(c, 'Short-lived sample: corrected count rate / counts per minute', X(GRAPH.cx - CHART.w / 2 + 0.05), Y(2.455), 1.8 * m);
    c.strokeStyle = '#c9cdd6';
    c.lineWidth = Math.max(1, 0.004 * m);
    c.font = `600 ${0.05 * m}px ${BODY}`;
    for (let v = 0; v <= GRAPH.max; v += 200) {
      const y = Y(graphY(v));
      c.beginPath();
      c.moveTo(X(GRAPH.x0), y);
      c.lineTo(X(GRAPH.x1), y);
      c.stroke();
      c.textAlign = 'right';
      c.fillText(String(v), X(GRAPH.x0 - 0.03), y);
    }
    for (let t = 0; t <= GRAPH.tMax; t += 10) {
      const x = X(graphX(t));
      c.beginPath();
      c.moveTo(x, Y(GRAPH.y0));
      c.lineTo(x, Y(GRAPH.y1));
      c.stroke();
      c.textAlign = 'center';
      if (t % 30 === 0) c.fillText(String(t), x, Y(GRAPH.y0 - 0.055));
    }
    c.strokeStyle = INK;
    c.lineWidth = Math.max(1.5, 0.008 * m);
    c.beginPath();
    c.moveTo(X(GRAPH.x0), Y(GRAPH.y1));
    c.lineTo(X(GRAPH.x0), Y(GRAPH.y0));
    c.lineTo(X(GRAPH.x1), Y(GRAPH.y0));
    c.stroke();
    c.font = `600 ${0.045 * m}px ${BODY}`;
    c.textAlign = 'right';
    c.fillText('time / s', X(GRAPH.x1), Y(GRAPH.y0 - 0.14));
  }, { px: CHART_PX });
  // the names on the rail
  const name = (text: string, x: number, width: number, colour = '#ffffff') =>
    plates.add(width, 0.1, [x, TOP + 0.06, RAIL_Z + 0.011], (c, w, h) => {
      c.fillStyle = '#17384a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = colour;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${h * 0.68}px ${BODY}`;
      fitText(c, text, w / 2, h * 0.55, w * 0.96);
    }, { px: 360 });
  name('Counter', COUNTER.x, 0.36);
  name('paper', RACK.paper, 0.2, '#ffe9a8');
  name('aluminium', RACK.aluminium, 0.27, '#ffe9a8');
  name('lead', RACK.lead, 0.2, '#ffe9a8');
  name('GM tube', -0.6, 0.34);
  name('slot', SLOT, 0.2, '#ffe9a8');
  name('holder', HOLDER, 0.24);
  name('tongs', TONGS[0], 0.22);
  name('Lead-lined box', BOX.x, 0.6);
  name('Short-lived sample', WELLS.short, 0.5);
  // the letters on the box, under each well
  plates.add(BOX.w, 0.1, [BOX.x, TOP + 0.15, LINE_Z + BOX.d / 2 + 0.002], (c, w, h) => {
    c.fillStyle = '#8a6a48';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    SOURCES.forEach((s) => {
      const x = ((WELLS[s] - (BOX.x - BOX.w / 2)) / BOX.w) * w;
      c.fillStyle = '#fbfaf4';
      c.fillRect(x - h * 1.25, h * 0.08, h * 2.5, h * 0.84);
      c.fillStyle = CAPSULE_CSS[s];
      c.font = `800 ${h * 0.6}px ${FONT}`;
      fitText(c, s, x, h * 0.54, h * 2.3);
    });
  }, { px: 360 });
  // the warning sign inside the lid: the radiation trefoil
  plates.add(0.26, 0.26, [BOX.x, TOP + BOX.h + 0.17, LINE_Z - BOX.d / 2 + 0.02], (c, w, h) => {
    c.fillStyle = '#f2c81e';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#14213a';
    c.lineWidth = w * 0.03;
    c.strokeRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94);
    c.fillStyle = '#14213a';
    const r = w * 0.36;
    c.beginPath();
    c.arc(w / 2, h / 2, r * 0.2, 0, Math.PI * 2);
    c.fill();
    for (let k = 0; k < 3; k++) {
      // one blade points straight down; the others are a third of a turn round
      const mid = Math.PI / 2 + (k * Math.PI * 2) / 3;
      c.beginPath();
      c.arc(w / 2, h / 2, r, mid - Math.PI / 6, mid + Math.PI / 6);
      c.arc(w / 2, h / 2, r * 0.3, mid + Math.PI / 6, mid - Math.PI / 6, true);
      c.closePath();
      c.fill();
    }
  }, { px: 300 });
  plates.add(COUNTER.w - 0.1, 0.05, [COUNTER.x, TOP + 0.14, LINE_Z + COUNTER.d / 2 + 0.002], (c, w, h) => {
    c.fillStyle = '#39424f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#dfe6ee';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${h * 0.7}px ${BODY}`;
    c.fillText('counts', w / 2, h * 0.55);
  }, { px: 360 });

  /* ---- everything that moves, as boxes in one mesh ---- */
  // 0-7 the four capsules (body and cap), 8-10 the tongs, 11-13 the absorbers, 14-26 the tally's bars,
  // 27-38 the graph's points, 39-62 its curve, 63-65 the cursor, its reading line and its knob, 66 the counter's lamp
  const CAP0 = 0;
  const TONG0 = 8;
  const SHEET0 = 11;
  const BAR0 = 14;
  const POINT0 = 27;
  const CURVE0 = POINT0 + POINTS;
  const CURSOR = CURVE0 + SEGMENTS;
  const LAMP = CURSOR + 3;
  const COUNT = LAMP + 1;
  const moverMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.15 });
  const movers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), moverMat, COUNT);
  movers.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, -1), 2.8);
  const colour = new THREE.Color();
  const paint = (i: number, hex: number) => movers.setColorAt(i, colour.setHex(hex));
  HELD.forEach((s, i) => {
    paint(CAP0 + i * 2, CAPSULE_HEX[s]);
    paint(CAP0 + i * 2 + 1, 0x30353d);
  });
  for (let k = 0; k < 3; k++) paint(TONG0 + k, k === 2 ? 0x1d1f23 : 0xaeb5bd);
  SHEETS.forEach((s, i) => paint(SHEET0 + i, SHEET_HEX[s]));
  paint(BAR0, 0x7a808c);
  SOURCES.forEach((_s, g) => ABSORBERS.forEach((a, j) => paint(BAR0 + 1 + g * 4 + j, BAR_HEX[a])));
  for (let k = 0; k < POINTS; k++) paint(POINT0 + k, 0x8a5fc9);
  for (let k = 0; k < SEGMENTS; k++) paint(CURVE0 + k, 0x14213a);
  paint(CURSOR, 0xd94f43);
  paint(CURSOR + 1, 0xd94f43);
  paint(CURSOR + 2, 0xd94f43);
  object.add(movers);
  const printed = plates.build();
  if (printed) object.add(printed);

  // unseen blocks the hand takes hold of
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = (w: number, h: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    object.add(m);
    return m;
  };
  const capsuleGrips: Record<Held, THREE.Mesh> = { alpha: proxy(0.17, 0.24, 0.14), beta: proxy(0.17, 0.24, 0.14), gamma: proxy(0.17, 0.24, 0.14), short: proxy(0.17, 0.24, 0.14) };
  const grip = (s: Sheet) => proxy(Math.max(0.12, THICK[s] + 0.04), SHEET.h, 0.14);
  const sheetGrips: Record<Sheet, THREE.Mesh> = { paper: grip('paper'), aluminium: grip('aluminium'), lead: grip('lead') };
  const cursorGrip = proxy(0.16, 0.16, 0.06);

  const tag = (x: number, y: number, z: number) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tags = {
    counter: tag(COUNTER.x, TOP + 0.24, LINE_Z + COUNTER.d / 2 + 0.02),
    holder: tag(HOLDER + 0.02, BEAM + 0.16, LINE_Z),
    cursor: tag(GRAPH.x0, GRAPH.y1, BOARD_Z + 0.02),
    bar: tag(BARS.x0, BARS.y0, BOARD_Z + 0.02),
  };

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const NOQ = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const SC = new THREE.Vector3();
  const E = new THREE.Euler();
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const box = (i: number, x: number, y: number, z: number, w: number, h: number, d: number) => movers.setMatrixAt(i, M.compose(P.set(x, y, z), NOQ, SC.set(w, h, d)));
  const lampOff = new THREE.Color(0x3a1a18);
  const lampOn = new THREE.Color(0xff5a3a);

  const pose = (p: RadPose) => {
    /* the capsules, each with a cap for the tongs to grip */
    HELD.forEach((s, i) => {
      const c = p.capsules[s];
      box(CAP0 + i * 2, c.x, c.y, LINE_Z, CAPSULE.w, CAPSULE.h, CAPSULE.w);
      box(CAP0 + i * 2 + 1, c.x, c.y + CAPSULE.h / 2 + 0.02, LINE_Z, 0.04, 0.04, 0.04);
      capsuleGrips[s].position.set(c.x, c.y + 0.03, LINE_Z);
    });
    /* the tongs: two arms hinged at the top, and a handle */
    const hinge = p.tongs.y + TONG_LENGTH;
    for (const side of [-1, 1]) {
      const lean = side * (0.035 + 0.1 * (1 - p.tongs.grip));
      Q.setFromEuler(E.set(0, 0, lean));
      P.set(0, -TONG_LENGTH / 2, 0).applyQuaternion(Q);
      movers.setMatrixAt(TONG0 + (side < 0 ? 0 : 1), M.compose(P.set(p.tongs.x + P.x, hinge + P.y, LINE_Z), Q, SC.set(0.016, TONG_LENGTH, 0.02)));
    }
    box(TONG0 + 2, p.tongs.x, hinge + 0.03, LINE_Z, 0.07, 0.09, 0.035);
    /* the absorbers */
    SHEETS.forEach((s, i) => {
      const a = p.sheets[s];
      box(SHEET0 + i, a.x, a.y, LINE_Z, THICK[s], SHEET.h, SHEET.d);
      sheetGrips[s].position.set(a.x, a.y, LINE_Z);
    });
    /* the tally */
    for (let i = 0; i < 13; i++) {
      const v = p.bars[i] ?? -1;
      if (v < 0) movers.setMatrixAt(BAR0 + i, HIDE);
      else {
        const top = Math.max(barY(v), BARS.y0 + 0.006);
        box(BAR0 + i, barX(i), (BARS.y0 + top) / 2, BOARD_Z + 0.008, BAR_SLOT * 0.74, top - BARS.y0, 0.012);
      }
    }
    /* the decay graph: the points counted, the smooth curve and the cursor */
    for (let k = 0; k < POINTS; k++) {
      const pt = p.points[k];
      if (!pt) movers.setMatrixAt(POINT0 + k, HIDE);
      else box(POINT0 + k, graphX(pt.t), graphY(pt.rate), BOARD_Z + 0.012, 0.034, 0.034, 0.012);
    }
    const dt = GRAPH.tMax / SEGMENTS;
    for (let k = 0; k < SEGMENTS; k++) {
      if ((k + 1) * dt > p.curveTo + 1e-6) {
        movers.setMatrixAt(CURVE0 + k, HIDE);
        continue;
      }
      const ax = graphX(k * dt);
      const ay = graphY(shortRate(k * dt));
      const bx = graphX((k + 1) * dt);
      const by = graphY(shortRate((k + 1) * dt));
      Q.setFromEuler(E.set(0, 0, Math.atan2(by - ay, bx - ax)));
      movers.setMatrixAt(CURVE0 + k, M.compose(P.set((ax + bx) / 2, (ay + by) / 2, BOARD_Z + 0.008), Q, SC.set(Math.hypot(bx - ax, by - ay) + 0.004, 0.012, 0.008)));
    }
    if (p.cursor === null) {
      movers.setMatrixAt(CURSOR, HIDE);
      movers.setMatrixAt(CURSOR + 1, HIDE);
      movers.setMatrixAt(CURSOR + 2, HIDE);
      cursorGrip.position.set(GRAPH.x0, -5, BOARD_Z);
    } else {
      const x = graphX(p.cursor);
      const y = graphY(shortRate(p.cursor));
      box(CURSOR, x, (GRAPH.y0 + GRAPH.y1) / 2 - 0.05, BOARD_Z + 0.016, 0.014, GRAPH.y1 - GRAPH.y0 + 0.1, 0.01);
      // from the curve across to the scale
      box(CURSOR + 1, (GRAPH.x0 + x) / 2, y, BOARD_Z + 0.016, Math.max(0.001, x - GRAPH.x0), 0.01, 0.01);
      // the knob it is dragged by, below the time axis
      box(CURSOR + 2, x, GRAPH.y0 - 0.1, BOARD_Z + 0.02, 0.07, 0.07, 0.02);
      cursorGrip.position.set(x, GRAPH.y0 - 0.1, BOARD_Z + 0.03);
      tags.cursor.position.set(x, GRAPH.y1 + 0.02, BOARD_Z + 0.02);
    }
    /* the counter's lamp */
    box(LAMP, COUNTER.x + COUNTER.w / 2 - 0.07, TOP + COUNTER.h + 0.02, LINE_Z + 0.06, 0.05, 0.04, 0.05);
    movers.setColorAt(LAMP, colour.copy(lampOff).lerp(lampOn, Math.max(0, Math.min(1, p.lamp))));
    movers.instanceMatrix.needsUpdate = true;
    if (movers.instanceColor) movers.instanceColor.needsUpdate = true;
  };

  const wells = Object.fromEntries(HELD.map((s) => [s, [WELLS[s], WELL_Y] as XY])) as Record<Held, XY>;
  const rack = Object.fromEntries(SHEETS.map((s) => [s, [RACK[s], SHEET_Y] as XY])) as Record<Sheet, XY>;
  const at = (xy: XY) => ({ x: xy[0], y: xy[1] });
  const REST: RadPose = {
    capsules: { alpha: at(wells.alpha), beta: at(wells.beta), gamma: at(wells.gamma), short: at(wells.short) },
    tongs: { x: TONGS[0], y: TONGS[1], grip: 0 },
    sheets: { paper: at(rack.paper), aluminium: at(rack.aluminium), lead: at(rack.lead) },
    bars: [],
    points: [],
    curveTo: 0,
    cursor: null,
    lamp: 0,
  };
  pose(REST);

  const rig: RadRig = {
    root: object,
    capsules: capsuleGrips,
    sheets: sheetGrips,
    cursor: cursorGrip,
    carryZ: LINE_Z,
    boardZ: BOARD_Z,
    spots: {
      wells,
      holder: [HOLDER, BEAM],
      rack,
      slot: [SLOT, SHEET_Y],
      tongs: TONGS,
      travel: TRAVEL,
      gripAbove: CAPSULE.h / 2 + 0.02,
      beam: {
        from: HOLDER - CAPSULE.w / 2,
        to: TUBE.x1,
        y: BEAM,
        z: LINE_Z,
        face: { paper: SLOT + THICK.paper / 2, aluminium: SLOT + THICK.aluminium / 2, lead: SLOT + THICK.lead / 2 },
      },
      graph: { x0: GRAPH.x0, x1: GRAPH.x1, tMax: GRAPH.tMax },
      bounds: { minX: -BENCH.w / 2 + 0.1, maxX: BENCH.w / 2 - 0.1, minY: TOP + 0.08, maxY: 2.3 },
    },
    pose,
    reset: () => pose(REST),
    tags,
    tagBar: (i, counts) => void tags.bar.position.set(barX(i), barY(counts), BOARD_Z + 0.02),
    setHighlight(on) {
      moverMat.emissive.setHex(on ? 0x14100a : 0x000000);
    },
  };

  return {
    object,
    rig,
    // square on to the bench; the game slides the picture up so that the target sits in the middle of the space the panel leaves free
    shot: { position: [0, 1.72, 3.6], target: [0, 1.75, BOARD_Z], fov: 47 },
    dispose() {
      movers.geometry.dispose();
      plates.dispose();
      for (const o of [...Object.values(capsuleGrips), ...Object.values(sheetGrips), cursorGrip]) o.geometry.dispose();
      moverMat.dispose();
      unseen.dispose();
    },
  };
}
