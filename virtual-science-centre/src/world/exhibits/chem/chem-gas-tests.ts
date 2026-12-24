// Tests for gases bench: four boiling tubes that each make a gas (ammonia at the west end, nearest the fume
// cupboard, then hydrogen, carbon dioxide and oxygen), each with what is added to it standing beside it; two
// stoppered jars of mystery gas, P and Q; the four tests in a block (a lighted splint, a glowing splint, a tube
// of limewater and damp red litmus paper); a board of name cards; and on the wall a results chart that fills
// in as the tests are done, beside a sealed display of the two toxic gases that are never handled here,
// chlorine and sulfur dioxide. Everything is about two and a half times life size. Built around its own
// origin: the visitor stands on the +z side and the laboratory's wall is behind, at z = -1.25.
//
// Moving parts, three draw calls: the glass of the tubes and jars (one mesh), everything else that moves (one
// instanced cylinder, coloured by instance) and the chart. The flames, the bubbles and the name card in the
// hand are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { boxCollider, merge, place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { DEMONSTRATION, GAS_ORDER, GASES, JARS, RESULTS, SOURCES, TOOL_ORDER, TUBES, gasIn } from '../../../stations/sims/chem/chem-gas-tests.model';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText, paintStack } from '../../../core/lettering';

/** What the chart shows. */
export interface GasChartView {
  /** the tube or jar picked, or -1 */
  picked: number;
  /** which tubes are giving off gas */
  made: boolean[];
  /** by source, which tests have been done */
  tests: boolean[][];
  /** the name each jar has been given, or null */
  named: (string | null)[];
}

