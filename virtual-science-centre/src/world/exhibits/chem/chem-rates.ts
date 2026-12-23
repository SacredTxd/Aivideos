// The rates bench, on the east wall of the teaching laboratory. A conical flask stands on a retort stand
// (room temperature, 25 °C) or in a water bath (45 °C) and is joined by a tube to a gas syringe clamped above;
// two bottles of hydrochloric acid, two jars of marble and a small dish with half a portion stand along the
// bench; three prediction cards stand behind the dish; and a chart recorder on the wall draws the volume of
// gas against time. Everything is about three times life size, so it can be handled from in front of the bench.
//
// Draw calls of its own: one for all the solid parts that move (bottles, jars, bung, tube, plunger, marble),
// one for the glass (the syringe barrel, the bath and the flask with its acid) and one for the chart. The
// bubbles and the stream are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

export type ItemId = 'acid1' | 'acid2' | 'chips' | 'powder' | 'half';

export interface ChartCurve {
  n: number;
  colour: number;
  /** rate constant, per second */
  k: number;
  /** final volume, in cm³ */
  final: number;
  /** when the run was over, in s; a run still going is drawn up to `upTo` */
  over: number;
  upTo?: number;
  /** a few words for the table: marble, acid, temperature */
  marble: string;
  acid: string;
  temp: string;
}

export interface ChartView {
  curves: ChartCurve[];
  /** stop-clock in s and syringe in cm³ */
  clock: number;
  volume: number;
  found: { size: boolean; conc: boolean; temp: boolean };
  half: boolean;
  message: string;
  /** times as fast as real time the stop-clock runs */
  speed: number;
}

export interface RatesRig {
  grips: { flask: THREE.Object3D; items: Record<ItemId, THREE.Object3D>; cards: THREE.Object3D[] };
  /** the upright plane the apparatus stands in, in world space: a point on it and its normal */
  plane(): { point: THREE.Vector3; normal: THREE.Vector3 };
  /** a point in world space, in the bench's own space (in place) */
  toLocal(p: THREE.Vector3): THREE.Vector3;
  /** where an item stands on the bench, and how tall it is */
  home(item: ItemId): { x: number; y: number; height: number };
  /** the mouth of the flask where it is now, in the bench's own space */
  mouth(): { x: number; y: number };
  /** where along the bench the flask is for a pointer at local x: 0 on the stand, 1 in the bath */
  fracAt(x: number): number;
  /** 0 on the stand, 1 in the water bath; in between it is lifted over the wall of the bath */
  setFlask(frac: number): void;
  /** stand an item at (x, y), tipped over by `tilt` radians towards the flask */
  setItem(item: ItemId, x: number, y: number, tilt: number): void;
  /** what is in the flask: acid or not, which marble and how much of it is left (0 to 1), and whether the bung is in */
  setContents(c: { acid: boolean; marble: 'none' | 'chips' | 'powder' | 'half'; left: number; bung: boolean }): void;
  /** the plunger, for a volume of gas in cm³ */
  setSyringe(volume: number): void;
  /** the marker under the chosen prediction card, or none */
  setPick(card: number | null): void;
  /** make or free the bubbles and the stream */
  effects(on: boolean): void;
  /** bubbles in the flask: how many (0 to 1) and the clock that moves them */
  setBubbles(amount: number, t: number): void;
  /** what is falling into the flask: acid, bits of marble, or nothing; `phase` runs from 0 to 1 */
  setStream(kind: 'none' | 'acid' | 'bits', phase: number): void;
  draw(view: ChartView): void;
}

