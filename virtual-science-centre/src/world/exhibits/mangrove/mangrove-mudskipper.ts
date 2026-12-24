// The mudskipper bench: on the left a tray of wet mud with a big model of a giant mudskipper, three times life size,
// whose fins, eyes, gill cover and whole body can be worked by hand; in the middle a burrow behind glass, with a
// small mudskipper that carries air down to its egg chamber; and on the right a board where six cards are sorted
// into structures, behaviours and body processes. A lit panel over the tray says what each part does.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { clamp } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { CARDS, KIND_NAME, KIND_SAYS, KINDS, NEST, oxygenIn, STEPS, cardOf, type Find, type Kind } from '../../../stations/sims/mangrove/mangrove-mudskipper.model';
import { Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { bench, SCREEN as S, text } from '../../mangrove/benchwork';
import { Herd, Maker, skipper, type Model } from '../../mangrove/creatures';
import { block, line, nameplate } from '../../mangrove/signs';

/** Where things are, in the exhibit's own space (metres). */
export const SKIP = {
  top: 0.8,
  back: -0.72,
  scale: 3,
  tray: { from: -1.72, to: -0.4, mud: 0.885, z: -0.34, deep: 0.42 },
  /** the fish's middle at the start and in the puddle */
  from: -1.28,
  to: -0.79,
  z: -0.34,
  /** the glass front of the burrow: its middle, its size, and the height of the mud's surface */
  nest: { x: 0.05, y: 1.18, w: 0.64, h: 0.7, z: -0.33, ground: 0.19 },
  small: 0.52,
  board: { x: 1.075, y: 1.235, w: 1.3, h: 0.78 },
  panel: { x: -1.06, y: 1.46, w: 1.32, h: 0.4 },
} as const;

/** The burrow from its mouth to the egg chamber, measured from the middle of the glass front. */
const WAY = new THREE.CatmullRomCurve3(
  [[-0.235, 0.182], [-0.165, 0.172], [-0.118, 0.115], [-0.105, 0.02], [-0.075, -0.09], [0.015, -0.155], [0.115, -0.135], [0.175, -0.06], [0.19, -0.005]].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  false,
  'centripetal',
);
/** the egg chamber */
const EGGS = { x: 0.19, y: 0.02, rx: 0.095, ry: 0.085 };
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
/** a place along the burrow, 0 at its mouth and 1 in the egg chamber, in the exhibit's space */
export const burrowAt = (t: number, into = new THREE.Vector3()): THREE.Vector3 => WAY.getPointAt(clamp(t, 0, 1), into).add(_p.set(SKIP.nest.x, SKIP.nest.y, SKIP.nest.z + 0.035));

/** The board: where a card lies, in pixels of the board (1 pixel is 1 mm). */
const CARD = { w: 408, h: 82 } as const;
const COLUMN = (k: Kind): number => 14 + KINDS.indexOf(k) * 432;
export type CardPlace = { x: number; y: number };
/** its place in the tray of cards at the bottom */
export const cardHome = (id: Find): CardPlace => {
  const i = CARDS.findIndex((c) => c.id === id);
  return { x: COLUMN(KINDS[i % 3]), y: i < 3 ? 566 : 670 };
};
export const cardSlot = (kind: Kind, row: number): CardPlace => ({ x: COLUMN(kind), y: 128 + row * 92 });
/** the column under this point of the board, or null below the columns */
export const columnAt = (x: number, y: number): Kind | null => (y < 470 ? KINDS[clamp(Math.floor((x - 5) / 432), 0, 2)] : null);
export const cardUnder = (x: number, y: number, at: Partial<Record<Find, CardPlace>>): Find | null => {
  for (const c of CARDS) {
    const p = at[c.id];
    if (p && x > p.x - 10 && x < p.x + CARD.w + 10 && y > p.y - 8 && y < p.y + CARD.h + 8) return c.id;
  }
  return null;
};
export const CARD_SIZE = CARD;

export interface BoardView {
  /** where each found card lies now */
  at: Partial<Record<Find, CardPlace>>;
  held: Find | null;
  next: Find | null;
  wrong: { id: Find; kind: Kind } | null;
  sorted: number;
}
export interface PanelView {
  last: Find | null;
  wet: number;
}
export interface SkipperRig {
  root: THREE.Object3D;
  fin: THREE.Object3D;
  eyes: THREE.Object3D;
  gill: THREE.Object3D;
  body: THREE.Object3D;
  small: THREE.Object3D;
  board: THREE.Object3D;
  /** the big fish: where it is, how far back its fins are (0 to 1), its eyes in (0 to 1), its gill cover open (0 to 1) and how far it has rolled over */
  setFish(p: { x: number; swing: number; blink: number; gill: number; roll: number; wet: number }): void;
  /** the small fish on its way through the burrow, heading in (1) or out (-1), with or without a mouthful of air */
  setSmall(t: number, heading: number, air: boolean): void;
  drawNest(trips: number, pocket: number): void;
  drawBoard(v: BoardView): void;
  drawPanel(v: PanelView): void;
}

/** The big fish: the hall's own mudskipper, finely made, with a gill cover that lifts off the water it keeps in. */
function bigFish(): Model {
  const k = new Maker(skipper(4));
  k.m.name = 'big';
  const body = 1;
  const cover = k.joint('cover', body, [-0.019, 0.0385, 0.056]);
  k.ball(body, [-0.0195, 0.0255, 0.056], [0.0042, 0.0098, 0.0108], 0x4fb4ea, 14);
  k.ball(cover, [-0.0205, 0.0255, 0.056], [0.0052, 0.0125, 0.0138], 0x6b6248, 16);
  k.rod(cover, [-0.0222, 0.0168, 0.0455], [-0.0222, 0.0345, 0.0455], 0.0011, 0.0011, 0x3a3427, 5);
  return k.m;
}
/** The small fish, with its cheeks full of air when it is carrying some. */
function smallFish(): Model {
  const k = new Maker(skipper(1));
  k.m.name = 'small';
  const gulp = k.joint('gulp', 2, [0, 0.022, 0.108]);
  k.ball(gulp, [0, 0.0235, 0.119], [0.0115, 0.0105, 0.0115], 0xe8f8ff, 9);
  return k.m;
}

export function build(kit: ExhibitKit): Exhibit<SkipperRig> {
  const object = new THREE.Group();
  const B = SKIP;
  const T = B.top;

  /* ---- what never moves ---- */
  bench(kit, 3.52, 0.6, T, B.back);
  const face = B.back + 0.092;
  // the tray of mud, with a puddle at its far end
  const R = B.tray;
  const long = R.to - R.from;
  const mid = (R.from + R.to) / 2;
  kit.stone.box(long - 0.03, R.mud - T, R.deep - 0.03, mid, (R.mud + T) / 2, R.z, 0x5d4a35);
  for (const z of [R.z - R.deep / 2, R.z + R.deep / 2]) kit.steel.box(long, 0.1, 0.018, mid, T + 0.05, z, 0x5c666d);
  for (const x of [R.from, R.to]) kit.steel.box(0.018, 0.1, R.deep, x, T + 0.05, R.z, 0x5c666d);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.SphereGeometry(0.03 + (i % 3) * 0.012, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    kit.stone.add(g.scale(1.5, 0.35, 1).translate(R.from + 0.08 + i * 0.15, R.mud - 0.002, R.z + (i % 2 ? 0.16 : -0.17)), 0x4d3c2a);
  }
  kit.glass.add(new THREE.CylinderGeometry(0.2, 0.2, 0.004, 32).scale(1.75, 1, 0.78).translate(B.to + 0.02, R.mud + 0.003, R.z), 0x8fc4d4);
  // the boards behind the panel, the burrow and the cards
  const post = (x: number, up: number): void => void kit.timber.box(0.07, up - T, 0.06, x, (up + T) / 2, B.back + 0.05, 0x7b674b);
  const P = B.panel;
  for (const dx of [-0.6, 0.6]) post(P.x + dx, P.y - P.h / 2);
  kit.paint.box(P.w + 0.04, P.h + 0.04, 0.04, P.x, P.y, B.back + 0.07, 0x30463a);
  const N = B.nest;
  kit.paint.box(N.w + 0.05, N.y - T + N.h / 2 + 0.03, 0.3, N.x, (N.y + N.h / 2 + 0.03 + T) / 2, N.z - 0.155, 0x3a4a42);
  const D = B.board;
  for (const dx of [-0.52, 0.52]) post(D.x + dx, D.y - D.h / 2);
  kit.paint.box(D.w + 0.04, D.h + 0.04, 0.04, D.x, D.y, B.back + 0.07, 0x30463a);
  kit.plates.add(3.2, 0.15, [0, T - 0.17, B.back + 0.572], (c, w, h) => nameplate(c, w, h, 'A FISH ON LAND', 'The giant mudskipper, three times life size'), { px: 420 });

  /* ---- the two fish: one mesh ---- */
  const partMat = partMaterial(0.5);
  const herd = new Herd([{ model: bigFish(), count: 1 }, { model: smallFish(), count: 1 }], partMat);
  // the bones are measured in the exhibit's own space, not the world's
  herd.mesh.bindMode = THREE.DetachedBindMode;
  herd.mesh.name = 'mudskipper-bench-fish';
  object.add(herd.mesh);
  const big = herd.of('big')[0];
  const small = herd.of('small')[0];

  const ghosts = new Ghosts();
  const fin = ghosts.make(0.17, 0.07, 0.08, object);
  const eyes = ghosts.make(0.12, 0.08, 0.1, object);
  const gill = ghosts.make(0.06, 0.05, 0.04, object);
  const body = ghosts.make(0.42, 0.15, 0.08, object);
  const smallGrip = ghosts.make(0.12, 0.09, 0.06, object);
  const board = ghosts.make(D.w, D.h, 0.02, object, D.x, D.y, face);

  // the bay lies in the shade of the trees, so the skin is made a little lighter than in the open
  const wetSkin = new THREE.Color(0xffffff).multiplyScalar(1.7);
  const drySkin = new THREE.Color(0xe0d2b6).multiplyScalar(1.9);
  const setFish: SkipperRig['setFish'] = (p) => {
    const k = B.scale;
    const lift = Math.sin(clamp(p.swing, 0, 1) * Math.PI) * 0.03;
    // it rolls about its own long axis, not about its belly
    const h = 0.025 * k;
    const up = R.mud + 0.004 + lift + Math.abs(Math.sin(p.roll)) * 0.012;
    big.root.scale.setScalar(k);
    big.root.rotation.set(-lift * 1.6, Math.PI / 2, p.roll, 'YXZ');
    big.root.position.set(p.x, up + h - Math.cos(p.roll) * h, B.z - Math.sin(p.roll) * h);
    const a = 0.85 - 1.7 * p.swing;
    for (const [name, s] of [['armR', 1], ['armL', -1]] as const) big.j[name].rotation.set(0, s * a * (1 - 0.8 * Math.min(1, Math.abs(p.roll))), 0);
    for (const e of ['eyeL', 'eyeR']) big.j[e].position.y = big.rest[e][1] - 0.0135 * p.blink;
    big.j.cover.rotation.z = -1.75 * p.gill;
    big.j.dorsal.scale.y = 0.55;
    herd.pose(big);
    partMat.color.lerpColors(drySkin, wetSkin, p.wet);
    partMat.roughness = 0.85 - 0.5 * p.wet;
    const at = (z: number, y: number): [number, number] => [p.x + z * k, up + y * k];
    fin.position.set(p.x + (0.037 + 0.03 * Math.sin(a)) * k, R.mud + 0.01, B.z + 0.12);
    eyes.position.set(...at(0.081, 0.055), B.z + 0.03);
    gill.position.set(...at(0.056, 0.029), B.z + 0.07);
    body.position.set(...at(-0.03, 0.026), B.z + 0.05);
  };
  const basis = new THREE.Matrix4();
  const ax = new THREE.Vector3();
  const ay = new THREE.Vector3();
  const setSmall: SkipperRig['setSmall'] = (t, heading, air) => {
    const at = burrowAt(t, new THREE.Vector3());
    WAY.getTangentAt(clamp(t, 0, 1), _t).multiplyScalar(heading < 0 ? -1 : 1);
    const k = _t.x < 0 ? -1 : 1;
    ax.set(0, 0, -k);
    ay.set(-k * _t.y, k * _t.x, 0);
    small.root.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, _t));
    small.root.scale.setScalar(B.small);
    // the way runs through the middle of the fish
    small.root.position.copy(at).addScaledVector(ay, -0.02 * B.small);
    small.j.gulp.scale.setScalar(air ? 1 : 1e-3);
    small.j.dorsal.scale.y = 0.3;
    small.j.tail.rotation.y = Math.sin(t * 40) * 0.25;
    herd.pose(small);
    smallGrip.position.copy(at);
  };

  /* ---- the panel and the board share one drawing, the burrow has its own ---- */
  const W = 1320;
  const PH = 400;
  const BH = 780;
  const sheet = makeScreen(W, PH + BH + 20, 1, 1);
  sheet.mesh.geometry.dispose();
  const quad = (x: number, y: number, w: number, h: number, py: number, pw: number, ph: number): { pos: number[]; uv: number[] } => {
    const [x0, x1, y0, y1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
    const [u1, v1, v0] = [pw / sheet.w, 1 - py / sheet.h, 1 - (py + ph) / sheet.h];
    return { pos: [x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0], uv: [0, v0, u1, v0, u1, v1, 0, v0, u1, v1, 0, v1] };
  };
  const q1 = quad(P.x, P.y, P.w, P.h, 0, W, PH);
  const q2 = quad(D.x, D.y, D.w, D.h, PH + 20, D.w * 1000, BH);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...q1.pos, ...q2.pos], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([...q1.uv, ...q2.uv], 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 0, 1]).flat(), 3));
  sheet.mesh.geometry = g;
  sheet.mesh.position.z = face + 0.002;
  object.add(sheet.mesh);

  const drawPanel = (v: PanelView): void => {
    const { c } = sheet;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, PH);
    c.clip();
    c.fillStyle = S.back;
    c.fillRect(0, 0, W, PH);
    // left: the skin cut through, much enlarged, with the film of water that carries the oxygen in
    const w = 500;
    const wet = v.wet;
    const top = 214;
    c.fillStyle = '#dcebf2';
    c.fillRect(12, 12, w, top - 12);
    const film = Math.round(46 * wet);
    c.fillStyle = '#58b2e6';
    c.fillRect(12, top - film, w, film);
    c.fillStyle = '#a58d63';
    c.fillRect(12, top, w, 70);
    c.strokeStyle = 'rgba(60,45,25,0.5)';
    c.lineWidth = 3;
    for (let x = 12; x < 12 + w; x += w / 8) c.strokeRect(x, top, w / 8, 70);
    c.fillStyle = '#d9636a';
    c.fillRect(12, top + 70, w, PH - 12 - top - 70);
    text(c, 'air', 28, 44, 40, 90, S.ink, { weight: 700 });
    text(c, 'skin', 28, top + 36, 40, 110, '#ffffff', { weight: 700 });
    text(c, 'blood', 28, top + 122, 42, 130, '#ffffff', { weight: 700 });
    // the oxygen: many arrows through a wet skin, few through a dry one
    const n = wet > 0.7 ? 5 : wet > 0.4 ? 3 : 1;
    for (let i = 0; i < 5; i++) {
      const x = 172 + i * 74;
      c.fillStyle = '#1765b8';
      c.beginPath();
      c.arc(x, 84 + (i % 2) * 20, 13, 0, Math.PI * 2);
      c.fill();
      if (i >= n) continue;
      c.strokeStyle = '#0d3f78';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(x, 118 + (i % 2) * 20);
      c.lineTo(x, top + 92);
      c.stroke();
      c.fillStyle = '#0d3f78';
      c.beginPath();
      c.moveTo(x, top + 118);
      c.lineTo(x - 18, top + 86);
      c.lineTo(x + 18, top + 86);
      c.fill();
    }
    text(c, 'oxygen', 172 + 2 * 74, 42, 40, 200, '#0d3f78', { align: 'center', weight: 700 });
    // right: what the last part that was worked does
    const x = w + 44;
    if (v.last) {
      const card = cardOf(v.last);
      text(c, card.name, x, 58, 60, W - x - 24, S.lit, { title: true });
      block(c, card.says, x, 236, 270, { size: 54, max: W - x - 28, colour: S.paper });
    } else {
      text(c, 'Work each part', x, 58, 60, W - x - 24, S.paper, { title: true });
      block(c, 'Move the fins, the eyes and the gill cover of the big fish by hand.', x, 236, 270, { size: 54, max: W - x - 28, colour: S.soft });
    }
    c.restore();
    sheet.changed();
  };

  const drawBoard = (v: BoardView): void => {
    const { c } = sheet;
    c.save();
    c.translate(0, PH + 20);
    c.beginPath();
    c.rect(0, 0, W, BH);
    c.clip();
    c.fillStyle = '#30463a';
    c.fillRect(0, 0, W, BH);
    for (const k of KINDS) {
      const x = COLUMN(k);
      c.fillStyle = '#1b3229';
      c.fillRect(x - 8, 8, CARD.w + 16, 400);
      text(c, KIND_NAME[k], x + CARD.w / 2, 42, 54, CARD.w - 10, S.gold, { title: true, align: 'center' });
      text(c, KIND_SAYS[k], x + CARD.w / 2, 94, 40, CARD.w - 6, S.paper, { align: 'center' });
    }
    if (v.wrong) block(c, cardOf(v.wrong.id).why, 14, 482, 130, { size: 44, max: 1272, colour: S.red });
    else text(c, v.sorted === CARDS.length ? 'All six cards are in the right column' : 'Drag each card to its column', 14, 482, 46, 1270, v.sorted === CARDS.length ? S.lit : S.soft);
    const paint = (id: Find, p: CardPlace, lifted: boolean): void => {
      if (lifted) {
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.fillRect(p.x + 9, p.y + 11, CARD.w, CARD.h);
      }
      c.fillStyle = v.next === id && !lifted ? '#ffe9a6' : '#f7f2e2';
      c.beginPath();
      c.roundRect(p.x, p.y, CARD.w, CARD.h, 12);
      c.fill();
      line(c, cardOf(id).name, p.x + CARD.w / 2, p.y + CARD.h / 2 + 1, { size: 44, max: CARD.w - 18, align: 'center', weight: 700, colour: '#1f2a1c' });
    };
    for (const card of CARDS) {
      const p = v.at[card.id];
      const q = cardHome(card.id);
      if (!p) {
        c.strokeStyle = '#6f8f80';
        c.lineWidth = 4;
        c.setLineDash([12, 9]);
        c.strokeRect(q.x + 3, q.y + 3, CARD.w - 6, CARD.h - 6);
        c.setLineDash([]);
        text(c, 'not found yet', q.x + CARD.w / 2, q.y + CARD.h / 2, 40, CARD.w - 20, '#a9c4b7', { align: 'center' });
      } else if (v.held !== card.id) paint(card.id, p, false);
    }
    if (v.held && v.at[v.held]) paint(v.held, v.at[v.held]!, true);
    c.restore();
    sheet.changed();
  };

  const nest = makeScreen(960, 1050, N.w, N.h);
  nest.mesh.position.set(N.x, N.y, N.z);
  object.add(nest.mesh);
  const drawNest = (trips: number, pocket: number): void => {
    const { c, w, h } = nest;
    const k = w / N.w;
    const X = (u: number): number => w / 2 + u * k;
    const Y = (v: number): number => h / 2 - v * k;
    const ground = N.ground - 0.02;
    c.fillStyle = '#dcebf2';
    c.fillRect(0, 0, w, h);
    const earth = c.createLinearGradient(0, Y(ground), 0, h);
    earth.addColorStop(0, '#6b563d');
    earth.addColorStop(0.12, '#4a3d30');
    earth.addColorStop(1, '#2f2924');
    c.fillStyle = earth;
    c.fillRect(0, Y(ground), w, h);
    // the burrow, full of water
    c.strokeStyle = '#4f97b8';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 0.062 * k;
    c.beginPath();
    for (let i = 14; i <= 100; i++) {
      WAY.getPointAt(i / 100, _t);
      if (i === 14) c.moveTo(X(_t.x), Y(_t.y));
      else c.lineTo(X(_t.x), Y(_t.y));
    }
    c.stroke();
    c.fillStyle = '#dcebf2';
    c.fillRect(0, 0, w, Y(ground + 0.012));
    // the egg chamber: water below, the air pocket above, and the eggs on its roof
    c.save();
    c.beginPath();
    c.ellipse(X(EGGS.x), Y(EGGS.y), EGGS.rx * k, EGGS.ry * k, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#4f97b8';
    c.fillRect(0, 0, w, h);
    const roof = EGGS.y + EGGS.ry;
    const level = roof - 1.5 * EGGS.ry * pocket;
    c.fillStyle = '#e8f8ff';
    c.fillRect(0, Y(roof), w, (roof - level) * k);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, Y(level));
    c.lineTo(w, Y(level));
    c.stroke();
    c.restore();
    for (let i = 0; i < 30; i++) {
      const a = Math.PI * (0.12 + (0.76 * i) / 29);
      const d = i % 2 ? 0.93 : 0.82;
      c.fillStyle = i % 3 ? '#f2c14e' : '#e0a52f';
      c.beginPath();
      c.ellipse(X(EGGS.x + Math.cos(a) * EGGS.rx * d), Y(EGGS.y + Math.sin(a) * EGGS.ry * d), 8.5, 11, 0, 0, Math.PI * 2);
      c.fill();
    }
    text(c, 'eggs', X(EGGS.x), Y(roof + 0.024), 48, 240, '#ffd66b', { align: 'center', weight: 700 });
    text(c, 'Air for the eggs', 26, 44, 60, w - 52, S.ink, { title: true });
    text(c, `${trips} mouthful${trips === 1 ? '' : 's'}: ${oxygenIn(trips).toFixed(1)} cm³ of oxygen`, 26, 100, 48, w - 52, '#1d5f8f', { weight: 700 });
    text(c, `Used in an hour: ${NEST.use} cm³`, 26, h - 40, 48, w - 52, S.paper, { weight: 700 });
    // how much of an hour's oxygen has been brought
    const x0 = 26;
    const bw = w - 52;
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.fillRect(x0, h - 92, bw, 22);
    c.fillStyle = '#7fc4ff';
    c.fillRect(x0, h - 92, bw * Math.min(1, oxygenIn(trips) / NEST.use), 22);
    nest.changed();
  };

  const rig: SkipperRig = { root: object, fin, eyes, gill, body, small: smallGrip, board, setFish, setSmall, drawNest, drawBoard, drawPanel };
  setFish(IDLE_FISH);
  setSmall(0, 1, false);
  drawNest(0, 0.22);
  drawBoard(IDLE_BOARD);
  drawPanel(IDLE_PANEL);

  return {
    object,
    rig,
    shot: { position: [0, 1.75, 2.6], target: [0, 1.27, -0.35], fov: 40 },
    dispose() {
      ghosts.dispose();
      herd.dispose();
      partMat.dispose();
      sheet.dispose();
      nest.dispose();
    },
  };
}
export const IDLE_FISH = { x: SKIP.from, swing: 0, blink: 0, gill: 0, roll: 0, wet: 0.6 };
export const IDLE_BOARD: BoardView = { at: {}, held: null, next: null, wrong: null, sorted: 0 };
export const IDLE_PANEL: PanelView = { last: null, wet: 0.6 };
/** how far one stroke of the fins moves the fish, in metres */
export const STRIDE = (SKIP.to - SKIP.from) / STEPS;
