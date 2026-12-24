// Tests for cations bench: a rack of test-tubes of six known solutions and a sample from each of three bottles
// with no label (X, Y, Z), two dropper bottles (aqueous sodium hydroxide and aqueous ammonia), a board of name
// cards, and a results chart on the wall that fills in as the tests are done. Everything is about two and a
// half times life size, so that it reads from the station's camera. Built around its own origin: the visitor
// stands on the +z side and the laboratory's wall is behind, at z = -1.25.
//
// Moving parts, three draw calls: the tubes' glass (one instanced mesh), everything inside them and the two
// droppers (one instanced cylinder, coloured by instance), and the chart. The falling drop and the name card in
// the hand are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { ION_ORDER, IONS, KNOWN, LETTERS, type Look, REAGENT_ORDER, REAGENTS, SHADES, TUBES, excessWords, fewWords, ionIn, look } from '../../../stations/sims/chem/chem-ion-tests.model';
import { BODY, FONT, HALL_COLOURS } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { fitText, paintStack } from '../../../core/lettering';

/** What the chart shows. */
export interface IonChartView {
  /** the tube picked out of the rack */
  picked: number;
  /** the bottle with no label whose row is shown */
  unknown: number;
  /** by tube, how far the test with each reagent has been taken: 0 not tested, 1 a few drops, 2 in excess */
  done: number[][];
  /** the name each bottle has been given, or null */
  named: (string | null)[];
}