const TOP = 1.05;
const DARK = 0x2b3140;
/** depth of the apparatus, of the row of bottles and jars, and of the back board */
const ZA = -0.72;
const ZI = -0.62;
const ZB = -1.18;
/** the flask on the stand and in the bath: x, and the height of its base */
const XS = -0.42;
const XB = -1.08;
const YS = TOP + 0.04;
const YB = TOP + 0.065;
const LIFT = 0.31;
const FLASK_H = 0.4;
/** the gas syringe: its axis, the face of the plunger at 0 cm³, and metres of travel for each cm³ */
const SY = 1.95;
const S0 = -0.38;
const PER_CM3 = 0.0035;
/** where the bung hangs while it is out of the flask, the bend in the tube and the nozzle of the syringe */
const PARK = { x: -0.2, y: 1.52 };
const BEND = { x: -0.2, y: 1.76 };
const NOZZLE = { x: -0.3, y: SY };
const CARD_X = [1.13, 1.27, 1.41];
const CURVES = ['#ffd166', '#4cc9f0', '#f78fb3', '#7bd389', '#c9a0ff', '#ff9f5a'];

interface Part {
  i: number;
  ox: number;
  oy: number;
  d: number;
  h: number;
}

const UP = new THREE.Quaternion();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _d = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, max: number): void {
  let row = '';
  let n = 0;
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word;
    if (row && c.measureText(next).width > width) {
      c.fillText(row, x, y + n * line);
      n++;
      row = word;
      if (n >= max) return;
    } else row = next;
  }
  if (row) c.fillText(row, x, y + n * line);
}

