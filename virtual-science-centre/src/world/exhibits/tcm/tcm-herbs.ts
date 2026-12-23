// The herb counter: a dispensary's counter with, from left to right, a hand steelyard (dengzi) on a stand over two
// trays of herbs, a sheet of paper and the recipe slip, a clay pot on a charcoal stove with a palm-leaf
// fan, a jug of water and a thermometer, and a strainer over a bowl.
// The steelyard is drawn five times life size, so that a student can read its marks and take hold of the weight.
// Built around its own origin: the visitor stands on the +z side; the counter's back is at z = -0.73.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { canvasTex, glowTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { HERBS } from '../../../stations/data/tcm/tcm-herbs';
import { BODY, FONT } from '../../campus/base/signs';
import { grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';
import { ZH } from '../../tcm/signs';

/** height of the counter's top */
const T = 0.92;
/** the middle of the pan, below the hook on the beam */
const PAN_DROP = 0.24;
/** metres on the exhibit for each cm on the real steelyard */
const CM = 0.05;
/** where the cord holds the beam */
const CORD = { x: -0.8, y: T + 0.4, z: -0.4 };
const TRAY = { flowers: { x: -1.14, z: -0.13 }, berries: { x: -0.86, z: -0.13 } };
const STOVE = { x: 0.28, z: -0.36 };
const BOWL = { x: 1.1, z: -0.28 };
/** the strainer's rim */
const SIEVE_Y = T + 0.27;
const SCREEN = { x: 0.7, y: T + 0.33, z: -0.58, w: 0.46, h: 0.3 };

/** the things that move as one piece */
export type Prop = 'beam' | 'weight' | 'pan' | 'paper' | 'jug' | 'fan' | 'pot' | 'probe';
/** where a flower or a berry can be */
export type Place = 'tray' | 'hand' | 'pan' | 'paper' | 'pot' | 'sieve';
export type Herb = 'flowers' | 'berries';

/** Where each thing rests, and where it is held to do its work, in the exhibit's own frame. */
export const SPOT = {
  top: T,
  cord: CORD,
  tray: TRAY,
  paper: new THREE.Vector3(-0.5, T + 0.006, -0.17),
  pot: new THREE.Vector3(STOVE.x, T + 0.217, STOVE.z),
  jug: new THREE.Vector3(0.77, T, -0.2),
  fan: new THREE.Vector3(-0.075, T + 0.02, 0.0),
  probe: new THREE.Vector3(0.56, T + 0.012, -0.36),
  /** the pan over each half of the paper; the paper and the jug over the pot; the pot over the strainer */
  panTips: [new THREE.Vector3(-0.64, T + 0.17, -0.17), new THREE.Vector3(-0.47, T + 0.17, -0.17)],
  paperTips: new THREE.Vector3(STOVE.x - 0.12, T + 0.56, STOVE.z),
  jugTips: new THREE.Vector3(STOVE.x + 0.2, T + 0.47, STOVE.z),
  potTips: new THREE.Vector3(BOWL.x - 0.244, SIEVE_Y + 0.178, BOWL.z),
  /** the fan while it is worked, in front of the stove's door */
  fanWorks: new THREE.Vector3(STOVE.x - 0.25, T + 0.02, -0.06),
} as const;

/** What the thermometer's screen shows. */
export interface ScreenView {
  temperature: number;
  /** the line drawn so far: seconds of the experiment's clock, °C */
  curve: readonly (readonly [number, number])[];
  /** is there water for it to be in? */
  on: boolean;
}

export interface HerbRig {
  /** the exhibit's own frame: x to the visitor's right, y up */
  root: THREE.Object3D;
  grips: Record<'weight' | 'pan' | 'paper' | 'jug' | 'fan' | 'pot' | 'flowers' | 'berries', THREE.Object3D>;
  /** the views the station moves between, in the exhibit's own frame */
  views: Record<'weigh' | 'load' | 'boil' | 'strain', { position: [number, number, number]; target: [number, number, number]; fov: number }>;
  /** the moving herbs, steam and liquids are only there while an experiment is running */
  setLive(on: boolean): void;
  /** tilt in radians, positive with the pan's side (the left) down; the weight's distance from the cord in cm */
  setBeam(tilt: number, cm: number): void;
  /** where the pan hangs when it is on its hook, for the beam as it is now */
  hung(out: THREE.Vector3): THREE.Vector3;
  pose(what: Prop, at: THREE.Vector3, rx?: number, ry?: number, rz?: number): void;
  /** the hand that carries a pinch */
  hand: THREE.Vector3;
  /** send herb `i` somewhere; it flies there after `wait` seconds */
  send(herb: Herb, i: number, to: Place, wait?: number): void;
  /** the pot: kg of water in it, how much of it has been strained, how far its colour has come (0 to 1), how hard it boils (0 to 1) */
  setPot(water: number, strained: number, colour: number, boil: number): void;
  setGlow(glow: number): void;
  /** the streams from the jug and from the pot, on or off */
  setStreams(jug: boolean, pot: boolean): void;
  draw(view: ScreenView): void;
  step(dt: number): void;
  tags: Record<'weight' | 'flowers' | 'berries' | 'pan' | 'paper' | 'jug' | 'fan' | 'pot' | 'bowl' | 'sieve' | 'stove', THREE.Object3D>;
}

const WOOD = 0x5d2f1d;
const DARK = 0x3b1d13;
const BRASS = 0xd8ab4e;
const CLAY = 0xa8704a;
const CELADON = 0x9cbfa6;
const WHITE = 0xf2efe6;
const BLUE = 0x2f5487;
const CLEAR = new THREE.Color(0x7f9a9f);
const STRAW = new THREE.Color(0xbd9424);
const AMBER = new THREE.Color(0x8c5000);

/** the liquor's colour, for how much has come out of the herbs */
function liquor(share: number, out: THREE.Color): THREE.Color {
  return share < 0.4 ? out.copy(CLEAR).lerp(STRAW, share / 0.4) : out.copy(STRAW).lerp(AMBER, Math.min(1, (share - 0.4) / 0.55));
}

type Pt = [number, number];
const lathe = (pts: Pt[], seg: number): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** A piece in one colour, ready to be merged; `shade` darkens it by height. */
function piece(g: THREE.BufferGeometry, colour: number, shade?: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const out = tint(g.index ? g.toNonIndexed() : g, colour);
  out.deleteAttribute('uv');
  if (shade) {
    const p = out.attributes.position;
    const c = out.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const k = shade(p.getX(i), p.getY(i), p.getZ(i));
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
    }
  }
  return out;
}

/** A thin rod from one point to another. */
function rod(a: [number, number, number], b: [number, number, number], r: number, sides = 5): THREE.BufferGeometry {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/* ---------------- the pot ---------------- */
/** the pot's inside: its radius at a height above its base */
function potRadius(y: number): number {
  const pts: Pt[] = [[0.088, 0.012], [0.128, 0.05], [0.136, 0.09], [0.122, 0.135], [0.112, 0.18]];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][1]) return THREE.MathUtils.mapLinear(y, pts[i - 1][1], pts[i][1], pts[i - 1][0], pts[i][0]);
  return 0.112;
}
const potLevel = (water: number): number => 0.03 + (0.1 * water) / HERBS.water;
const SPOUT = new THREE.Vector3(0.212, 0.172, 0);
const JUG_SPOUT = new THREE.Vector3(-0.092, 0.172, 0);