export interface GasRig {
  /** things to take hold of: the six sources of gas, what is added to each tube, the four tests, the jars' stoppers and the name cards */
  sources: THREE.Object3D[];
  starters: THREE.Object3D[];
  tools: THREE.Object3D[];
  stoppers: THREE.Object3D[];
  cards: THREE.Object3D[];
  /** the upright plane through the mouths of the tubes, in world space */
  plane(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** a point of the world in the bench's own space (x along the bench, y up) */
  toBench(world: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  /** places in the bench's own space: where a starter and a test rest, and where each is held at a source's mouth */
  starterHome(tube: number, out: THREE.Vector3): THREE.Vector3;
  starterAt(tube: number, out: THREE.Vector3): THREE.Vector3;
  toolHome(tool: number, out: THREE.Vector3): THREE.Vector3;
  mouth(source: number, out: THREE.Vector3): THREE.Vector3;
  /** the source a point is over, or -1 */
  sourceUnder(at: THREE.Vector3): number;
  /** a ring on the plinth under the picked source (-1 for none) */
  setPicked(source: number): void;
  /** a tube: is its solid in it? */
  setTube(tube: number, made: boolean): void;
  /** what is added to a tube: where its dish (or beaker) is, and how far its contents have fallen (0 in the dish, 1 gone) */
  setStarter(tube: number, at: THREE.Vector3, fall: number): void;
  /** a jar's stopper: 0 on, 1 lifted */
  setStopper(jar: number, lift: number): void;
  /**
   * A test: where its working end is, whether it is in the hand, and its state. Lighted splint: `a` is the size
   * of its flame. Glowing splint: `a` is how brightly it glows and `b` the size of its flame once relit.
   * Limewater: `a` is how milky it is. Litmus paper: `a` is how blue it is.
   */
  setTool(tool: number, at: THREE.Vector3, inHand: boolean, a: number, b: number): void;
  /** make the flames, the bubbles and the name card for the hand, or free them */
  effects(on: boolean): void;
  /** bubbles in the tubes that are fizzing and, during a limewater test, in the limewater */
  setBubbles(time: number, made: boolean[], limewater: THREE.Vector3 | null): void;
  setCard(card: number, at: THREE.Vector3 | null): void;
  /** the front of a jar, in world space, for the tag with its name */
  jarFront(jar: number, out: THREE.Vector3): THREE.Vector3;
  draw(view: GasChartView): void;
}

const TOP = 1.05;
/** the top of the plinth everything stands on */
const PT = TOP + 0.085;
const Z = -0.74;
const TUBE = { h: 0.3, r: 0.055, base: PT + 0.005, level: 0.4 };
const JAR = { h: 0.24, r: 0.08, base: PT + 0.005 };
/** the ammonia tube stands at the west end, nearest the fume cupboard; then hydrogen, carbon dioxide, oxygen */
const tubeX = (tube: number): number => -1.38 + 0.32 * ((tube + 1) % TUBES);
const jarX = (jar: number): number => -0.06 + 0.23 * jar;
const sourceX = (source: number): number => (source < TUBES ? tubeX(source) : jarX(source - TUBES));
const mouthY = (source: number): number => (source < TUBES ? TUBE.base + TUBE.h : JAR.base + JAR.h);
const toolX = (tool: number): number => 0.4 + 0.2 * tool;
const BLOCK_TOP = PT + 0.05;
const SPLINT = 0.3;
/** how far a splint in the hand leans from upright, in radians */
const LEAN = 0.9;
const CARDS = { x: 1.31, z: -0.9, w: 0.34, h: 0.064, top: TOP + 0.33, pitch: 0.072 };
const CHART = { x: -0.46, y: 1.8, z: -1.15, w: 2, h: 0.62 };
/** the sealed display beside the chart: its jars stand in a column on the left, with a card beside each */
const CASE = { x: 1.04, w: 0.88, jars: 0.685, cards: 1.12 };
const DARK = 0x2b3037;
const WOOD = 0xb98a54;
const CLEAR = 0xa9bcc6;
/** what is added to each tube: the colour of the solid, and of the solid lying in the tube afterwards */
const SOLID: Record<string, number> = { hydrogen: 0x8d949b, carbonDioxide: 0xf2efe6, oxygen: 0x1d1d20, ammonia: 0xf6f6f6 };
const TOOL_WORDS = [
  ['lighted', 'splint'],
  ['glowing', 'splint'],
  ['lime-', 'water'],
  ['damp red', 'litmus'],
];
const cap = (text: string): string => text[0].toUpperCase() + text.slice(1);

export function build(kit: ExhibitKit): Exhibit<GasRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(2.96, 1, 0.78, 0, 0.5, -0.8, 0xe6e9ec);
  kit.stone.box(3, 0.05, 0.86, 0, TOP - 0.025, -0.8, DARK);
  kit.paint.box(2.96, 1.5, 0.05, 0, TOP + 0.75, -1.21, 0xdedbee);
  kit.colliders.push(boxCollider(0, 1.1, -0.8, 3, 2.2, 0.9));
  kit.timber.box(2.9, 0.085, 0.3, 0, TOP + 0.0425, -0.72, WOOD);
  // two rails hold the four boiling tubes upright
  const railX = (tubeX(3) + tubeX(2)) / 2 + 0.01;
  const railW = tubeX(2) - tubeX(3) + 0.34;
  for (const dz of [0.07, -0.07]) kit.timber.box(railW, 0.022, 0.02, railX, PT + 0.2, Z + dz, 0xa87a48);
  // the rails rest on posts that stand behind and between the tubes, clear of the dishes and the beaker
  for (let i = 0; i < TUBES; i++) {
    const x = tubeX(i) + 0.16;
    kit.timber.box(0.025, 0.2, 0.025, x, PT + 0.1, Z - 0.085, 0xa87a48);
    kit.timber.box(0.02, 0.022, 0.16, x, PT + 0.2, Z, 0xa87a48);
  }
  // the block the tests stand in, and the board the name cards hang on
  kit.timber.box(0.8, 0.05, 0.14, (toolX(0) + toolX(3)) / 2, PT + 0.025, Z, 0x8a6a45);
  kit.timber.box(0.37, 0.34, 0.03, CARDS.x, TOP + 0.19, CARDS.z - 0.02, 0x8a6a45);
  kit.paint.box(CHART.w + 0.04, CHART.h + 0.04, 0.03, CHART.x, CHART.y, CHART.z - 0.018, DARK);
  // the sealed display on the wall: a jar of each toxic gas on its own small shelf, with a red seal
  kit.paint.box(CASE.w + 0.02, CHART.h + 0.04, 0.03, CASE.x, CHART.y, CHART.z - 0.018, 0xf3f0e6);
  const shelfY = [1.8, 1.52];
  [0xd3dc74, 0xdde6ea].forEach((colour, i) => {
    const x = CASE.jars;
    kit.timber.box(0.15, 0.015, 0.1, x, shelfY[i], CHART.z + 0.04, 0x8a6a45);
    kit.paint.cyl(0.05, 0.05, 0.15, x, shelfY[i] + 0.0075, CHART.z + 0.045, colour, 12);
    kit.paint.cyl(0.052, 0.052, 0.018, x, shelfY[i] + 0.1575, CHART.z + 0.045, 0xc8372d, 12);
    kit.paint.cyl(0.04, 0.04, 0.02, x, shelfY[i] + 0.1755, CHART.z + 0.045, 0x1e2126, 10);
  });

  const words = (lines: string[], colour = '#1c2233', back: string | null = '#ffffff', bar: string | null = null) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    if (back) {
      c.fillStyle = back;
      c.fillRect(0, 0, w, h);
    }
    if (bar) {
      c.fillStyle = bar;
      c.fillRect(0, 0, Math.max(3, w * 0.035), h);
    }
    c.fillStyle = colour;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    paintStack(c, lines, { w, h, max: 0.92, size: 0.68, at: 0.55, font: (i, size) => `${i === 0 ? 800 : 700} ${size}px ${i === 0 ? FONT : BODY}` });
  };
  /** lines of text that fit a width, for a card */
  const wrapped = (c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number): number => {
    let row = '';
    for (const word of text.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && c.measureText(next).width > width) {
        c.fillText(row, x, y);
        y += line;
        row = word;
      } else row = next;
    }
    if (row) c.fillText(row, x, y);
    return y + line;
  };
  // on the front of the plinth: the gas each tube makes, the jars' letters and the names of the tests
  for (let s = 0; s < SOURCES; s++) kit.plates.add(s < TUBES ? 0.3 : 0.2, 0.075, [sourceX(s), TOP + 0.0425, -0.569], words([s < TUBES ? cap(GASES[GAS_ORDER[s]].name) : `Jar ${JARS[s - TUBES]}`]), { px: 520 });
  TOOL_WORDS.forEach((lines, t) =>
    kit.plates.add(
      0.195,
      0.083,
      [toolX(t), TOP + 0.0425, -0.569],
      (c, w, h) => {
        c.fillStyle = '#fff6da';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1c2233';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${h * 0.43}px ${BODY}`;
        lines.forEach((line, i) => fitText(c, line, w / 2, h * (0.28 + 0.46 * i), w * 0.94));
      },
      { px: 700 },
    ),
  );
  const cardY = (k: number): number => CARDS.top - k * CARDS.pitch;
  GAS_ORDER.forEach((gas, k) => kit.plates.add(CARDS.w, CARDS.h, [CARDS.x, cardY(k), CARDS.z], words([GASES[gas].name], '#1c2233', '#fffdf2', HALL_COLOURS.chem.main), { px: 560 }));
  // the sealed display: its heading and a card for each gas
  kit.plates.add(CASE.w, 0.075, [CASE.x, CHART.y + CHART.h / 2 - 0.0375, CHART.z], words(['Toxic gases: sealed, never handled'], '#ffffff', '#c8372d'), { px: 520 });
  DEMONSTRATION.forEach((d, i) =>
    kit.plates.add(
      0.68,
      0.25,
      [CASE.cards, shelfY[i] + 0.1, CHART.z],
      (c, w, h) => {
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#1c2233';
        c.textAlign = 'left';
        c.textBaseline = 'top';
        c.font = `800 ${h * 0.2}px ${FONT}`;
        fitText(c, `${d.name}, ${d.formula}`, w * 0.03, h * 0.05, w * 0.94);
        c.font = `700 ${h * 0.142}px ${BODY}`;
        wrapped(c, `${cap(d.look)}, toxic. It ${d.test}.`, w * 0.03, h * 0.29, w * 0.94, h * 0.168);
      },
      { px: 520 },
    ),
  );
  kit.plates.add(
    2.7,
    0.42,
    [0, 0.66, -0.405],
    words(['You cannot see it or smell it, so which gas is it?', 'Goggles on. Gases are made in small amounts and are never smelt or tasted.'], '#1c2233', null),
    { px: 300 },
  );

  /* ---- the glass of the four boiling tubes and the two jars: one mesh ---- */
  const lathe = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 12);
  const glassParts: THREE.BufferGeometry[] = [];
  for (let g = 0; g < TUBES; g++)
    glassParts.push(
      place(
        lathe([
          [0, 0],
          [0.03, 0.008],
          [0.048, 0.026],
          [TUBE.r, 0.055],
          [TUBE.r, TUBE.h - 0.01],
          [TUBE.r + 0.007, TUBE.h],
        ]),
        tubeX(g),
        TUBE.base,
        Z,
      ),
    );
  for (let j = 0; j < JARS.length; j++)
    glassParts.push(
      place(
        lathe([
          [0, 0],
          [JAR.r, 0],
          [JAR.r, JAR.h],
          [JAR.r - 0.012, JAR.h],
        ]),
        jarX(j),
        JAR.base,
        Z,
      ),
    );
  const glassGeo = merge(glassParts);
  for (const part of glassParts) part.dispose();
  // only the far side of the glass is drawn, so that it never lies over the colour of what is inside
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd7ebf5, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.BackSide });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 3;
  object.add(glass);

  /* ---- everything else that moves: one instanced cylinder ---- */
  const I = { liquid: 0, solid: 4, dish: 8, load: 12, stopper: 16, ring: 18, stick: 19, ember: 21, limeGlass: 22, lime: 23, litmus: 24 };
  const COUNT = 25;
  const partMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0 });
  const parts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), partMat, COUNT);
  parts.frustumCulled = false;
  object.add(parts);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const upright = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const tone = new THREE.Color();
  const tone2 = new THREE.Color();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  const touch = () => {
    parts.instanceMatrix.needsUpdate = true;
    if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  };
  /** an upright cylinder from y0 to y1 */
  const column = (i: number, x: number, y0: number, y1: number, z: number, r: number, colour: number | THREE.Color, rz = r) => {
    m4.compose(v3.set(x, (y0 + y1) / 2, z), upright, s3.set(r, Math.max(0.0005, y1 - y0), rz));
    parts.setMatrixAt(i, m4);
    parts.setColorAt(i, typeof colour === 'number' ? tone.setHex(colour) : colour);
  };
  /** a stick from a point, leaning from upright towards +x (pi: straight down) */
  const stick = (i: number, x: number, y: number, z: number, length: number, r: number, lean: number, colour: number) => {
    q.setFromAxisAngle(zAxis, -lean);
    m4.compose(v3.set(x + (Math.sin(lean) * length) / 2, y + (Math.cos(lean) * length) / 2, z), q, s3.set(r, length, r));
    parts.setMatrixAt(i, m4);
    parts.setColorAt(i, tone.setHex(colour));
  };
  for (let i = 0; i < COUNT; i++) {
    parts.setMatrixAt(i, none);
    parts.setColorAt(i, tone.setHex(0xffffff));
  }

  const setTube = (tube: number, made: boolean) => {
    const x = tubeX(tube);
    const bottom = TUBE.base + 0.02;
    column(I.liquid + tube, x, bottom, TUBE.base + TUBE.level * TUBE.h, Z, TUBE.r - 0.009, CLEAR);
    // the solid lying in the tube: ammonium chloride from the start, the others once they are dropped in
    if (made || GAS_ORDER[tube] === 'ammonia') column(I.solid + tube, x, bottom, bottom + (GAS_ORDER[tube] === 'oxygen' ? 0.02 : 0.05), Z, TUBE.r - 0.0085, SOLID[GAS_ORDER[tube]]);
    else parts.setMatrixAt(I.solid + tube, none);
    touch();
  };
  const starterRest = (tube: number, out: THREE.Vector3) => out.set(tubeX(tube) + 0.15, PT + 0.005, Z + 0.03);
  const setStarter = (tube: number, at: THREE.Vector3, fall: number) => {
    if (GAS_ORDER[tube] === 'ammonia') {
      // a beaker of hot water
      column(I.dish + tube, at.x, at.y, at.y + 0.125, at.z, 0.078, 0xdfe9ee);
      column(I.load + tube, at.x, at.y + 0.004, at.y + 0.1, at.z, 0.0785, 0x8fc0de);
    } else {
      column(I.dish + tube, at.x, at.y, at.y + 0.02, at.z, 0.056, 0xeef1f4);
      if (fall >= 1) parts.setMatrixAt(I.load + tube, none);
      else {
        // in the dish, or falling from it to the bottom of the tube
        const y = at.y + 0.02 + (TUBE.base + 0.03 - at.y - 0.02) * fall * fall;
        column(I.load + tube, at.x, y, y + 0.024, at.z + (Z - at.z) * fall, 0.042 * (1 - 0.3 * fall), SOLID[GAS_ORDER[tube]]);
      }
    }
    starters[tube].position.set(at.x, at.y + 0.05, at.z);
    touch();
  };
  const setStopper = (jar: number, lift: number) => {
    const y = JAR.base + JAR.h + lift * 0.13;
    column(I.stopper + jar, jarX(jar) + lift * 0.1, y, y + 0.035, Z, 0.062, 0x30343b);
    stoppers[jar].position.set(jarX(jar) + lift * 0.1, y + 0.02, Z);
    touch();
  };
  const setPicked = (source: number) => {
    if (source < 0) parts.setMatrixAt(I.ring, none);
    else column(I.ring, sourceX(source), PT + 0.001, PT + 0.007, Z, source < TUBES ? 0.1 : 0.12, 0xffc93c);
    touch();
  };

  /* ---- unseen boxes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const sources = Array.from({ length: SOURCES }, (_, s) => grip(s < TUBES ? 0.14 : 0.18, s < TUBES ? TUBE.h : JAR.h - 0.02, 0.14, sourceX(s), (s < TUBES ? TUBE.base : JAR.base) + (s < TUBES ? TUBE.h : JAR.h - 0.02) / 2, Z));
  const starters = GAS_ORDER.map((_, g) => grip(0.15, 0.13, 0.16, tubeX(g) + 0.15, PT + 0.055, Z + 0.03));
  const tools = TOOL_ORDER.map((_, t) => grip(0.17, 0.36, 0.14, toolX(t), BLOCK_TOP + 0.17, Z));
  const stoppers = JARS.map((_, j) => grip(0.17, 0.07, 0.17, jarX(j), JAR.base + JAR.h + 0.02, Z));
  const cards = GAS_ORDER.map((_, k) => grip(CARDS.w, CARDS.h, 0.05, CARDS.x, cardY(k), CARDS.z + 0.01));

  /* ---- made for an experiment: two flames, the bubbles and the name card in the hand ---- */
  let fx: { flames: THREE.InstancedMesh; bubbles: THREE.InstancedMesh; card: THREE.Mesh; map: THREE.CanvasTexture; mats: THREE.Material[]; shown: number } | null = null;
  const BUBBLES = 19;
  const freeFx = () => {
    if (!fx) return;
    object.remove(fx.flames, fx.bubbles, fx.card);
    fx.flames.geometry.dispose();
    fx.flames.dispose();
    fx.bubbles.geometry.dispose();
    fx.bubbles.dispose();
    fx.card.geometry.dispose();
    fx.map.dispose();
    for (const mat of fx.mats) mat.dispose();
    fx = null;
  };
  const flame = (k: number, x: number, y: number, z: number, size: number) => {
    if (!fx) return;
    if (size <= 0.02) fx.flames.setMatrixAt(k, none);
    else {
      m4.compose(v3.set(x, y + 0.04 * size, z), upright, s3.set(size, size, size));
      fx.flames.setMatrixAt(k, m4);
    }
    fx.flames.instanceMatrix.needsUpdate = true;
  };
  const setTool = (tool: number, at: THREE.Vector3, inHand: boolean, a: number, b: number) => {
    if (tool <= 1) {
      // a splint: its burning end is `at`; in the block it stands with that end up, in the hand it leans
      stick(I.stick + tool, at.x, at.y, at.z, SPLINT, 0.008, inHand ? LEAN : Math.PI, 0xd9b77e);
      if (tool === 0) flame(0, at.x, at.y, at.z, a);
      else {
        tone2.setHex(0x5a3a2a).lerp(tone.setHex(0xff5a14), Math.min(1, Math.max(0, a)));
        column(I.ember, at.x, at.y - 0.012, at.y + 0.012, at.z, 0.011, tone2);
        flame(1, at.x, at.y, at.z, b);
      }
      tools[tool].position.set(at.x + (inHand ? 0.1 : 0), at.y + (inHand ? 0.08 : -0.13), at.z);
    } else if (tool === 2) {
      // a tube of limewater: `at` is its bottom
      tone2.setHex(CLEAR).lerp(tone.setHex(0xffffff), Math.min(1, Math.max(0, a)));
      column(I.lime, at.x, at.y, at.y + 0.13, at.z, 0.032, tone2);
      column(I.limeGlass, at.x, at.y + 0.13, at.y + 0.24, at.z, 0.032, 0xe4edf2);
      tools[tool].position.set(at.x, at.y + 0.13, at.z);
    } else {
      // a strip of damp red litmus paper: `at` is its lower end
      tone2.setHex(0xd8343c).lerp(tone.setHex(0x2848c8), Math.min(1, Math.max(0, a)));
      column(I.litmus, at.x, at.y, at.y + 0.17, at.z, 0.024, tone2, 0.003);
      tools[tool].position.set(at.x, at.y + 0.1, at.z);
    }
    touch();
  };
  const toolRest = (tool: number, out: THREE.Vector3) => out.set(toolX(tool), tool <= 1 ? BLOCK_TOP + SPLINT - 0.02 : BLOCK_TOP + 0.004, Z);

  /* ---- the chart ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 310;
  const g2 = canvas.getContext('2d')!;
  const chartMap = new THREE.CanvasTexture(canvas);
  chartMap.colorSpace = THREE.SRGBColorSpace;
  chartMap.anisotropy = 8;
  const chartMat = new THREE.MeshBasicMaterial({ map: chartMap, toneMapped: false });
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(CHART.w, CHART.h), chartMat);
  chart.position.set(CHART.x, CHART.y, CHART.z);
  object.add(chart);
  const purple = HALL_COLOURS.chem.main;
  const NAME = 250;
  const CELL = (canvas.width - NAME) / TOOL_ORDER.length;
  const HEAD = 40;
  const ROW = (canvas.height - HEAD) / SOURCES;
  const HEADS = ['Lighted splint', 'Glowing splint', 'Limewater', 'Damp red litmus'];
  const draw = (v: GasChartView) => {
    const w = canvas.width;
    g2.fillStyle = '#0f1724';
    g2.fillRect(0, 0, w, canvas.height);
    g2.fillStyle = purple;
    g2.fillRect(0, 0, w, HEAD);
    g2.textBaseline = 'middle';
    g2.textAlign = 'left';
    g2.fillStyle = '#ffffff';
    g2.font = `800 22px ${FONT}`;
    g2.fillText('Gas', 12, HEAD / 2 + 1);
    HEADS.forEach((t, k) => fitText(g2, t, NAME + k * CELL + 10, HEAD / 2 + 1, CELL - 16));
    for (let s = 0; s < SOURCES; s++) {
      const y = HEAD + s * ROW;
      if (s === v.picked) {
        g2.fillStyle = '#1d2c47';
        g2.fillRect(0, y, w, ROW);
        g2.fillStyle = '#ffd66b';
        g2.fillRect(0, y, 6, ROW);
      }
      g2.strokeStyle = '#2a3950';
      g2.lineWidth = 2;
      g2.beginPath();
      g2.moveTo(0, y);
      g2.lineTo(w, y);
      g2.stroke();
      const jar = s - TUBES;
      const given = jar >= 0 ? v.named[jar] : null;
      const live = s < TUBES ? v.made[s] : true;
      g2.fillStyle = live ? '#ffffff' : '#8fa3b8';
      g2.font = `800 23px ${FONT}`;
      fitText(g2, s < TUBES ? cap(GASES[GAS_ORDER[s]].name) : given ? `Jar ${JARS[jar]} = ${given}` : `Jar ${JARS[jar]}`, 12, y + 14, NAME - 20);
      g2.fillStyle = '#a9b8c9';
      g2.font = `700 17px ${BODY}`;
      fitText(g2, s < TUBES ? GASES[GAS_ORDER[s]].from : given ? 'named from your tests' : 'a colourless gas: which?', 12, y + 34, NAME - 20);
      TOOL_ORDER.forEach((tool, k) => {
        const x = NAME + k * CELL;
        g2.strokeStyle = '#2a3950';
        g2.beginPath();
        g2.moveTo(x, y);
        g2.lineTo(x, y + ROW);
        g2.stroke();
        if (!v.tests[s][k]) {
          g2.fillStyle = '#42536b';
          g2.font = `700 19px ${BODY}`;
          fitText(g2, live ? 'not tested' : 'no gas yet', x + 10, y + ROW / 2, CELL - 16);
          return;
        }
        const r = RESULTS[gasIn(s)][tool];
        // on a tube's row the test that identifies its gas is picked out; on a jar's row nothing gives the answer away
        g2.fillStyle = r.positive && s < TUBES ? '#8fe0a0' : '#ffffff';
        g2.font = `800 21px ${BODY}`;
        const parts2 = r.seen.split(' ');
        if (g2.measureText(r.seen).width <= CELL - 16 || parts2.length < 2) fitText(g2, r.seen, x + 10, y + ROW / 2, CELL - 16);
        else {
          const cut = Math.ceil(parts2.length / 2);
          fitText(g2, parts2.slice(0, cut).join(' '), x + 10, y + 13, CELL - 16);
          fitText(g2, parts2.slice(cut).join(' '), x + 10, y + 33, CELL - 16);
        }
      });
    }
    chartMap.needsUpdate = true;
  };
  const blank = (): GasChartView => ({ picked: -1, made: [false, false, false, false], tests: Array.from({ length: SOURCES }, () => [false, false, false, false]), named: [null, null] });

  /* ---- everything in its place ---- */
  const at = new THREE.Vector3();
  for (let g = 0; g < TUBES; g++) {
    setTube(g, false);
    setStarter(g, starterRest(g, at), 0);
  }
  for (let j = 0; j < JARS.length; j++) setStopper(j, 0);
  // with no experiment running the splints are unlit: no flame and a dull tip
  for (let t = 0; t < TOOL_ORDER.length; t++) setTool(t, toolRest(t, at), false, 0, 0);
  setPicked(-1);
  draw(blank());

  const inv = new THREE.Matrix4();
  const rig: GasRig = {
    sources,
    starters,
    tools,
    stoppers,
    cards,
    plane(point, normal) {
      object.updateWorldMatrix(true, false);
      point.set(0, TUBE.base + TUBE.h, Z).applyMatrix4(object.matrixWorld);
      normal.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    toBench(world, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(world).applyMatrix4(inv.copy(object.matrixWorld).invert());
    },
    starterHome: starterRest,
    // over the mouth of its tube; the beaker of hot water goes round the bottom of the tube instead
    starterAt: (tube, out) => (GAS_ORDER[tube] === 'ammonia' ? out.set(tubeX(tube), PT + 0.002, Z) : out.set(tubeX(tube), TUBE.base + TUBE.h + 0.03, Z)),
    toolHome: toolRest,
    mouth: (source, out) => out.set(sourceX(source), mouthY(source) + 0.035, Z),
    sourceUnder(p) {
      for (let s = 0; s < SOURCES; s++) if (Math.abs(p.x - sourceX(s)) < 0.11 && p.y < mouthY(s) + 0.45) return s;
      return -1;
    },
    setPicked,
    setTube,
    setStarter,
    setStopper,
    setTool,
    effects(on) {
      freeFx();
      if (!on) return;
      const fire = new THREE.MeshBasicMaterial({ color: 0xffb428, toneMapped: false });
      const flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.08, 8), fire, 2);
      flames.frustumCulled = false;
      flames.setMatrixAt(0, none);
      flames.setMatrixAt(1, none);
      const wet = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.85 });
      const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), wet, BUBBLES);
      bubbles.frustumCulled = false;
      for (let i = 0; i < BUBBLES; i++) bubbles.setMatrixAt(i, none);
      const paper = document.createElement('canvas');
      paper.width = 340;
      paper.height = 64;
      const map = new THREE.CanvasTexture(paper);
      map.colorSpace = THREE.SRGBColorSpace;
      const cardMat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(CARDS.w, CARDS.h), cardMat);
      card.visible = false;
      card.renderOrder = 4;
      object.add(flames, bubbles, card);
      fx = { flames, bubbles, card, map, mats: [fire, wet, cardMat], shown: -1 };
    },
    setBubbles(time, made, limewater) {
      if (!fx) return;
      let n = 0;
      const bubble = (x: number, y: number, z: number, r: number) => {
        m4.compose(v3.set(x, y, z), upright, s3.set(r, r, r));
        fx?.bubbles.setMatrixAt(n++, m4);
      };
      // the three tubes that fizz; the warmed tube stands in its beaker
      for (let tube = 0; tube < 3; tube++) {
        if (!made[tube]) continue;
        const rate = GAS_ORDER[tube] === 'oxygen' ? 1.5 : 1;
        for (let k = 0; k < 5; k++) {
          const phase = (time * rate * 0.9 + k / 5 + tube * 0.13) % 1;
          bubble(tubeX(tube) + Math.sin(k * 2.4 + tube) * 0.03, TUBE.base + 0.04 + phase * (TUBE.level * TUBE.h - 0.05), Z + 0.03 + Math.cos(k * 1.7) * 0.012, 0.009 + 0.004 * (k % 2));
        }
      }
      if (limewater) for (let k = 0; k < 4; k++) bubble(limewater.x + Math.sin(k * 2.1) * 0.015, limewater.y + 0.01 + ((time * 1.4 + k / 4) % 1) * 0.11, limewater.z + 0.025, 0.007);
      while (n < BUBBLES) fx.bubbles.setMatrixAt(n++, none);
      fx.bubbles.instanceMatrix.needsUpdate = true;
    },
    setCard(card, p) {
      if (!fx) return;
      fx.card.visible = p !== null;
      if (!p) return;
      if (fx.shown !== card) {
        fx.shown = card;
        const paper = fx.map.image as HTMLCanvasElement;
        words([GASES[GAS_ORDER[card]].name], '#1c2233', '#fffdf2', purple)(paper.getContext('2d')!, paper.width, paper.height);
        fx.map.needsUpdate = true;
      }
      fx.card.position.set(p.x, p.y, Z + 0.16);
    },
    jarFront(jar, out) {
      object.updateWorldMatrix(true, false);
      return out.set(jarX(jar), JAR.base + 0.09, Z + JAR.r).applyMatrix4(object.matrixWorld);
    },
    draw,
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the screen the panel leaves free
    shot: { position: [0, 1.9, 2.6], target: [0, 1.626, -0.9], fov: 40 },
    dispose() {
      freeFx();
      glassGeo.dispose();
      glassMat.dispose();
      parts.geometry.dispose();
      partMat.dispose();
      parts.dispose();
      for (const o of [...sources, ...starters, ...tools, ...stoppers, ...cards]) o.geometry.dispose();
      unseen.dispose();
      chart.geometry.dispose();
      chartMat.dispose();
      chartMap.dispose();
    },
  };
}