export function build(kit: ExhibitKit): Exhibit<RatesRig> {
  const object = new THREE.Group();
  const purple = HALL_COLOURS.chem.main;

  // ---- the bench, the back board and the things that never move ----
  kit.paint.box(3, 1, 0.78, 0, 0.5, -0.8, 0xe6e9ec);
  kit.stone.box(3.08, 0.05, 0.86, 0, TOP - 0.025, -0.8, DARK);
  kit.paint.box(3, 1.25, 0.05, 0, TOP + 0.625, -1.21, 0xdedbee);
  kit.colliders.push(boxCollider(0, 1.15, -0.8, 3.1, 2.3, 0.9));

  // retort stand: a base plate for the flask, a rod, and a clamp round the syringe
  kit.steel.box(0.44, 0.04, 0.3, XS, TOP + 0.02, ZA - 0.02, 0x59616d);
  kit.steel.cyl(0.016, 0.016, 1.02, -0.6, TOP, -0.98, 0xaab2bd, 8);
  kit.steel.beam([-0.6, SY, -0.98], [-0.6, SY, ZA], 0.03, 0x59616d);
  kit.steel.box(0.06, 0.022, 0.13, -0.6, SY + 0.068, ZA, 0x59616d);
  kit.steel.box(0.06, 0.022, 0.13, -0.6, SY - 0.068, ZA, 0x59616d);
  // the nozzle of the syringe and the end cap of its barrel
  kit.steel.beam([-0.365, SY, ZA], [NOZZLE.x, SY, ZA], 0.026, 0xc8ced6);
  // the heater under the water bath, a thermometer in it
  kit.paint.box(0.62, 0.05, 0.5, XB, TOP + 0.025, ZA, 0x39424e);
  kit.paint.cyl(0.011, 0.011, 0.44, XB - 0.2, TOP + 0.07, ZA - 0.12, 0xf4f4f0, 6);
  kit.paint.cyl(0.014, 0.014, 0.2, XB - 0.2, TOP + 0.07, ZA - 0.12, 0xd0342c, 6);
  // the chart recorder's case
  kit.paint.box(1.63, 0.77, 0.05, 0.675, 1.87, -1.185, 0x1b2030);
  // easels for the prediction cards
  for (const x of CARD_X) kit.paint.box(0.12, 0.345, 0.025, x, TOP + 0.1725, -1.02, 0xf2ead6);

  const text = (c: CanvasRenderingContext2D, w: number, h: number, lines: string[], o: { bg?: string; fg?: string; bold?: number } = {}): void => {
    c.fillStyle = o.bg ?? '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = o.fg ?? '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((t, i) => {
      const big = o.bold === -1 || i === (o.bold ?? lines.length - 1);
      let size = Math.floor((h / lines.length) * (big ? 0.74 : 0.62));
      c.font = `${big ? 700 : 600} ${size}px ${big ? FONT : BODY}`;
      while (size > 8 && c.measureText(t).width > w * 0.94) {
        size--;
        c.font = `${big ? 700 : 600} ${size}px ${big ? FONT : BODY}`;
      }
      c.fillText(t, w / 2, (h * (i + 0.5)) / lines.length + 1);
    });
  };
  const plate = (w: number, h: number, x: number, y: number, z: number, lines: string[], o: { bg?: string; fg?: string; bold?: number } = {}): void =>
    kit.plates.add(w, h, [x, y, z], (c, cw, ch) => text(c, cw, ch, lines, o), { px: 520 });

  // the equation stands clear of the station's title, which the screen shows over the middle of the top
  plate(0.84, 0.17, -1.05, 2.16, ZB, ['CaCO₃(s) + 2HCl(aq)', '→ CaCl₂(aq) + H₂O(l) + CO₂(g)'], { bg: purple, fg: '#ffffff', bold: -1 });
  plate(0.36, 0.12, XB, 1.66, ZB, ['water bath', '45 °C']);
  plate(0.24, 0.12, -0.11, 1.32, ZB, ['stand', '25 °C']);
  plate(0.25, 0.14, 0.14, 1.415, ZB, ['acid', '1.0 mol/dm³']);
  plate(0.25, 0.14, 0.4, 1.415, ZB, ['acid', '2.0 mol/dm³']);
  plate(0.25, 0.14, 0.7, 1.415, ZB, ['marble 0.50 g', 'large chips']);
  plate(0.25, 0.14, 0.96, 1.415, ZB, ['marble 0.50 g', 'powder']);
  plate(0.4, 0.085, 1.27, 1.45, ZB, ['predict for 0.25 g'], { bg: '#fff3c4' });
  [30, 60, 120].forEach((v, i) => plate(0.12, 0.12, CARD_X[i], TOP + 0.285, -1.005, [String(v), 'cm³'], { bg: '#fffaf0', bold: 0 }));
  // the scale beside the barrel: 0 at the nozzle end, read at the face of the plunger
  kit.plates.add(
    0.58,
    0.075,
    [-0.65, SY - 0.1, ZA + 0.01],
    (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.font = `700 ${Math.floor(h * 0.5)}px ${BODY}`;
      for (let v = 0; v <= 140; v += 10) {
        const x = ((S0 - v * PER_CM3 + 0.94) / 0.58) * w;
        c.fillRect(x - 1, 0, 2, v % 20 === 0 ? h * 0.36 : h * 0.22);
        if (v % 20 === 0) c.fillText(String(v), x, h * 0.92);
      }
    },
    { px: 620 },
  );

  // ---- the glass: the barrel of the syringe, the bath and its water, then the flask and its acid ----
  const tint = (g: THREE.BufferGeometry, r: number, gr: number, b: number, a: number): THREE.BufferGeometry => {
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) col.set([r, gr, b, a], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    return g;
  };
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => tint(place(new THREE.BoxGeometry(w, h, d), x, y, z), 0.9, 0.96, 1, 0.2);
  const B0 = TOP + 0.05;
  const still = [
    tint(place(new THREE.CylinderGeometry(0.056, 0.056, 0.54, 14, 1, true), -0.63, SY, ZA, 0, 0, Math.PI / 2), 0.92, 0.97, 1, 0.26),
    wall(0.56, 0.27, 0.012, XB, B0 + 0.135, ZA + 0.21),
    wall(0.56, 0.27, 0.012, XB, B0 + 0.135, ZA - 0.21),
    wall(0.012, 0.27, 0.42, XB - 0.28, B0 + 0.135, ZA),
    wall(0.012, 0.27, 0.42, XB + 0.28, B0 + 0.135, ZA),
    tint(place(new THREE.BoxGeometry(0.54, 0.21, 0.4), XB, B0 + 0.105, ZA), 0.45, 0.72, 0.95, 0.3),
  ];
  const profile = [new THREE.Vector2(0.002, 0.004), new THREE.Vector2(0.15, 0.004), new THREE.Vector2(0.15, 0.02), new THREE.Vector2(0.048, 0.3), new THREE.Vector2(0.048, FLASK_H), new THREE.Vector2(0.058, FLASK_H + 0.005)];
  const flaskGeo = tint(new THREE.LatheGeometry(profile, 16), 0.95, 0.98, 1, 0.3);
  const acidGeo = tint(place(new THREE.CylinderGeometry(0.116, 0.143, 0.095, 16), 0, 0.0575, 0), 0.6, 0.82, 0.95, 0.55);
  const stillVerts = still.reduce((n, g) => n + g.attributes.position.count, 0);
  const emptyCount = [...still, flaskGeo].reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count), 0);
  const glassGeo = merge([...still, flaskGeo, acidGeo]);
  for (const g of [...still, flaskGeo, acidGeo]) g.dispose();
  const fullCount = glassGeo.index ? glassGeo.index.count : glassGeo.attributes.position.count;
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.15, metalness: 0, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.frustumCulled = false;
  glass.renderOrder = 3;
  object.add(glass);
  const glassPos = glassGeo.attributes.position as THREE.BufferAttribute;
  const glassBase = Float32Array.from(glassPos.array as Float32Array);

  // ---- the solid parts that move: one instanced cylinder ----
  const COUNT = 34;
  const solidGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const solidMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
  const solids = new THREE.InstancedMesh(solidGeo, solidMat, COUNT);
  solids.frustumCulled = false;
  object.add(solids);
  let next = 0;
  const part = (colour: number, ox: number, oy: number, d: number, h: number): Part => {
    const i = next++;
    solids.setColorAt(i, _c.set(colour));
    return { i, ox, oy, d, h };
  };
  const put = (i: number, x: number, y: number, z: number, dx: number, h: number, dz: number, q: THREE.Quaternion = UP): void => {
    _m.compose(_p.set(x, y, z), q, _s.set(dx, h, dz));
    solids.setMatrixAt(i, _m);
    solids.instanceMatrix.needsUpdate = true;
  };
  /** a rod of diameter d from one point to another, at depth z */
  const rod = (i: number, ax: number, ay: number, bx: number, by: number, z: number, d: number): void => {
    _d.set(bx - ax, by - ay, 0);
    const len = _d.length();
    _q.setFromUnitVectors(Y, _d.normalize());
    put(i, (ax + bx) / 2, (ay + by) / 2, z, d, len, d, _q);
  };

  const BROWN = 0x7b4a2b;
  const POT = 0xdfe7ee;
  const MARBLE = 0xf6f4ee;
  const items: Record<ItemId, { x: number; height: number; parts: Part[] }> = {
    acid1: { x: 0.14, height: 0.28, parts: [part(BROWN, 0, 0.095, 0.17, 0.19), part(BROWN, 0, 0.215, 0.075, 0.05), part(0xf2efe6, 0, 0.26, 0.09, 0.04)] },
    acid2: { x: 0.4, height: 0.28, parts: [part(BROWN, 0, 0.095, 0.17, 0.19), part(BROWN, 0, 0.215, 0.075, 0.05), part(0xd9534f, 0, 0.26, 0.09, 0.04)] },
    chips: { x: 0.7, height: 0.2, parts: [part(POT, 0, 0.085, 0.18, 0.17), part(MARBLE, -0.045, 0.185, 0.07, 0.05), part(MARBLE, 0.005, 0.19, 0.075, 0.06), part(MARBLE, 0.05, 0.183, 0.065, 0.045)] },
    powder: { x: 0.96, height: 0.2, parts: [part(POT, 0, 0.085, 0.18, 0.17), part(MARBLE, 0, 0.18, 0.15, 0.03)] },
    half: { x: 1.27, height: 0.08, parts: [part(POT, 0, 0.0175, 0.16, 0.035), part(MARBLE, -0.03, 0.055, 0.06, 0.045), part(MARBLE, 0.035, 0.052, 0.055, 0.04)] },
  };
  const bung = part(0xb5651d, 0, 0, 0.1, 0.07);
  const tubeA = part(0xd9c9a3, 0, 0, 0.024, 1);
  const tubeB = part(0xd9c9a3, 0, 0, 0.024, 1);
  const piston = part(0x39424e, 0, 0, 0.1, 0.03);
  const shaft = part(0xcfd6dc, 0, 0, 0.03, 0.5);
  const handle = part(0x39424e, 0, 0, 0.12, 0.02);
  const bits = [0, 1, 2, 3, 4, 5].map(() => part(MARBLE, 0, 0, 0.05, 0.04));
  const pick = part(0xff7a1a, 0, 0, 0.026, 0.12);
  solids.count = next;
  solids.instanceColor!.needsUpdate = true;
  const SIDE = new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2);

  const setItem = (item: ItemId, x: number, y: number, tilt: number): void => {
    _q.setFromAxisAngle(Z, tilt);
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    for (const p of items[item].parts) put(p.i, x + p.ox * cos - p.oy * sin, y + p.ox * sin + p.oy * cos, ZI, p.d, p.h, p.d, _q);
  };

  // ---- the flask ----
  let frac = 0;
  let fx = XS;
  let fy = YS;
  let contents: { acid: boolean; marble: 'none' | 'chips' | 'powder' | 'half'; left: number; bung: boolean } = { acid: false, marble: 'none', left: 0, bung: false };
  const flaskGrip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.3), new THREE.MeshBasicMaterial({ visible: false }));
  object.add(flaskGrip);
  const SPOTS = [[-0.07, 0.03], [0.02, -0.05], [0.08, 0.04], [-0.01, 0.06], [-0.09, -0.04], [0.06, -0.06]];
  const layFlask = (): void => {
    for (let i = stillVerts * 3; i < glassBase.length; i += 3) {
      (glassPos.array as Float32Array)[i] = glassBase[i] + fx;
      (glassPos.array as Float32Array)[i + 1] = glassBase[i + 1] + fy;
      (glassPos.array as Float32Array)[i + 2] = glassBase[i + 2] + ZA;
    }
    glassPos.needsUpdate = true;
    glassGeo.setDrawRange(0, contents.acid ? fullCount : emptyCount);
    flaskGrip.position.set(fx, fy + 0.22, ZA);
    // the marble on the floor of the flask, shrinking as it reacts
    const left = Math.max(0, Math.min(1, contents.left));
    const size = Math.cbrt(left);
    bits.forEach((b, i) => {
      const [dx, dz] = SPOTS[i];
      if (contents.marble === 'chips' || (contents.marble === 'half' && i < 3)) put(b.i, fx + dx, fy + 0.016 + 0.02 * size, ZA + dz, 0.06 * size, 0.04 * size, 0.06 * size);
      else if (contents.marble === 'powder' && i === 0) put(b.i, fx, fy + 0.016 + 0.008 * left, ZA, 0.24, 0.016 * left, 0.24);
      else put(b.i, fx, fy, ZA, 0, 0, 0);
    });
    // the bung and its tube to the syringe
    const bx = contents.bung ? fx : PARK.x;
    const by = contents.bung ? fy + FLASK_H + 0.01 : PARK.y;
    put(bung.i, bx, by, ZA, bung.d, bung.h, bung.d);
    rod(tubeA.i, bx, by + 0.03, BEND.x, BEND.y, ZA + 0.04, tubeA.d);
    rod(tubeB.i, BEND.x, BEND.y, NOZZLE.x, NOZZLE.y, ZA + 0.04, tubeB.d);
  };
  const setFlask = (f: number): void => {
    frac = Math.max(0, Math.min(1, f));
    fx = XS + (XB - XS) * frac;
    fy = YS + (YB - YS) * frac + LIFT * Math.min(1, Math.sin(Math.PI * frac) * 2.2);
    layFlask();
  };

  const setSyringe = (volume: number): void => {
    const face = S0 - Math.max(0, Math.min(140, volume)) * PER_CM3;
    put(piston.i, face - 0.015, SY, ZA, piston.d, piston.h, piston.d, SIDE);
    put(shaft.i, face - 0.03 - 0.25, SY, ZA, shaft.d, 0.5, shaft.d, SIDE);
    put(handle.i, face - 0.03 - 0.5, SY, ZA, handle.d, handle.h, handle.d, SIDE);
  };
  const setPick = (card: number | null): void => {
    if (card === null) put(pick.i, 0, 0, 0, 0, 0, 0);
    else put(pick.i, CARD_X[card], TOP + 0.205, -0.99, pick.d, pick.h, pick.d, SIDE);
  };

  // ---- grips: unseen boxes over the things to take hold of ----
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flaskGrip.material);
    g.position.set(x, y, z);
    object.add(g);
    return g;
  };
  const itemGrips = {} as Record<ItemId, THREE.Object3D>;
  for (const id of Object.keys(items) as ItemId[]) itemGrips[id] = grip(0.21, items[id].height + 0.04, 0.2, items[id].x, TOP + items[id].height / 2, ZI);
  const cardGrips = CARD_X.map((x) => grip(0.125, 0.15, 0.05, x, TOP + 0.28, -1));

  // ---- the chart recorder ----
  const canvas = document.createElement('canvas');
  canvas.width = 1120;
  canvas.height = 521;
  const c = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.59, 0.74), screenMat);
  screen.position.set(0.675, 1.87, -1.155);
  object.add(screen);

  // The station's title lies over the top left of the screen while the experiment runs, so that corner is
  // left dark: the plot is on the right, the clock, the syringe and the table of runs are at the bottom left.
  const draw = (view: ChartView): void => {
    const W = canvas.width;
    const H = canvas.height;
    c.fillStyle = '#0b1020';
    c.fillRect(0, 0, W, H);
    // the plot: time 0 to 140 s across, volume 0 to 140 cm³ up
    const L = 652;
    const R = 1096;
    const T = 26;
    const B = 388;
    const X = (t: number): number => L + (t / 140) * (R - L);
    const Yv = (v: number): number => B - (v / 140) * (B - T);
    c.textBaseline = 'middle';
    c.lineWidth = 1.5;
    c.font = `600 21px ${BODY}`;
    for (let g = 0; g <= 140; g += 20) {
      c.strokeStyle = g === 0 ? '#cfd6e6' : '#27304a';
      c.beginPath();
      c.moveTo(L, Yv(g));
      c.lineTo(R, Yv(g));
      c.moveTo(X(g), T);
      c.lineTo(X(g), B);
      c.stroke();
      c.fillStyle = '#cfd6e6';
      c.textAlign = 'right';
      c.fillText(String(g), L - 9, Yv(g));
      c.textAlign = 'center';
      c.fillText(String(g), X(g), B + 19);
    }
    c.fillStyle = '#9fb0d0';
    c.textAlign = 'right';
    c.fillText('time / s', R, B + 44);
    c.fillText('a model curve', R - 8, B - 16);
    c.textAlign = 'left';
    c.fillText('volume of CO₂ / cm³', L + 10, T + 14);
    // the curves: earlier runs stay, each in its own colour
    c.lineJoin = 'round';
    for (const run of view.curves) {
      const end = run.upTo ?? 140;
      c.strokeStyle = CURVES[run.colour % CURVES.length];
      c.lineWidth = run.upTo === undefined ? 4 : 5.5;
      c.beginPath();
      c.moveTo(X(0), Yv(0));
      const stop = Math.min(end, run.over);
      for (let t = 2; t < stop; t += 2) c.lineTo(X(t), Yv(run.final * (1 - Math.exp(-run.k * t))));
      if (end >= run.over) {
        c.lineTo(X(run.over), Yv(run.final));
        c.lineTo(X(end), Yv(run.final));
      } else c.lineTo(X(stop), Yv(run.final * (1 - Math.exp(-run.k * stop))));
      c.stroke();
    }
    // the runs' numbers beside the steep part of their curves; runs that lie on top of each other share a tag
    const tags = new Map<string, { runs: ChartCurve[]; text: string }>();
    for (const run of view.curves) {
      const key = `${run.k.toFixed(6)}|${run.final}`;
      const tag = tags.get(key) ?? { runs: [], text: '' };
      tag.runs.push(run);
      tag.text = tag.runs.map((r) => r.n).join(' ');
      tags.set(key, tag);
    }
    for (const tag of tags.values()) {
      const run = tag.runs[tag.runs.length - 1];
      const stop = Math.min(run.upTo ?? 140, run.over);
      const at = Math.min(stop, -Math.log(0.45) / run.k);
      c.font = `700 23px ${FONT}`;
      const half = c.measureText(tag.text).width / 2 + 8;
      const lx = X(at) + 12 + half;
      const ly = Yv(run.final * (1 - Math.exp(-run.k * at))) + 15;
      c.fillStyle = '#0b1020';
      c.beginPath();
      c.roundRect(lx - half, ly - 14, half * 2, 28, 12);
      c.fill();
      c.fillStyle = CURVES[run.colour % CURVES.length];
      c.textAlign = 'center';
      c.fillText(tag.text, lx, ly + 1);
    }
    // the stop-clock and the syringe
    c.textAlign = 'left';
    c.fillStyle = '#9fb0d0';
    c.font = `600 19px ${BODY}`;
    c.fillText('STOP-CLOCK', 20, 158);
    c.fillText('GAS SYRINGE', 180, 158);
    c.fillStyle = '#b9c6e2';
    c.font = `600 21px ${BODY}`;
    c.fillText(`The clock runs ${view.speed} times`, 372, 176);
    c.fillText('as fast as real time.', 372, 201);
    c.fillStyle = '#ffffff';
    c.font = `700 42px ${FONT}`;
    c.fillText(`${Math.round(view.clock)} s`, 20, 194);
    c.fillText(`${Math.round(view.volume)} cm³`, 180, 194);
    // the table of runs
    const cols = [20, 62, 232, 300, 364, 452];
    c.fillStyle = purple;
    c.fillRect(12, 224, 572, 28);
    c.fillStyle = '#ffffff';
    c.font = `700 20px ${BODY}`;
    ['run', 'marble', 'acid', '°C', 'over in', 'final'].forEach((t, i) => c.fillText(t, cols[i], 239));
    c.font = `600 22px ${BODY}`;
    view.curves.forEach((run, i) => {
      const y = 270 + i * 29;
      c.fillStyle = CURVES[run.colour % CURVES.length];
      c.fillRect(cols[0], y - 11, 9, 22);
      c.fillText(String(run.n), cols[0] + 15, y);
      c.fillStyle = '#ffffff';
      c.fillText(run.marble, cols[1], y);
      c.fillText(run.acid, cols[2], y);
      c.fillText(run.temp, cols[3], y);
      c.fillText(run.upTo === undefined ? `${Math.round(run.over)} s` : '…', cols[4], y);
      c.fillText(run.upTo === undefined ? `${Math.round(run.final)} cm³` : '…', cols[5], y);
    });
    // what the recorder says
    c.fillStyle = '#141b33';
    c.fillRect(0, 438, W, H - 438);
    c.fillStyle = '#ffe9a8';
    c.font = `600 23px ${BODY}`;
    wrap(c, view.message, 18, 455, W - 36, 26, 3);
    screenMap.needsUpdate = true;
  };

  // ---- bubbles and the stream: made for the experiment, freed after it ----
  let fx3: THREE.InstancedMesh | null = null;
  const BUBBLES = 12;
  const effects = (on: boolean): void => {
    if (on && !fx3) {
      fx3 = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), BUBBLES + 4);
      fx3.frustumCulled = false;
      fx3.renderOrder = 4;
      _m.makeScale(0, 0, 0);
      for (let i = 0; i < BUBBLES + 4; i++) fx3.setMatrixAt(i, _m);
      object.add(fx3);
    } else if (!on && fx3) {
      fx3.removeFromParent();
      fx3.geometry.dispose();
      (fx3.material as THREE.Material).dispose();
      fx3.dispose();
      fx3 = null;
    }
  };
  const fxPut = (i: number, x: number, y: number, z: number, d: number, h: number): void => {
    if (!fx3) return;
    _m.compose(_p.set(x, y, z), UP, _s.set(d, h, d));
    fx3.setMatrixAt(i, _m);
    fx3.instanceMatrix.needsUpdate = true;
  };
  const setBubbles = (amount: number, t: number): void => {
    const n = Math.round(Math.max(0, Math.min(1, amount)) * BUBBLES);
    for (let i = 0; i < BUBBLES; i++) {
      if (i >= n) {
        fxPut(i, 0, 0, 0, 0, 0);
        continue;
      }
      // each bubble rises from the marble to the surface of the acid, then starts again
      const rise = (t * (0.9 + (i % 5) * 0.17) + i * 0.37) % 1;
      const [dx, dz] = SPOTS[i % SPOTS.length];
      const size = 0.012 + 0.012 * rise;
      fxPut(i, fx + dx * (1 - rise * 0.3), fy + 0.03 + rise * 0.085, ZA + dz * 0.8 + 0.02, size, size);
    }
  };
  const setStream = (kind: 'none' | 'acid' | 'bits', phase: number): void => {
    const top = fy + FLASK_H + 0.07;
    const floor = fy + 0.03;
    if (kind === 'acid') fxPut(BUBBLES, fx, (top + floor) / 2, ZA, 0.02, top - floor);
    else fxPut(BUBBLES, 0, 0, 0, 0, 0);
    for (let i = 0; i < 3; i++) {
      const fall = Math.max(0, Math.min(1, phase * 1.6 - i * 0.2));
      if (kind === 'bits' && fall < 1) fxPut(BUBBLES + 1 + i, fx + (i - 1) * 0.012, top - (top - floor) * fall * fall, ZA, 0.035, 0.03);
      else fxPut(BUBBLES + 1 + i, 0, 0, 0, 0, 0);
    }
  };

  // ---- as the visitor finds it ----
  for (const id of Object.keys(items) as ItemId[]) setItem(id, items[id].x, TOP, 0);
  setFlask(0);
  setSyringe(0);
  setPick(null);
  draw({ curves: [], clock: 0, volume: 0, found: { size: false, conc: false, temp: false }, half: false, message: 'Chart recorder: it draws the volume of gas in the syringe against time, and keeps the curves of earlier runs.', speed: 10 });

  const rig: RatesRig = {
    grips: { flask: flaskGrip, items: itemGrips, cards: cardGrips },
    plane: () => {
      object.updateWorldMatrix(true, false);
      return { point: new THREE.Vector3(0, TOP, ZA).applyMatrix4(object.matrixWorld), normal: new THREE.Vector3(0, 0, 1).transformDirection(object.matrixWorld) };
    },
    toLocal: (p) => object.worldToLocal(p),
    home: (item) => ({ x: items[item].x, y: TOP, height: items[item].height }),
    mouth: () => ({ x: fx, y: fy + FLASK_H }),
    fracAt: (x) => Math.max(0, Math.min(1, (XS - x) / (XS - XB))),
    setFlask,
    setItem,
    setContents: (next) => {
      contents = next;
      layFlask();
    },
    setSyringe,
    setPick,
    effects,
    setBubbles,
    setStream,
    draw,
  };

  return {
    object,
    rig,
    shot: { position: [0, 1.86, 3.1], target: [0, 1.62, -0.8], fov: 30.5 },
    dispose() {
      effects(false);
      glassGeo.dispose();
      glassMat.dispose();
      solidGeo.dispose();
      solidMat.dispose();
      solids.dispose();
      flaskGrip.geometry.dispose();
      (flaskGrip.material as THREE.Material).dispose();
      for (const g of [...Object.values(itemGrips), ...cardGrips]) (g as THREE.Mesh).geometry.dispose();
      screen.geometry.dispose();
      screenMat.dispose();
      screenMap.dispose();
    },
  };
}