function potParts(): THREE.BufferGeometry[] {
  const glaze = (_x: number, y: number) => 0.8 + 1.1 * y;
  const body = piece(lathe([[0, 0], [0.1, 0], [0.138, 0.042], [0.148, 0.09], [0.134, 0.138], [0.122, 0.17], [0.13, 0.186], [0.118, 0.188], [0.112, 0.178]], 20), CLAY, glaze);
  const inside = piece(lathe([[0.112, 0.178], [0.122, 0.135], [0.136, 0.09], [0.128, 0.05], [0.088, 0.012], [0, 0.012]], 20), 0x7d4f33);
  const band = piece(new THREE.TorusGeometry(0.149, 0.004, 4, 20).rotateX(Math.PI / 2).translate(0, 0.09, 0), 0x8d5a3a);
  // the hollow side handle, towards the visitor and to the left
  const h = new THREE.Vector3(-0.62, 0.3, 0.72).normalize();
  const from: [number, number, number] = [h.x * 0.13, 0.085, h.z * 0.13];
  const to: [number, number, number] = [h.x * 0.29, 0.085 + 0.05, h.z * 0.29];
  const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const handle = new THREE.CylinderGeometry(0.026, 0.021, d.length(), 10);
  handle.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  handle.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  const spout = new THREE.CylinderGeometry(0.017, 0.034, 0.12, 8, 1, true).rotateZ(-0.86).translate(0.166, 0.134, 0);
  return [body, inside, band, piece(handle, 0x9c6642), piece(spout, 0x9c6642)];
}