export interface IonRig {
  /** things to take hold of: the nine tubes, the two droppers and the six name cards */
  tubes: THREE.Object3D[];
  droppers: THREE.Object3D[];
  cards: THREE.Object3D[];
  /** the upright plane through the mouths of the tubes, in world space */
  plane(point: THREE.Vector3, normal: THREE.Vector3): void;
  /** a point of the world in the bench's own space (x along the bench, y up) */
  toBench(world: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  /** where a dropper's tip rests in its bottle, and where it is held over a tube, in the bench's own space */
  dropperHome(i: number, out: THREE.Vector3): THREE.Vector3;
  overTube(tube: number, out: THREE.Vector3): THREE.Vector3;
  /** the tube a dropper's tip is over, or -1; and the bottle with no label a name card is over, or -1 */
  tubeUnder(at: THREE.Vector3): number;
  bottleUnder(at: THREE.Vector3): number;
  /** a tube: how far it is lifted (m), how full it is (part of its height), its liquid, and its precipitate (-1 for none) up to a part of the liquid */
  setTube(tube: number, lift: number, level: number, liquid: number, solid: number, part: number): void;
  /** a dropper: where its tip is (null: in its bottle) and how hard its teat is squeezed (0 to 1) */
  setDropper(i: number, at: THREE.Vector3 | null, squeeze: number): void;
  /** make the falling drop and the name card for the hand, or free them */
  effects(on: boolean): void;
  setDrop(at: THREE.Vector3 | null): void;
  setCard(card: number, at: THREE.Vector3 | null): void;
  /** the front of a bottle with no label, in world space, for the tag with its name */
  bottleTop(bottle: number, out: THREE.Vector3): THREE.Vector3;
  draw(view: IonChartView): void;
}

const TOP = 1.05;
/** the line of the rack */
const Z = -0.7;
/** a tube: where its bottom rests, its height and its radius */
const BASE = TOP + 0.09;
const H = 0.26;
const R = 0.045;
const MOUTH = BASE + H;
const tubeX = (tube: number): number => (tube < KNOWN ? -0.78 + 0.19 * tube : 0.4 + 0.25 * (tube - KNOWN));
/** each bottle with no label stands beside its sample tube, behind the rack */
const bottleX = (bottle: number): number => tubeX(KNOWN + bottle) + 0.12;
const BOTTLE_Z = -0.86;
/** the dropper bottles, and the colour of each one's collar and teat */
const REAGENT_AT = [
  { x: -1.3, z: -0.72, colour: 0x2e6fd0 },
  { x: -1.06, z: -0.72, colour: 0xd9881c },
];
const BARREL = 0.2;
const TEAT = 0.07;
const HOME_Y = TOP + 0.07;
const CARDS = { x: 1.3, z: -0.9, w: 0.36, h: 0.052, top: TOP + 0.315, pitch: 0.056 };
const CHART = { x: 0, y: 1.7725, z: -1.15, w: 2.96, h: 0.855 };
const DARK = 0x2b3037;
const WOOD = 0xb98a54;
const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

export function build(kit: ExhibitKit): Exhibit<IonRig> {
  const object = new THREE.Group();

  /* ---- what never moves: the bench, the rack, the bottles, the board of cards and the chart's frame ---- */
  kit.paint.box(2.96, 1, 0.78, 0, 0.5, -0.8, 0xe6e9ec);
  kit.stone.box(3, 0.05, 0.86, 0, TOP - 0.025, -0.8, DARK);
  kit.paint.box(2.96, 1.5, 0.05, 0, TOP + 0.75, -1.21, 0xdedbee);
  kit.colliders.push(boxCollider(0, 1.1, -0.8, 3, 2.2, 0.9));
  // the rack: a base the tubes stand on, two rails that hold them upright, and its ends
  const rackX = (tubeX(0) + tubeX(TUBES - 1)) / 2;
  const rackW = tubeX(TUBES - 1) - tubeX(0) + 0.22;
  kit.timber.box(rackW, 0.085, 0.2, rackX, TOP + 0.0425, Z, WOOD);
  for (const dz of [0.062, -0.062]) kit.timber.box(rackW, 0.025, 0.02, rackX, TOP + 0.2825, Z + dz, WOOD);
  for (const x of [rackX - rackW / 2, rackX + rackW / 2]) kit.timber.box(0.03, 0.295, 0.2, x, TOP + 0.1475, Z, 0xa87a48);
  // the dropper bottles
  REAGENT_AT.forEach((b) => {
    kit.paint.cyl(0.1, 0.1, 0.2, b.x, TOP, b.z, 0xcfdfe8, 12);
    kit.paint.cyl(0.04, 0.085, 0.035, b.x, TOP + 0.2, b.z, 0xcfdfe8, 12);
    kit.paint.cyl(0.045, 0.045, 0.03, b.x, TOP + 0.235, b.z, b.colour, 10);
  });
  // the bottles with no label
  LETTERS.forEach((_, j) => {
    kit.paint.cyl(0.05, 0.05, 0.17, bottleX(j), TOP, BOTTLE_Z, 0x7a4a22, 10);
    kit.paint.cyl(0.022, 0.042, 0.035, bottleX(j), TOP + 0.17, BOTTLE_Z, 0x7a4a22, 10);
    kit.paint.cyl(0.026, 0.026, 0.035, bottleX(j), TOP + 0.205, BOTTLE_Z, 0x1e2126, 8);
  });
  // the board the name cards hang on
  kit.timber.box(0.39, 0.36, 0.03, CARDS.x, TOP + 0.18, CARDS.z - 0.02, 0x8a6a45);
  kit.paint.box(CHART.w + 0.04, CHART.h + 0.04, 0.03, CHART.x, CHART.y, CHART.z - 0.018, DARK);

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
  // labels on the front of the rack: the cation in each tube, and the letters of the bottles with no label
  for (let i = 0; i < TUBES; i++) kit.plates.add(0.18, 0.07, [tubeX(i), TOP + 0.0425, Z + 0.101], words([i < KNOWN ? IONS[ION_ORDER[i]].name : LETTERS[i - KNOWN]]), { px: 520 });
  LETTERS.forEach((letter, j) => kit.plates.add(0.075, 0.08, [bottleX(j), TOP + 0.09, BOTTLE_Z + 0.052], words([letter]), { px: 520 }));
  const bottleWords = [
    ['Sodium', 'hydroxide'],
    ['Aqueous', 'ammonia'],
  ];
  REAGENT_ORDER.forEach((_, i) => kit.plates.add(0.19, 0.15, [REAGENT_AT[i].x, TOP + 0.1, REAGENT_AT[i].z + 0.102], words(bottleWords[i]), { px: 520 }));
  const cardY = (k: number): number => CARDS.top - k * CARDS.pitch;
  ION_ORDER.forEach((ion, k) => kit.plates.add(CARDS.w, CARDS.h, [CARDS.x, cardY(k), CARDS.z], words([IONS[ion].name], '#1c2233', '#fffdf2', HALL_COLOURS.chem.main), { px: 560 }));
  // on the front of the bench: the question and the rules of the bench
  kit.plates.add(
    2.7,
    0.42,
    [0, 0.66, -0.405],
    words(['Which metal ion is in the bottle with no label?', 'Goggles on. Each test starts with a fresh sample. Each dropper goes back to its own bottle.'], '#1c2233', null),
    { px: 300 },
  );

  /* ---- the tubes' glass: one instanced mesh ---- */
  const tubeGeo = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.022, 0.006],
      [0.038, 0.02],
      [R, 0.045],
      [R, H - 0.01],
      [R + 0.006, H],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    12,
  );
  // only the far side of each tube is drawn, so that the glass never lies over the colour of what is inside
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd7ebf5, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.BackSide });
  const glass = new THREE.InstancedMesh(tubeGeo, glassMat, TUBES);
  glass.frustumCulled = false;
  glass.renderOrder = 3;
  object.add(glass);

  /* ---- liquids, precipitates and the droppers: one instanced cylinder ---- */
  const LIQUID = 0;
  const SOLID = TUBES;
  const DROPPER = TUBES * 2;
  const COUNT = TUBES * 2 + 4;
  const partMat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0 });
  const parts = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), partMat, COUNT);
  parts.frustumCulled = false;
  object.add(parts);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const tone = new THREE.Color();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  const cylinder = (i: number, x: number, y0: number, y1: number, z: number, r: number, rz = r) => {
    m4.compose(v3.set(x, (y0 + y1) / 2, z), q, s3.set(r, Math.max(0.0005, y1 - y0), rz));
    parts.setMatrixAt(i, m4);
  };
  for (let i = 0; i < COUNT; i++) {
    parts.setMatrixAt(i, none);
    parts.setColorAt(i, tone.setHex(0xffffff));
  }
  const setTube = (tube: number, lift: number, level: number, liquid: number, solid: number, part: number) => {
    const x = tubeX(tube);
    const y0 = BASE + lift;
    m4.compose(v3.set(x, y0, Z), q, s3.set(1, 1, 1));
    glass.setMatrixAt(tube, m4);
    glass.instanceMatrix.needsUpdate = true;
    const bottom = y0 + 0.016;
    const top = y0 + level * H;
    cylinder(LIQUID + tube, x, bottom, top, Z, 0.036);
    parts.setColorAt(LIQUID + tube, tone.setHex(liquid));
    if (solid >= 0 && part > 0.01) {
      cylinder(SOLID + tube, x, bottom, bottom + (top - bottom) * Math.min(1, part), Z, 0.0368);
      parts.setColorAt(SOLID + tube, tone.setHex(solid));
    } else parts.setMatrixAt(SOLID + tube, none);
    parts.instanceMatrix.needsUpdate = true;
    if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  };

  /* ---- unseen boxes to take hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const grip = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unseen);
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };
  const tubes = Array.from({ length: TUBES }, (_, i) => grip(0.17, 0.38, 0.14, tubeX(i), BASE + 0.17, Z));
  const droppers = REAGENT_AT.map((b) => grip(0.17, 0.2, 0.17, b.x, HOME_Y + BARREL + 0.02, b.z));
  const cards = ION_ORDER.map((_, k) => grip(CARDS.w, CARDS.h, 0.05, CARDS.x, cardY(k), CARDS.z + 0.01));

  const setDropper = (i: number, at: THREE.Vector3 | null, squeeze: number) => {
    const b = REAGENT_AT[i];
    const x = at ? at.x : b.x;
    const y = at ? at.y : HOME_Y;
    const z = at ? at.z : b.z;
    cylinder(DROPPER + i * 2, x, y, y + BARREL, z, 0.014);
    parts.setColorAt(DROPPER + i * 2, tone.setHex(0xe9f1f5));
    const pinch = 1 - 0.45 * Math.min(1, Math.max(0, squeeze));
    cylinder(DROPPER + i * 2 + 1, x, y + BARREL, y + BARREL + TEAT, z, 0.03, 0.03 * pinch);
    parts.setColorAt(DROPPER + i * 2 + 1, tone.setHex(b.colour));
    parts.instanceMatrix.needsUpdate = true;
    if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
    droppers[i].position.set(x, y + BARREL + 0.02, z);
  };
  for (let i = 0; i < TUBES; i++) {
    const lk = look(ionIn(i), null, 0);
    setTube(i, 0, lk.level, SHADES[lk.liquid].hex, -1, 0);
  }
  setDropper(0, null, 0);
  setDropper(1, null, 0);

  /* ---- made for an experiment: a falling drop and the name card in the hand ---- */
  let fx: { drop: THREE.Mesh; card: THREE.Mesh; map: THREE.CanvasTexture; mats: THREE.Material[]; shown: number } | null = null;
  const freeFx = () => {
    if (!fx) return;
    object.remove(fx.drop, fx.card);
    fx.drop.geometry.dispose();
    fx.card.geometry.dispose();
    fx.map.dispose();
    for (const mat of fx.mats) mat.dispose();
    fx = null;
  };

  /* ---- the chart ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1480;
  canvas.height = 428;
  const g = canvas.getContext('2d')!;
  const chartMap = new THREE.CanvasTexture(canvas);
  chartMap.colorSpace = THREE.SRGBColorSpace;
  chartMap.anisotropy = 8;
  const chartMat = new THREE.MeshBasicMaterial({ map: chartMap, toneMapped: false });
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(CHART.w, CHART.h), chartMat);
  chart.position.set(CHART.x, CHART.y, CHART.z);
  object.add(chart);
  /** a small picture of a tube: its liquid and, at the bottom, its precipitate */
  const mini = (x: number, y: number, lk: Look | null) => {
    const w = 22;
    const h = 40;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + h - w / 2);
    g.arc(x + w / 2, y + h - w / 2, w / 2, Math.PI, 0, true);
    g.lineTo(x + w, y);
    g.save();
    g.clip();
    g.fillStyle = lk ? '#eef5f9' : '#1a2536';
    g.fillRect(x, y, w, h);
    if (lk) {
      const top = y + h - h * Math.min(0.92, lk.level * 1.15);
      g.fillStyle = css(SHADES[lk.liquid].hex);
      g.fillRect(x, top, w, y + h - top);
      if (lk.solid) {
        g.fillStyle = css(SHADES[lk.solid].hex);
        g.fillRect(x, top + (y + h - top) * 0.42, w, h);
      }
    }
    g.restore();
    g.strokeStyle = lk ? '#8fa3b8' : '#3a4a61';
    g.lineWidth = 2;
    g.stroke();
  };
  const purple = HALL_COLOURS.chem.main;
  const NAME = 232;
  const CELL = (canvas.width - NAME) / 2;
  const HEAD = 43;
  const ROW = (canvas.height - HEAD) / (KNOWN + 1);
  const draw = (v: IonChartView) => {
    const w = canvas.width;
    g.fillStyle = '#0f1724';
    g.fillRect(0, 0, w, canvas.height);
    g.fillStyle = purple;
    g.fillRect(0, 0, w, HEAD);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.font = `800 26px ${FONT}`;
    g.fillText('Cation', 14, HEAD / 2 + 1);
    REAGENT_ORDER.forEach((r, k) => fitText(g, `${REAGENTS[r].name[0].toUpperCase()}${REAGENTS[r].name.slice(1)}: a few drops, then in excess`, NAME + k * CELL + 12, HEAD / 2 + 1, CELL - 24));
    for (let row = 0; row <= KNOWN; row++) {
      const tube = row < KNOWN ? row : KNOWN + v.unknown;
      const ion = ionIn(tube);
      const y = HEAD + row * ROW;
      if (tube === v.picked) {
        g.fillStyle = '#1d2c47';
        g.fillRect(0, y, w, ROW);
        g.fillStyle = '#ffd66b';
        g.fillRect(0, y, 6, ROW);
      }
      g.strokeStyle = '#2a3950';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
      // the name of the cation, or the bottle's letter and the name it has been given
      const given = row < KNOWN ? null : v.named[v.unknown];
      g.fillStyle = '#ffffff';
      g.font = `800 28px ${FONT}`;
      fitText(g, row < KNOWN ? IONS[ion].name : given ? `${LETTERS[v.unknown]} = ${given}` : `${LETTERS[v.unknown]} (no label)`, 14, y + 16, NAME - 22);
      g.fillStyle = '#a9b8c9';
      g.font = `700 21px ${BODY}`;
      fitText(g, row < KNOWN ? `${IONS[ion].formula}, ${SHADES[IONS[ion].solution].word} solution` : `${SHADES[IONS[ion].solution].word} solution`, 14, y + 42, NAME - 22);
      REAGENT_ORDER.forEach((r, k) => {
        const x = NAME + k * CELL;
        const stage = v.done[tube][k];
        g.strokeStyle = '#2a3950';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + ROW);
        g.stroke();
        mini(x + 12, y + 7, stage >= 1 ? look(ion, r, 1) : null);
        mini(x + 42, y + 7, stage >= 2 ? look(ion, r, 2) : null);
        const tx = x + 76;
        const width = CELL - 86;
        if (stage === 0) {
          g.fillStyle = '#5f7188';
          g.font = `700 24px ${BODY}`;
          fitText(g, 'not tested yet', tx, y + ROW / 2, width);
          return;
        }
        g.fillStyle = '#ffffff';
        g.font = `800 26px ${BODY}`;
        fitText(g, fewWords(ion, r), tx, y + 17, width);
        g.font = `700 24px ${BODY}`;
        if (stage >= 2) {
          g.fillStyle = '#c9e6ff';
          fitText(g, excessWords(ion, r), tx, y + 41, width);
        } else {
          g.fillStyle = '#ffd66b';
          fitText(g, 'add more: what happens in excess?', tx, y + 41, width);
        }
      });
    }
    chartMap.needsUpdate = true;
  };
  const blank = (): IonChartView => ({ picked: -1, unknown: 0, done: Array.from({ length: TUBES }, () => [0, 0]), named: [null, null, null] });
  draw(blank());

  const inv = new THREE.Matrix4();
  const rig: IonRig = {
    tubes,
    droppers,
    cards,
    plane(point, normal) {
      object.updateWorldMatrix(true, false);
      point.set(0, MOUTH, Z).applyMatrix4(object.matrixWorld);
      normal.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    toBench(world, out) {
      object.updateWorldMatrix(true, false);
      return out.copy(world).applyMatrix4(inv.copy(object.matrixWorld).invert());
    },
    dropperHome: (i, out) => out.set(REAGENT_AT[i].x, HOME_Y, REAGENT_AT[i].z),
    overTube: (tube, out) => out.set(tubeX(tube), MOUTH + 0.09, Z),
    tubeUnder(at) {
      if (at.y > MOUTH + 0.55) return -1;
      for (let i = 0; i < TUBES; i++) if (Math.abs(at.x - tubeX(i)) < 0.09) return i;
      return -1;
    },
    bottleUnder(at) {
      if (at.y > MOUTH + 0.35) return -1;
      for (let j = 0; j < LETTERS.length; j++) if (Math.abs(at.x - (tubeX(KNOWN + j) + 0.06)) < 0.125) return j;
      return -1;
    },
    setTube,
    setDropper,
    effects(on) {
      freeFx();
      if (!on) return;
      const wet = new THREE.MeshBasicMaterial({ color: 0xdff1fb, transparent: true, opacity: 0.9 });
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), wet);
      drop.visible = false;
      const paper = document.createElement('canvas');
      paper.width = 360;
      paper.height = 52;
      const map = new THREE.CanvasTexture(paper);
      map.colorSpace = THREE.SRGBColorSpace;
      const cardMat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(CARDS.w, CARDS.h), cardMat);
      card.visible = false;
      card.renderOrder = 4;
      object.add(drop, card);
      fx = { drop, card, map, mats: [wet, cardMat], shown: -1 };
    },
    setDrop(at) {
      if (!fx) return;
      fx.drop.visible = at !== null;
      if (at) fx.drop.position.copy(at);
    },
    setCard(card, at) {
      if (!fx) return;
      fx.card.visible = at !== null;
      if (!at) return;
      if (fx.shown !== card) {
        fx.shown = card;
        const paper = fx.map.image as HTMLCanvasElement;
        words([IONS[ION_ORDER[card]].name], '#1c2233', '#fffdf2', purple)(paper.getContext('2d')!, paper.width, paper.height);
        fx.map.needsUpdate = true;
      }
      fx.card.position.set(at.x, at.y, Z + 0.14);
    },
    bottleTop(bottle, out) {
      object.updateWorldMatrix(true, false);
      return out.set(bottleX(bottle), TOP + 0.1, BOTTLE_Z + 0.06).applyMatrix4(object.matrixWorld);
    },
    draw,
  };

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the screen the panel leaves free
    shot: { position: [0, 2.16, 2.55], target: [0, 1.75, -0.9], fov: 42 },
    dispose() {
      freeFx();
      tubeGeo.dispose();
      glassMat.dispose();
      glass.dispose();
      parts.geometry.dispose();
      partMat.dispose();
      parts.dispose();
      for (const o of [...tubes, ...droppers, ...cards]) o.geometry.dispose();
      unseen.dispose();
      chart.geometry.dispose();
      chartMat.dispose();
      chartMap.dispose();
    },
  };
}