export function build(kit: ExhibitKit): Exhibit<HerbRig> {
  const object = new THREE.Group();

  /* ---------------- the counter ---------------- */
  const W = 2.9;
  const back = -0.73;
  const front = 0.03;
  const mid = (back + front) / 2;
  const D = front - back;
  kit.timber.box(W - 0.1, T - 0.11, D - 0.08, 0, 0.06 + (T - 0.11) / 2, mid, WOOD, 0, 'turn');
  kit.timber.box(W - 0.2, 0.06, D - 0.14, 0, 0.03, mid, DARK, 0, 'turn');
  kit.timber.add(place(roundedBox(W, 0.05, D, 0.014, 2), 0, T - 0.025, mid), 0x6a3822, 'turn');
  // brass round the edge of the top, and a brass line under it
  for (const [w, d, x, z] of [[W + 0.006, 0.006, 0, front + 0.001], [0.006, D, -W / 2 - 0.001, mid], [0.006, D, W / 2 + 0.001, mid]] as const) kit.steel.box(w, 0.024, d, x, T - 0.026, z, BRASS);
  // framed panels on the front
  const face = front - 0.04;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.56;
    kit.timber.box(0.5, 0.62, 0.012, x, 0.46, face + 0.004, DARK, 0, 'turn');
    if (i !== 2) kit.timber.add(place(roundedBox(0.42, 0.54, 0.02, 0.008, 1), x, 0.46, face + 0.008), 0x74402a, 'turn');
  }
  kit.plates.add(
    0.46,
    0.58,
    [0, 0.46, face + 0.0115],
    (c, w, h) => {
      c.fillStyle = '#c89a3c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#241713';
      c.fillRect(w * 0.025, w * 0.025, w * 0.95, h - w * 0.05);
      c.fillStyle = '#f1c860';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${w * 0.36}px ${ZH}`;
      c.fillText('中', w * 0.29, h * 0.36);
      c.fillText('药', w * 0.71, h * 0.36);
      c.font = `800 ${w * 0.115}px ${FONT}`;
      c.fillText('Chinese herbs', w / 2, h * 0.7);
      c.font = `600 ${w * 0.078}px ${BODY}`;
      c.fillText('weigh, boil and strain', w / 2, h * 0.84);
    },
    { px: 420 },
  );
  kit.colliders.push(boxCollider(0, 0.75, mid, W, 1.5, D));

  /* ---------------- the steelyard's stand ---------------- */
  kit.timber.add(place(roundedBox(0.34, 0.034, 0.17, 0.01, 1), CORD.x, T + 0.017, CORD.z - 0.12), DARK, 'turn');
  kit.timber.cyl(0.011, 0.015, 0.52, CORD.x, T + 0.03, CORD.z - 0.15, DARK, 10);
  kit.steel.add(place(new THREE.SphereGeometry(0.019, 10, 8), CORD.x, T + 0.555, CORD.z - 0.15), BRASS);
  kit.timber.beam([CORD.x, CORD.y + 0.11, CORD.z - 0.15], [CORD.x, CORD.y + 0.11, CORD.z + 0.008], 0.018, DARK);
  // a level line behind the beam, to judge it by
  kit.steel.box(0.56, 0.006, 0.006, CORD.x, CORD.y - 0.012, CORD.z - 0.13, BRASS);
  // a plain screen behind it, so that the beam and its marks stand out from the drawers
  kit.timber.add(place(roundedBox(0.98, 0.62, 0.024, 0.008, 1), CORD.x + 0.02, T + 0.31, -0.705), DARK, 'turn');
  kit.paint.box(0.92, 0.56, 0.008, CORD.x + 0.02, T + 0.312, -0.692, 0x2c4a44);
  // the cord, of red silk
  kit.paint.add(rod([CORD.x, CORD.y + 0.02, CORD.z], [CORD.x, CORD.y + 0.106, CORD.z], 0.0045, 6), 0xb3272d);
  kit.plates.add(
    0.32,
    0.05,
    [CORD.x, T + 0.045, CORD.z - 0.012],
    (c, w, h) => {
      c.fillStyle = '#e7d6a8';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#2b1a12';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `700 ${h * 0.66}px ${ZH}`;
      c.fillText('药秤', w * 0.03, h * 0.5);
      c.font = `700 ${h * 0.46}px ${BODY}`;
      c.fillText('hand steelyard, drawn', w * 0.27, h * 0.29, w * 0.7);
      c.fillText('five times life size', w * 0.27, h * 0.75, w * 0.7);
    },
    { rx: -0.7, px: 1100 },
  );

  /* ---------------- the two trays of herbs ---------------- */
  for (const [herb, words] of [['flowers', '菊花|flowers'], ['berries', '枸杞|wolfberries']] as const) {
    const { x, z } = TRAY[herb];
    kit.timber.box(0.24, 0.012, 0.2, x, T + 0.006, z, WOOD, 0, 'turn');
    for (const s of [-1, 1]) {
      kit.timber.box(0.24, 0.05, 0.012, x, T + 0.025, z + s * 0.1, 0x7a4a2c, 0, 'turn');
      kit.timber.box(0.012, 0.05, 0.2, x + s * 0.12, T + 0.025, z, 0x7a4a2c);
    }
    // the heap under the loose ones on top
    kit.paint.add(place(new THREE.SphereGeometry(0.1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), x, T + 0.01, z, 0, 0, 0, [0.98, 0.25, 0.8]), herb === 'flowers' ? 0xd9c27a : 0xa3261d);
    const [zh, en] = words.split('|');
    kit.plates.add(
      0.23,
      0.05,
      [x, T + 0.0255, z + 0.11],
      (c, w, h) => {
        c.fillStyle = '#f2e7cd';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#2a1a12';
        c.textBaseline = 'middle';
        c.textAlign = 'left';
        c.font = `700 ${h * 0.7}px ${ZH}`;
        c.fillText(zh, w * 0.03, h * 0.52);
        c.font = `700 ${h * 0.54}px ${BODY}`;
        c.fillText(en, w * 0.4, h * 0.54, w * 0.58);
      },
      { rx: -0.18, px: 900 },
    );
  }

  /* ---------------- the recipe slip on its board ---------------- */
  kit.timber.add(place(roundedBox(0.3, 0.37, 0.016, 0.006, 1), -0.13, T + 0.2, -0.62, -0.12), DARK);
  kit.timber.box(0.2, 0.02, 0.12, -0.13, T + 0.01, -0.63, DARK);
  kit.plates.add(
    0.27,
    0.34,
    [-0.13, T + 0.201, -0.6105],
    (c, w, h) => {
      c.fillStyle = '#fbf4e2';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#7d2f22';
      c.fillRect(0, 0, w, h * 0.2);
      c.fillStyle = '#ffffff';
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.font = `700 ${h * 0.12}px ${ZH}`;
      c.fillText('茶方', w * 0.06, h * 0.1);
      c.font = `800 ${h * 0.078}px ${FONT}`;
      c.fillText('Tea recipe', w * 0.4, h * 0.106, w * 0.55);
      HERBS.slip.forEach((line, i) => {
        const y = h * (0.35 + i * 0.27);
        c.fillStyle = '#241a14';
        c.font = `700 ${h * 0.125}px ${ZH}`;
        c.fillText(line.zh, w * 0.06, y);
        c.textAlign = 'right';
        c.font = `800 ${h * 0.12}px ${FONT}`;
        c.fillText(`${line.grams} g`, w * 0.94, y);
        c.textAlign = 'left';
        c.fillStyle = '#5a3a26';
        c.font = `700 ${h * 0.066}px ${BODY}`;
        c.fillText(line.name, w * 0.06, y + h * 0.105, w * 0.86);
        c.fillStyle = '#d9c9a4';
        c.fillRect(w * 0.06, y + h * 0.155, w * 0.88, h * 0.006);
      });
      c.fillStyle = '#5a3a26';
      c.font = `700 ${h * 0.06}px ${BODY}`;
      c.fillText('An everyday tea', w * 0.06, h * 0.9);
      c.strokeStyle = '#b3272d';
      c.lineWidth = h * 0.012;
      c.strokeRect(w * 0.76, h * 0.83, h * 0.12, h * 0.12);
      c.fillStyle = '#b3272d';
      c.textAlign = 'center';
      c.font = `700 ${h * 0.085}px ${ZH}`;
      c.fillText('药', w * 0.76 + h * 0.06, h * 0.892);
    },
    { rx: -0.12, px: 760 },
  );

  /* ---------------- the stove, the pot's lid, the bowl and the strainer on its stand ---------------- */
  kit.stone.box(0.42, 0.02, 0.4, STOVE.x, T + 0.01, STOVE.z, 0x6d6a66);
  const S = T + 0.02;
  kit.paint.add(place(lathe([[0, 0], [0.118, 0], [0.126, 0.014], [0.15, 0.12], [0.158, 0.165], [0.158, 0.185], [0.136, 0.185], [0.12, 0.13], [0, 0.12]], 22), STOVE.x, S, STOVE.z), 0xb5623f);
  kit.paint.add(place(new THREE.TorusGeometry(0.148, 0.005, 5, 22), STOVE.x, S + 0.105, STOVE.z, Math.PI / 2), 0x9a4f31);
  // three lugs that hold the pot up, so the hot gases can come past it
  for (let i = 0; i < 3; i++) kit.paint.box(0.034, 0.03, 0.03, STOVE.x + Math.sin(i * 2.094 + 0.5) * 0.128, S + 0.186, STOVE.z + Math.cos(i * 2.094 + 0.5) * 0.128, 0x9a4f31, i * 2.094 + 0.5);
  // the door the fan blows into
  kit.paint.add(place(roundedBox(0.13, 0.085, 0.05, 0.02, 2), STOVE.x, S + 0.056, STOVE.z + 0.124), 0x9a4f31);
  kit.paint.box(0.098, 0.058, 0.01, STOVE.x, S + 0.054, STOVE.z + 0.147, 0x1d100b);
  // the lid, taken off so that the water can be seen
  kit.paint.add(place(lathe([[0, 0], [0.112, 0.002], [0.12, 0.012], [0.09, 0.03], [0.03, 0.043], [0.018, 0.05], [0.024, 0.062], [0.018, 0.072], [0, 0.075]], 18), 0.53, T, -0.1), CLAY);

  kit.paint.add(place(lathe([[0, 0.012], [0.05, 0.012], [0.055, 0], [0.064, 0], [0.062, 0.018], [0.11, 0.05], [0.132, 0.092], [0.128, 0.095], [0.104, 0.054], [0.06, 0.026], [0, 0.022]], 24), BOWL.x, T, BOWL.z), WHITE);
  kit.paint.add(place(new THREE.TorusGeometry(0.1305, 0.0035, 5, 26), BOWL.x, T + 0.0935, BOWL.z, Math.PI / 2), BLUE);
  kit.paint.add(place(new THREE.TorusGeometry(0.1, 0.003, 5, 26), BOWL.x, T + 0.043, BOWL.z, Math.PI / 2), BLUE);
  kit.timber.box(0.3, 0.02, 0.1, BOWL.x, T + 0.01, BOWL.z - 0.24, DARK, 0, 'turn');
  for (const s of [-1, 1]) {
    kit.timber.cyl(0.009, 0.011, SIEVE_Y - T, BOWL.x + s * 0.1, T, BOWL.z - 0.22, DARK, 8);
    kit.timber.beam([BOWL.x + s * 0.1, SIEVE_Y - 0.004, BOWL.z - 0.225], [BOWL.x + s * 0.1, SIEVE_Y - 0.004, BOWL.z - 0.03], 0.012, DARK);
  }
  // the strainer: a rim and a round basket of split bamboo
  const R = 0.108;
  kit.timber.add(place(new THREE.TorusGeometry(R, 0.007, 6, 28), BOWL.x, SIEVE_Y, BOWL.z, Math.PI / 2), 0xd3ad6c);
  const at = (a: number, t: number): [number, number, number] => [BOWL.x + Math.cos(a) * R * Math.cos(t), SIEVE_Y - Math.sin(t) * 0.075, BOWL.z + Math.sin(a) * R * Math.cos(t)];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    for (let k = 0; k < 3; k++) kit.timber.beam(at(a, k * 0.5), at(a, (k + 1) * 0.5), 0.0032, 0xc79f5e);
  }
  for (const t of [0.35, 0.7, 1.05]) kit.timber.add(place(new THREE.TorusGeometry(R * Math.cos(t), 0.0018, 3, 20), BOWL.x, SIEVE_Y - Math.sin(t) * 0.075, BOWL.z, Math.PI / 2), 0xb98f50);

  /* ---------------- the thermometer's stand ---------------- */
  kit.paint.add(place(roundedBox(SCREEN.w + 0.04, SCREEN.h + 0.04, 0.03, 0.012, 1), SCREEN.x, SCREEN.y, SCREEN.z - 0.018, -0.14), 0x20262c);
  kit.steel.box(0.03, SCREEN.y - T - 0.1, 0.02, SCREEN.x, T + (SCREEN.y - T - 0.1) / 2, SCREEN.z - 0.03, 0x8b929b);
  kit.paint.add(place(roundedBox(0.24, 0.018, 0.12, 0.008, 1), SCREEN.x, T + 0.009, SCREEN.z - 0.02), 0x20262c);

  /* ================ what moves ================ */
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.82, side: THREE.DoubleSide });
  const v = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s3 = new THREE.Vector3();
  const col = new THREE.Color();

  /* ---- each thing is one piece of a batch: all the matte ones are one draw call, all the brass another ---- */
  const shapes: Record<Prop, { of: 'matte' | 'metal'; parts: THREE.BufferGeometry[] }> = {
    beam: {
      of: 'matte',
      parts: [
        piece(roundedBox(0.6, 0.05, 0.018, 0.006, 1).translate(0.03, 0, 0), 0xeadfc2),
        piece(new THREE.BoxGeometry(0.014, 0.056, 0.024).translate(-0.274, 0, 0), 0xb98a3a),
        piece(new THREE.BoxGeometry(0.014, 0.056, 0.024).translate(0.334, 0, 0), 0xb98a3a),
        piece(new THREE.TorusGeometry(0.011, 0.003, 5, 12).translate(0, 0.031, 0), 0xb98a3a),
        piece(new THREE.TorusGeometry(0.009, 0.0025, 5, 10).translate(-HERBS.panArm * CM, -0.031, 0), 0xb98a3a),
      ],
    },
    weight: {
      of: 'metal',
      parts: [
        // a loop of thread over the beam, and the brass weight hanging from it
        piece(rod([0, 0.03, 0.0135], [0, -0.075, 0.0135], 0.0026), 0x8a2026),
        piece(rod([0, 0.03, -0.0135], [0, -0.075, -0.0135], 0.0026), 0x8a2026),
        piece(rod([0, 0.03, -0.0135], [0, 0.03, 0.0135], 0.0026), 0x8a2026),
        piece(lathe([[0, -0.168], [0.03, -0.168], [0.034, -0.162], [0.031, -0.12], [0.026, -0.1], [0.012, -0.094], [0.01, -0.086], [0.016, -0.078], [0.012, -0.068], [0, -0.066]], 16), 0xe0b04c),
      ],
    },
    pan: {
      of: 'metal',
      parts: [
        piece(lathe([[0, -0.004], [0.06, -0.001], [0.1, 0.012], [0.122, 0.032], [0.127, 0.032], [0.127, 0.029], [0.104, 0.007], [0.062, -0.007], [0, -0.01]], 24), 0xd9a848),
        ...[0.5, 2.6, 4.7].map((a) => piece(rod([Math.cos(a) * 0.124, 0.031, Math.sin(a) * 0.124], [0, PAN_DROP, 0], 0.0022, 4), 0x8a2026)),
      ],
    },
    paper: { of: 'matte', parts: [paperSheet()] },
    jug: {
      of: 'matte',
      parts: [
        piece(lathe([[0, 0], [0.052, 0], [0.066, 0.03], [0.074, 0.075], [0.062, 0.125], [0.05, 0.155], [0.058, 0.182], [0.053, 0.182], [0.045, 0.155], [0.056, 0.12], [0.066, 0.075], [0.05, 0.02], [0, 0.012]], 18), CELADON, (_x, y) => 0.82 + y),
        piece(new THREE.TorusGeometry(0.05, 0.008, 6, 14, Math.PI * 1.15).rotateZ(-Math.PI * 0.57).translate(0.062, 0.1, 0), 0x86ab92),
        piece(new THREE.ConeGeometry(0.026, 0.05, 8, 1, true).rotateZ(-2.15).translate(-0.068, 0.166, 0), CELADON),
      ],
    },
    fan: { of: 'matte', parts: fanParts() },
    pot: { of: 'matte', parts: potParts() },
    probe: {
      of: 'metal',
      parts: [piece(rod([0, 0, 0], [0, 0.26, 0], 0.0045, 7), 0xc9d0d6), piece(new THREE.CylinderGeometry(0.013, 0.011, 0.07, 10).translate(0, 0.28, 0), 0x2b3037), piece(new THREE.SphereGeometry(0.013, 8, 5).translate(0, 0.315, 0), 0xc8372d)],
    },
  };
  const batches = { matte: null as THREE.BatchedMesh | null, metal: null as THREE.BatchedMesh | null };
  const slot = {} as Record<Prop, { batch: THREE.BatchedMesh; id: number }>;
  for (const of of ['matte', 'metal'] as const) {
    const mine = (Object.keys(shapes) as Prop[]).filter((k) => shapes[k].of === of);
    const geos = mine.map((k) => merge(shapes[k].parts));
    const mesh = new THREE.BatchedMesh(mine.length, geos.reduce((n, g) => n + g.attributes.position.count, 0), 0, of === 'matte' ? matte : metal);
    mine.forEach((k, i) => (slot[k] = { batch: mesh, id: mesh.addInstance(mesh.addGeometry(geos[i])) }));
    for (const g of geos) g.dispose();
    mesh.frustumCulled = false;
    mesh.perObjectFrustumCulled = false;
    mesh.sortObjects = false;
    mesh.receiveShadow = true;
    batches[of] = mesh;
    object.add(mesh);
  }
  for (const k of Object.keys(shapes) as Prop[]) for (const g of shapes[k].parts) g.dispose();

  /* ---- a node for each: its place, with the unseen box a hand takes hold of ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const nodes = {} as Record<Prop, THREE.Object3D>;
  for (const k of Object.keys(shapes) as Prop[]) {
    nodes[k] = new THREE.Object3D();
    object.add(nodes[k]);
  }
  const hold = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = grip(unseen, w, h, d, x, y, z);
    parent.add(g);
    return g;
  };
  const grips: HerbRig['grips'] = {
    weight: hold(nodes.weight, 0.15, 0.2, 0.09, 0, -0.08, 0),
    pan: hold(nodes.pan, 0.27, 0.13, 0.27, 0, 0.04, 0),
    paper: hold(nodes.paper, 0.34, 0.06, 0.28, 0, 0.02, 0),
    jug: hold(nodes.jug, 0.2, 0.21, 0.15, 0, 0.1, 0),
    fan: hold(nodes.fan, 0.26, 0.32, 0.05, 0, 0.16, 0),
    pot: hold(nodes.pot, 0.34, 0.2, 0.3, 0, 0.1, 0.03),
    flowers: hold(object, 0.25, 0.08, 0.22, TRAY.flowers.x, T + 0.04, TRAY.flowers.z),
    berries: hold(object, 0.25, 0.08, 0.22, TRAY.berries.x, T + 0.04, TRAY.berries.z),
  };

  /* ---- the marks on the beam: 0 under the cord, then every half centimetre out to 5 ---- */
  const markMap = canvasTex(1216, 92, (c, w, h) => {
    const x = (cm: number) => (0.27 / 0.6) * w + ((cm * CM) / 0.6) * w;
    c.fillStyle = '#efe5c9';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a1a12';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    for (let i = 0; i <= HERBS.maxArm / HERBS.notch; i++) {
      const cm = i * HERBS.notch;
      const whole = i % 2 === 0;
      c.fillRect(x(cm) - 2.5, 0, 5, h * (whole ? 0.36 : 0.24));
      if (whole) {
        c.font = `800 ${h * 0.56}px ${FONT}`;
        c.fillText(String(cm), x(cm), h * 0.7);
      }
    }
    c.font = `700 ${h * 0.44}px ${BODY}`;
    c.fillText('cm', x(5.62), h * 0.68);
    // the pan's side: how far its hook is from the cord
    const [a, b] = [x(-HERBS.panArm), x(0)];
    c.strokeStyle = '#8a2026';
    c.fillStyle = '#8a2026';
    c.lineWidth = 4;
    c.font = `800 ${h * 0.56}px ${FONT}`;
    c.fillText(`${HERBS.panArm.toFixed(1)} cm`, (a + b) / 2, h * 0.52);
    for (const [p, s] of [[a + 4, 1], [b - 16, -1]] as const) {
      c.beginPath();
      c.moveTo(p, h / 2);
      c.lineTo(p + s * 22, h * 0.3);
      c.lineTo(p + s * 22, h * 0.7);
      c.fill();
      c.beginPath();
      c.moveTo(p + s * 10, h / 2);
      c.lineTo((a + b) / 2 - s * 82, h / 2);
      c.stroke();
    }
  });
  const markMat = new THREE.MeshStandardMaterial({ map: markMap, roughness: 0.6 });
  const marks = new THREE.Mesh(new THREE.PlaneGeometry(0.59, 0.042).translate(0.03, 0, 0.0096), markMat);
  marks.receiveShadow = true;
  nodes.beam.add(marks);

  /* ---- the charcoal: its colour is how hot it is ---- */
  const coalMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const coals: THREE.BufferGeometry[] = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 9; i++) coals.push(piece(place(new THREE.IcosahedronGeometry(0.011 + rnd() * 0.005, 0), STOVE.x - 0.04 + (i % 5) * 0.02, S + 0.036 + (i > 4 ? 0.016 : 0), STOVE.z + 0.149, rnd() * 3, rnd() * 3), 0xffffff, () => 0.55 + rnd() * 0.45));
  coals.push(piece(place(new THREE.RingGeometry(0.03, 0.134, 20, 1).rotateX(-Math.PI / 2), STOVE.x, S + 0.172, STOVE.z), 0xffffff, () => 0.5 + rnd() * 0.3));
  const coalGeo = merge(coals);
  for (const g of coals) g.dispose();
  const coal = new THREE.Mesh(coalGeo, coalMat);
  object.add(coal);

  /* ---- soft shadows under the things on the counter ---- */
  const under = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadeMap = glowTex(64, [[0, 'rgba(0,0,0,1)'], [0.45, 'rgba(0,0,0,0.75)'], [1, 'rgba(0,0,0,0)']]);
  const shadeMat = new THREE.MeshBasicMaterial({ map: shadeMap, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false });
  const shadeSpots: [number, number, number, number][] = [
    [TRAY.flowers.x, TRAY.flowers.z, 0.38, 0.34],
    [TRAY.berries.x, TRAY.berries.z, 0.38, 0.34],
    [CORD.x, CORD.z - 0.12, 0.5, 0.3],
    [-0.13, -0.6, 0.36, 0.2],
    [STOVE.x, STOVE.z, 0.62, 0.6],
    [0.53, -0.1, 0.3, 0.3],
    [BOWL.x, BOWL.z, 0.3, 0.3],
    [SCREEN.x, SCREEN.z, 0.42, 0.24],
  ];
  const shade = new THREE.InstancedMesh(under, shadeMat, shadeSpots.length + 3);
  shade.frustumCulled = false;
  shade.renderOrder = 1;
  shadeSpots.forEach(([x, z, w, d], i) => shade.setMatrixAt(i, m4.makeScale(w, 1, d).setPosition(x, T + 0.002, z)));
  const shadowOf = (i: number, k: Prop, w: number, d: number, dz = 0) => {
    const up = THREE.MathUtils.clamp(1 - (nodes[k].position.y - T) / 0.4, 0, 1);
    shade.setMatrixAt(shadeSpots.length + i, m4.makeScale(w * up + 1e-6, 1, d * up + 1e-6).setPosition(nodes[k].position.x, T + 0.003, nodes[k].position.z + dz));
  };
  object.add(shade);

  /* ---- the thermometer's screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 644;
  canvas.height = 420;
  const g = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMat);
  screen.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
  screen.rotation.x = -0.14;
  object.add(screen);
  const draw = (view: ScreenView) => {
    const w = canvas.width;
    const h = canvas.height;
    g.fillStyle = '#0e1a22';
    g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#9fb6c4';
    g.font = `700 34px ${BODY}`;
    g.fillText('Water', 26, 44);
    g.fillStyle = view.on ? (view.temperature >= HERBS.boil ? '#ffb14a' : '#ffffff') : '#5d7482';
    g.font = `800 128px ${FONT}`;
    g.textAlign = 'right';
    g.fillText(view.on ? `${Math.floor(view.temperature + 1e-6)} °C` : '-- °C', w - 24, 78);
    // temperature against time: a slope, then a flat line however hard the fire is fanned
    const [x0, x1, y0, y1] = [92, w - 26, h - 44, 172];
    const y = (t: number) => y0 - ((t - 20) / 90) * (y0 - y1);
    g.strokeStyle = 'rgba(159,182,196,0.35)';
    g.lineWidth = 2;
    g.fillStyle = '#9fb6c4';
    g.font = `700 28px ${BODY}`;
    for (const t of [30, 100]) {
      g.beginPath();
      g.moveTo(x0, y(t));
      g.lineTo(x1, y(t));
      g.stroke();
      g.fillText(String(t), x0 - 12, y(t) + 1);
    }
    g.strokeStyle = '#9fb6c4';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x0, y1 - 14);
    g.lineTo(x0, y0);
    g.lineTo(x1, y0);
    g.stroke();
    g.fillText('time', x1, y0 + 24);
    if (view.curve.length > 1) {
      const last = Math.max(180, view.curve[view.curve.length - 1][0]);
      g.strokeStyle = '#ff8a3c';
      g.lineWidth = 7;
      g.lineJoin = 'round';
      g.beginPath();
      view.curve.forEach(([s, t], i) => g[i ? 'lineTo' : 'moveTo'](x0 + 4 + (s / last) * (x1 - x0 - 8), y(t)));
      g.stroke();
    }
    screenMap.needsUpdate = true;
  };

  /* ---- the herbs: every flower and berry is its own piece, in the trays, the hand, the pan and so on ---- */
  const flower = (() => {
    const parts = [piece(new THREE.SphereGeometry(0.0085, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.004, 0), 0xd99a1e)];
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < (ring ? 5 : 8); i++) {
        const petal = new THREE.BufferGeometry();
        const [r0, r1, w, y0, y1] = ring ? [0.004, 0.016, 0.0048, 0.004, 0.011] : [0.006, 0.0225, 0.0062, 0.002, 0.0035];
        petal.setAttribute('position', new THREE.Float32BufferAttribute([r0, y0, -w * 0.4, r0, y0, w * 0.4, r1, y1, w, r0, y0, -w * 0.4, r1, y1, w, r1, y1, -w], 3));
        petal.computeVertexNormals();
        petal.rotateY(ring ? 0.4 + i * ((Math.PI * 2) / 5) : i * (Math.PI / 4));
        parts.push(piece(petal, ring ? 0xf3e3a0 : 0xf4ecca));
      }
    const out = merge(parts);
    for (const p of parts) p.dispose();
    return out;
  })();
  const berry = (() => {
    const p = piece(new THREE.SphereGeometry(0.0062, 5, 3).scale(1.65, 0.85, 0.9), 0xc02a1c);
    return p;
  })();
  const herbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
  const PINCH = { flowers: 6, berries: 8 };
  /** loose ones that stay on top of the heap in the tray */
  const LOOSE = { flowers: 24, berries: 40 };
  interface Bit {
    where: Place;
    from: THREE.Vector3;
    now: THREE.Vector3;
    turn: THREE.Quaternion;
    size: number;
    wait: number;
    t: number;
  }
  const herbs = {} as Record<Herb, { mesh: THREE.InstancedMesh; bits: Bit[] }>;
  for (const herb of ['flowers', 'berries'] as const) {
    const count = PINCH[herb] * HERBS.maxPinches;
    const mesh = new THREE.InstancedMesh(herb === 'flowers' ? flower : berry, herbMat, LOOSE[herb] + count);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    const home = TRAY[herb];
    for (let i = 0; i < LOOSE[herb]; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt((i + 0.4) / LOOSE[herb]);
      const [x, z] = [Math.cos(a) * r * 0.096, Math.sin(a) * r * 0.076];
      e.set((rnd() - 0.5) * 0.7 + z * 5, rnd() * 6, (rnd() - 0.5) * 0.7 - x * 5);
      mesh.setMatrixAt(i, m4.compose(v.set(home.x + x, T + 0.012 + 0.027 * Math.sqrt(1 - 0.9 * r * r), home.z + z), q.setFromEuler(e), s3.setScalar(0.92 + rnd() * 0.22)));
    }
    mesh.count = LOOSE[herb];
    object.add(mesh);
    herbs[herb] = {
      mesh,
      bits: Array.from({ length: count }, () => ({
        where: 'tray' as Place,
        from: new THREE.Vector3(home.x, T + 0.03, home.z),
        now: new THREE.Vector3(home.x, T + 0.03, home.z),
        turn: new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.9, rnd() * 6, (rnd() - 0.5) * 0.9)),
        size: 0.92 + rnd() * 0.2,
        wait: 0,
        t: 1,
      })),
    };
  }
  const hand = new THREE.Vector3();
  let water = 0;
  let strained = 0;
  let share = 0;
  let boil = 0;
  let clock = 0;
  /** where in the pan, the paper, the pot … a herb belongs: a loose heap, with no two in one place */
  const spot = (herb: Herb, i: number, where: Place, out: THREE.Vector3): THREE.Vector3 => {
    const big = herb === 'flowers';
    const a = i * 2.39996 + (big ? 0 : 1);
    const heap = (r: number, layer: number, rise: number) => {
      const k = Math.sqrt(((i % layer) + 0.5) / layer);
      const f = Math.floor(i / layer);
      return out.set(Math.cos(a) * r * k * (1 - f * 0.12), 0.004 + f * rise + (1 - k) * rise * 0.8, Math.sin(a) * r * k * (1 - f * 0.12));
    };
    switch (where) {
      case 'tray':
        return out.set(TRAY[herb].x + Math.cos(a) * 0.05, T + 0.02, TRAY[herb].z + Math.sin(a) * 0.05);
      case 'hand':
        return heap(big ? 0.03 : 0.02, big ? 4 : 5, 0.012).add(hand);
      case 'pan':
        return heap(0.092, big ? 14 : 30, big ? 0.013 : 0.008).applyMatrix4(nodes.pan.matrix);
      case 'paper':
        heap(0.07, big ? 9 : 24, big ? 0.013 : 0.008).x += big ? -0.082 : 0.082;
        return out.applyMatrix4(nodes.paper.matrix);
      case 'pot': {
        const level = potLevel(water * (1 - strained));
        // most of them sink; the rest float, and dance when it boils
        const floats = i % 3 === 0;
        const r = (potRadius(level) - 0.026) * Math.sqrt(((i * 7) % 24) / 24);
        const drift = a + clock * (0.12 + boil * 0.9) * (i % 2 ? 1 : -1);
        out.set(Math.cos(drift) * r, water > 0 ? level + (floats ? 0.002 : -0.022) + Math.sin(clock * 9 + i * 2) * 0.004 * boil : 0.016 + (i % 4) * 0.004, Math.sin(drift) * r);
        return out.applyMatrix4(nodes.pot.matrix);
      }
      case 'sieve': {
        const n = big ? i : i + 9;
        const k = Math.sqrt(((n * 5) % 26) / 26) * 0.82;
        return out.set(BOWL.x + Math.cos(a) * R * k * 0.9, SIEVE_Y - 0.07 * Math.sqrt(1 - k * k) + 0.012 + (n % 3) * 0.009, BOWL.z + Math.sin(a) * R * k * 0.9);
      }
    }
  };
  const FLY = 0.38;

  /* ---- liquids, bubbles and steam: made for an experiment ---- */
  interface Live {
    wet: THREE.InstancedMesh;
    wetMat: THREE.MeshStandardMaterial;
    steam: THREE.Points;
    puff: THREE.Texture;
    seeds: Float32Array;
  }
  const [POT, FILTRATE, FROM_JUG, FROM_POT, DRIP, BUBBLE] = [0, 1, 2, 3, 4, 8];
  const BUBBLES = 14;
  const PUFFS = 44;
  let live: Live | null = null;
  let jugRuns = false;
  let potRuns = false;
  let ran = 0;
  const wetPiece = (i: number, x: number, y: number, z: number, r: number, h: number) => live!.wet.setMatrixAt(i, m4.makeScale(Math.max(r, 1e-6), Math.max(h, 1e-6), Math.max(r, 1e-6)).setPosition(x, y, z));

  const stepLive = (dt: number) => {
    if (!live) return;
    clock += dt;
    for (const herb of ['flowers', 'berries'] as const) {
      const { mesh, bits } = herbs[herb];
      // only the ones that have left the tray are drawn
      let drawn = 0;
      bits.forEach((b, i) => {
        if (b.where !== 'tray' || b.t < 1) drawn = i + 1;
        spot(herb, i, b.where, v);
        if (b.wait > 0) {
          b.wait -= dt;
          v.copy(b.now);
        } else if (b.t < 1) {
          b.t = Math.min(1, b.t + dt / FLY);
          const k = b.t * b.t * (3 - 2 * b.t);
          v.lerpVectors(b.from, v, k);
          v.y += Math.sin(Math.PI * b.t) * 0.05;
        }
        b.now.copy(v);
        const size = b.where === 'tray' ? 1 - b.t : 1;
        mesh.setMatrixAt(LOOSE[herb] + i, m4.compose(v, b.turn, s3.setScalar(Math.max(1e-6, size * b.size))));
      });
      mesh.count = LOOSE[herb] + drawn;
      mesh.instanceMatrix.needsUpdate = true;
    }

    /* the liquids */
    liquor(share, col);
    const wet = live.wet;
    const left = water * (1 - strained);
    const level = potLevel(left);
    const lean = Math.abs(nodes.pot.rotation.z);
    if (left > 0.004) {
      v.set(0, level, 0).applyMatrix4(nodes.pot.matrix);
      wetPiece(POT, v.x, v.y, v.z, potRadius(level) * Math.max(0, 1 - 1.5 * lean) - 0.001, 0.003);
    } else wetPiece(POT, 0, 0, 0, 0, 0);
    // the bowl fills with what has run through
    const depth = 0.052 * Math.cbrt(strained);
    if (strained > 0.01) wetPiece(FILTRATE, BOWL.x, T + 0.024 + depth, BOWL.z, 0.062 + 0.056 * Math.min(1, depth / 0.05), 0.003);
    else wetPiece(FILTRATE, 0, 0, 0, 0, 0);
    const run = (i: number, spout: THREE.Vector3, prop: Prop, on: boolean, bottom: number, r: number) => {
      if (!on) return wetPiece(i, 0, 0, 0, 0, 0);
      v.copy(spout).applyMatrix4(nodes[prop].matrix);
      wetPiece(i, v.x, (v.y + bottom) / 2, v.z, r, v.y - bottom);
    };
    v2.set(0, level, 0).applyMatrix4(nodes.pot.matrix);
    run(FROM_JUG, JUG_SPOUT, 'jug', jugRuns, v2.y, 0.007);
    run(FROM_POT, SPOUT, 'pot', potRuns, SIEVE_Y - 0.05, 0.008);
    // what comes through the strainer: a few thin threads, for a moment after the pot stops too
    ran = potRuns ? 0.7 : Math.max(0, ran - dt);
    for (let i = 0; i < BUBBLE - DRIP; i++) {
      if (ran > 0) {
        const a = i * 1.9 + 0.5;
        const top = SIEVE_Y - 0.068;
        const end = T + 0.026 + depth;
        wetPiece(DRIP + i, BOWL.x + Math.cos(a) * 0.032, (top + end) / 2, BOWL.z + Math.sin(a) * 0.032, 0.0032 + 0.0014 * Math.sin(clock * 20 + i), top - end);
      } else wetPiece(DRIP + i, 0, 0, 0, 0, 0);
    }
    for (let i = 0; i < DRIP + (BUBBLE - DRIP); i++) wet.setColorAt(i, i === FROM_JUG ? s3Colour(CLEAR) : col);
    col.lerp(s3Colour(CLEAR), 0.35).multiplyScalar(1.12);
    for (let i = 0; i < BUBBLES; i++) {
      const life = (clock * (1.6 + (i % 4) * 0.35) + i * 0.37) % 1;
      const a = i * 2.4 + Math.floor(clock * (1.6 + (i % 4) * 0.35) + i * 0.37) * 1.7;
      const r = (potRadius(level) - 0.02) * Math.sqrt(((i * 5) % BUBBLES) / BUBBLES);
      const big = i / BUBBLES < boil && left > 0.004 ? (0.005 + 0.011 * boil) * Math.sin(Math.PI * life) : 0;
      wetPiece(BUBBLE + i, nodes.pot.position.x + Math.cos(a) * r, nodes.pot.position.y + level + 0.003, nodes.pot.position.z + Math.sin(a) * r, big, big * 0.7);
      wet.setColorAt(BUBBLE + i, col);
    }
    wet.count = boil > 0 ? BUBBLE + BUBBLES : BUBBLE;
    wet.instanceMatrix.needsUpdate = true;
    if (wet.instanceColor) wet.instanceColor.needsUpdate = true;

    /* the steam: the harder it boils, the more there is and the faster it rises */
    const p = live.steam.geometry.attributes.position as THREE.BufferAttribute;
    const c = live.steam.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < PUFFS; i++) {
      live.seeds[i] = (live.seeds[i] + dt * (0.35 + 0.5 * boil)) % 1;
      const t = live.seeds[i];
      const a = i * 2.4;
      const r = 0.05 + 0.08 * t;
      p.setXYZ(i, nodes.pot.position.x + Math.cos(a) * r * (0.4 + ((i * 5) % 7) / 9) + Math.sin(clock * 1.3 + i) * 0.03 * t, nodes.pot.position.y + 0.15 + t * (0.26 + 0.34 * boil), nodes.pot.position.z + Math.sin(a) * r * 0.8);
      const on = i / PUFFS < 0.12 + boil * 0.9 && boil > 0.01 ? 1 : 0;
      c.setXYZW(i, 1, 1, 1, on * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (0.18 + 0.3 * boil));
    }
    p.needsUpdate = true;
    c.needsUpdate = true;
  };
  const plain = new THREE.Color();
  const s3Colour = (c: THREE.Color): THREE.Color => plain.copy(c);

  /* ---------------- the rig ---------------- */
  let tilt = 0;
  const pose = (k: Prop, at3: THREE.Vector3, rx = 0, ry = 0, rz = 0) => {
    const n = nodes[k];
    n.position.copy(at3);
    n.rotation.set(rx, ry, rz);
    n.updateMatrix();
    slot[k].batch.setMatrixAt(slot[k].id, n.matrix);
    if (k === 'paper' || k === 'jug' || k === 'fan') {
      shadowOf(0, 'paper', 0.42, 0.34);
      shadowOf(1, 'jug', 0.24, 0.22);
      shadowOf(2, 'fan', 0.3, 0.42, -0.18);
      shade.instanceMatrix.needsUpdate = true;
    }
  };
  const tag = (x: number, y: number, z: number, parent: THREE.Object3D = object) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const rig: HerbRig = {
    root: object,
    grips,
    hand,
    views: {
      weigh: { position: [-0.76, T + 0.86, 1.22], target: [-0.76, T + 0.325, -0.25], fov: 43 },
      load: { position: [-0.08, T + 1.0, 1.35], target: [-0.08, T + 0.29, -0.25], fov: 47 },
      boil: { position: [0.36, T + 1.0, 1.15], target: [0.36, T + 0.32, -0.28], fov: 46 },
      strain: { position: [0.72, T + 0.98, 1.2], target: [0.72, T + 0.31, -0.25], fov: 47 },
    },
    setLive(on) {
      if (on === !!live) return;
      for (const herb of ['flowers', 'berries'] as const) {
        herbs[herb].mesh.count = LOOSE[herb];
        for (const b of herbs[herb].bits) {
          b.where = 'tray';
          b.t = 1;
          b.wait = 0;
        }
      }
      if (on) {
        const wetMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0, transparent: true, opacity: 0.975, envMapIntensity: 0.2 });
        const wet = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 18), wetMat, BUBBLE + BUBBLES);
        wet.frustumCulled = false;
        wet.renderOrder = 2;
        const puff = glowTex(64, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PUFFS * 4), 4));
        const steam = new THREE.Points(geo, new THREE.PointsMaterial({ map: puff, size: 0.17, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
        steam.frustumCulled = false;
        steam.renderOrder = 4;
        live = { wet, wetMat, steam, puff, seeds: Float32Array.from({ length: PUFFS }, (_, i) => (i * 0.618) % 1) };
        object.add(wet, steam);
        stepLive(0);
      } else if (live) {
        live.wet.removeFromParent();
        live.wet.geometry.dispose();
        live.wet.dispose();
        live.wetMat.dispose();
        live.steam.removeFromParent();
        live.steam.geometry.dispose();
        (live.steam.material as THREE.Material).dispose();
        live.puff.dispose();
        live = null;
        jugRuns = potRuns = false;
        ran = 0;
        rest();
      }
    },
    setBeam(angle, cm) {
      tilt = angle;
      pose('beam', v.set(CORD.x, CORD.y, CORD.z), 0, 0, angle);
      const r = cm * CM;
      pose('weight', v.set(CORD.x + r * Math.cos(angle), CORD.y + r * Math.sin(angle), CORD.z));
      rig.tags.weight.position.set(CORD.x + r * Math.cos(angle), CORD.y + r * Math.sin(angle) + 0.07, CORD.z);
    },
    hung(out) {
      const l = -HERBS.panArm * CM;
      return out.set(CORD.x + l * Math.cos(tilt) + 0.031 * Math.sin(tilt), CORD.y + l * Math.sin(tilt) - 0.031 * Math.cos(tilt) - PAN_DROP, CORD.z);
    },
    pose,
    send(herb, i, to, wait = 0) {
      const b = herbs[herb].bits[i];
      if (!b) return;
      b.from.copy(b.now);
      b.where = to;
      b.t = 0;
      b.wait = wait;
    },
    setPot(kg, gone, colour, hard) {
      water = kg;
      strained = gone;
      share = colour;
      boil = hard;
    },
    setGlow(glow) {
      // from a dull red to a bright orange
      coalMat.color.setRGB(0.42 + 2.5 * glow, 0.06 + 0.82 * glow * glow, 0.02 + 0.16 * glow * glow);
    },
    setStreams(jug, pot) {
      jugRuns = jug;
      potRuns = pot;
    },
    draw,
    step: stepLive,
    tags: {
      weight: tag(CORD.x, CORD.y + 0.07, CORD.z),
      flowers: tag(TRAY.flowers.x, T + 0.07, TRAY.flowers.z - 0.08),
      berries: tag(TRAY.berries.x, T + 0.07, TRAY.berries.z - 0.08),
      paper: tag(SPOT.paper.x, T + 0.03, SPOT.paper.z - 0.14),
      jug: tag(SPOT.jug.x, T + 0.2, SPOT.jug.z),
      fan: tag(SPOT.fan.x, T + 0.03, SPOT.fan.z - 0.3),
      pan: tag(CORD.x - 0.25, T + 0.0, CORD.z + 0.12),
      pot: tag(0, 0.24, 0, nodes.pot),
      bowl: tag(BOWL.x, T - 0.03, BOWL.z + 0.27),
      sieve: tag(BOWL.x, SIEVE_Y + 0.05, BOWL.z),
      stove: tag(STOVE.x, T + 0.0, STOVE.z + 0.2),
    },
  };
  /** everything where the next visitor should find it */
  const rest = () => {
    rig.setBeam(0, 0);
    pose('pan', rig.hung(v));
    pose('paper', SPOT.paper);
    pose('jug', SPOT.jug);
    pose('fan', SPOT.fan, -Math.PI / 2);
    pose('pot', SPOT.pot);
    pose('probe', SPOT.probe, 0, 0.5, -Math.PI / 2 + 0.04);
    rig.setPot(0, 0, 0, 0);
    rig.setGlow(0);
    draw({ temperature: HERBS.start, curve: [], on: false });
  };
  rest();

  return {
    object,
    rig,
    shot: { position: [0, T + 1.15, 2.55], target: [0, T + 0.4, -0.3], fov: 48 },
    dispose() {
      rig.setLive(false);
      for (const b of [batches.matte, batches.metal]) b?.dispose();
      for (const herb of ['flowers', 'berries'] as const) herbs[herb].mesh.dispose();
      for (const x of [flower, berry, coalGeo, under, marks.geometry, screen.geometry]) x.dispose();
      shade.dispose();
      for (const x of [matte, metal, unseen, markMat, coalMat, shadeMat, screenMat, herbMat]) x.dispose();
      for (const x of [markMap, shadeMap, screenMap]) x.dispose();
      for (const x of Object.values(grips)) (x as THREE.Mesh).geometry.dispose();
    },
  };
}

/** The sheet of paper: its edges curl up a little, so what lies on it stays there. */
function paperSheet(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(0.34, 0.27, 8, 6).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.16 * Math.abs(p.getX(i) / 0.17) ** 5 * 0.1 + 0.012 * Math.abs(p.getZ(i) / 0.135) ** 4);
  g.computeVertexNormals();
  return piece(g, 0xf3ead2);
}

/** The palm-leaf fan: a round pleated leaf with a bound edge, standing up from the hand that holds its stalk. */
function fanParts(): THREE.BufferGeometry[] {
  const n = 24;
  const pos: number[] = [];
  const root = 0.13;
  const point = (i: number, r: number): [number, number, number] => {
    // the pleats run out from the stalk; the leaf is a little wider than it is tall
    const a = Math.PI / 2 + (i / n - 0.5) * Math.PI * 1.8;
    const reach = r * (0.15 - 0.022 * Math.cos((i / n - 0.5) * Math.PI * 1.8));
    return [Math.cos(a) * reach * 0.86, root + 0.02 + Math.sin(a) * reach * 0.92, (i % 2 ? 0.0045 : -0.0045) * r];
  };
  for (let i = 0; i < n; i++) pos.push(...point(i, 0.04), ...point(i + 1, 1), ...point(i, 1));
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  leaf.computeVertexNormals();
  const parts = [piece(leaf, 0xd8bd7c, (x, y) => 0.78 + 1.3 * Math.hypot(x, y - root)), piece(rod([0, 0, 0], [0, root + 0.06, 0], 0.0085, 7), 0xb08a4c)];
  for (let i = 0; i < n; i += 2) parts.push(piece(rod(point(i, 1), point(i + 2, 1), 0.0036, 4), 0x8a5f2f));
  return parts;
}
