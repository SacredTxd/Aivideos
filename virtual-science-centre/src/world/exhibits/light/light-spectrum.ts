// The electromagnetic spectrum: a bench with a chart standing along its back, seen from the front.
// On the left of the bench a projector (a lamp and a prism) throws a band of colours on a white screen, red
// at the left and violet at the right. This is the exhibit's own small band: the big band of colours from the
// gallery's prism is on the far wall behind the visitor. A thermometer with a blackened bulb and a
// fluorescent card stand on a rail in front of the screen and are carried along it. On the right seven
// objects stand on a shelf, each with its name. The chart above has the seven parts of the spectrum in order,
// each with a hook under it for the object that uses it.
// Built around its own origin: the visitor stands on the +z side.
//
// What moves is one mesh (the seven objects, the thermometer and the card, each shifted inside it by the
// station) and one picture (the chart, the screen with its band, and the name tags).
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { ARROWS, COLOURS, PARTS, STRIP, THINGS, zoneOf } from '../../../stations/sims/light/light-spectrum.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { pictureQuad } from './light-refraction';
import { fitText } from '../../../core/lettering';

type Point = [number, number, number];

export interface SpectrumRig {
  /** the exhibit's own space */
  root: THREE.Object3D;
  /** the screen: where its left end is, the height of the middle of the band, and its face */
  screen: { x0: number; y: number; z: number; height: number };
  /** the upright planes the thermometer, the card and a lifted object are carried in */
  planes: { thermometer: number; card: number; hang: number };
  /** where the light leaves the prism */
  prism: Point;
  /** the lowest and highest a lifted object may be carried, and how far to each side */
  reach: { low: number; high: number; side: number; hooks: number };
  /** where object k stands on the shelf, and where it hangs on a part of the chart (both for its base) */
  shelfAt(k: number): Point;
  hookAt(k: number, part: number): Point;
  /** the part of the chart above a place along the bench, or null beside the chart */
  partAt(x: number): number | null;
  /** the parts to take hold of */
  grips: { thermometer: THREE.Object3D; card: THREE.Object3D; things: THREE.Object3D[] };
  /** how tall each object is, in m */
  heights: number[];
  /** stand object k with its base here */
  place(k: number, x: number, y: number, z: number): void;
  /** stand the thermometer `u` m along the screen, reading this many °C */
  setThermometer(u: number, reading: number): void;
  /** stand the card `u` m along the screen; glow is how brightly it glows, from 0 to 1 */
  setCard(u: number, glow: number): void;
  /** the colour of the band at a place in it */
  bandColour(u: number, out: THREE.Color): THREE.Color;
  /** print the chart: which parts have their use hung */
  draw(hung: readonly boolean[]): void;
}

const TOP = 0.9;
/** the chart: seven columns, one for each part */
const CHART = { y: 1.5, z: -0.68, w: 2.8, h: 0.6 };
const COLUMN = CHART.w / PARTS.length;
const columnX = (part: number): number => -CHART.w / 2 + COLUMN * (part + 0.5);
const HOOK_Y = 1.46;
const HANG_Z = -0.6;
/** the screen the band falls on */
const SCREEN = { x0: -1.4, y: 1.03, z: -0.548, h: 0.2 };
const RAIL_Z = -0.45;
const CARD_Z = -0.5;
/** the shelf of objects */
const SHELF = { x0: -0.2, pitch: 0.26, y: TOP + 0.05, z: -0.42 };
const TAGS = { w: 1.82, h: 0.09, z: -0.3 };
const PRISM: Point = [-0.95, TOP + 0.075, -0.13];
/** the thermometer's thread: where it starts above the bench, and how long it is for a reading */
const THREAD = { base: 0.12, zero: 23.5, perDegree: 0.03 };

/** the picture: the chart on top, the screen and the name tags under it */
const K = 2000 / CHART.w;
const P_CHART: [number, number, number, number] = [0, 0, 2000, Math.round(CHART.h * K)];
const P_BAND: [number, number, number, number] = [0, 436, Math.round(STRIP.length * K), Math.round(SCREEN.h * K)];
const P_TAGS: [number, number, number, number] = [660, 436, Math.round(TAGS.w * K), Math.round(TAGS.h * K)];
const PICTURE: [number, number] = [2048, 592];

/** the colours of the band, from the red end to the violet end */
const BAND = ['#e5281e', '#f58220', '#f7e017', '#2fb344', '#1f6fe0', '#3d2fb0', '#7a2fb5'];

const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: number, rx = 0, rz = 0): THREE.BufferGeometry =>
  tint(place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, 0, rz), colour);
const rod = (r: number, h: number, x: number, y: number, z: number, colour: number, rz = 0, sides = 8): THREE.BufferGeometry =>
  tint(place(new THREE.CylinderGeometry(r, r, h, sides), x, y, z, 0, 0, rz), colour);
const ball = (r: number, x: number, y: number, z: number, colour: number): THREE.BufferGeometry => tint(place(new THREE.SphereGeometry(r, 10, 8), x, y, z), colour);

/** An object for the shelf: its pieces, built round the middle of its base, and where its loop is fixed. */
interface Look {
  pieces: THREE.BufferGeometry[];
  loop: [number, number];
}

const LOOKS: Record<string, () => Look> = {
  /** a television remote control, standing on end */
  remote() {
    const pieces = [box(0.056, 0.19, 0.02, 0, 0.095, 0, 0x23262c), box(0.03, 0.01, 0.022, 0, 0.186, 0, 0x6a1512), box(0.013, 0.013, 0.006, -0.013, 0.16, 0.012, 0xd33a2c)];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) pieces.push(box(0.011, 0.011, 0.006, -0.016 + c * 0.016, 0.128 - r * 0.024, 0.012, 0x9aa1ab));
    return { pieces, loop: [0, 0.19] };
  },
  /** an X-ray picture of a hand: pale bones on dark film */
  xray() {
    const BONE = 0xdce6f0;
    const pieces = [box(0.15, 0.2, 0.008, 0, 0.1, 0, 0x0c1420), box(0.05, 0.022, 0.004, 0, 0.034, 0.006, BONE)];
    // a bone `long` m long that starts `from` m along a line leaving (x, y) at this angle from upright
    const bone = (x: number, y: number, angle: number, from: number, long: number, wide: number): void => {
      const s = from + long / 2;
      pieces.push(box(wide, long, 0.004, x + Math.sin(angle) * s, y + Math.cos(angle) * s, 0.006, BONE, 0, -angle));
    };
    const fingers = [0.034, 0.04, 0.036, 0.028];
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.013;
      const angle = (f - 1.5) * 0.13;
      bone(x, 0.05, angle, 0, 0.042, 0.008);
      bone(x, 0.05, angle, 0.047, fingers[f], 0.007);
      bone(x, 0.05, angle, 0.051 + fingers[f], 0.02, 0.006);
    }
    // the thumb
    bone(-0.024, 0.045, -0.85, 0, 0.03, 0.008);
    bone(-0.024, 0.045, -0.85, 0.034, 0.024, 0.007);
    return { pieces, loop: [0, 0.2] };
  },
  /** a radio set with its aerial */
  radio() {
    return {
      pieces: [
        box(0.2, 0.12, 0.07, 0, 0.06, 0, 0x8a5a2b),
        box(0.09, 0.08, 0.006, -0.04, 0.06, 0.036, 0x2a2118),
        box(0.06, 0.03, 0.006, 0.055, 0.082, 0.036, 0xf1e3b6),
        box(0.02, 0.02, 0.012, 0.055, 0.036, 0.038, 0x2a2118),
        box(0.006, 0.075, 0.006, 0.083, 0.152, 0, 0xb8bec6, 0, -0.35),
      ],
      loop: [0, 0.12],
    };
  },
  /** a sunbed lamp: three tubes in a canopy on a foot */
  sunbed() {
    const pieces = [box(0.13, 0.015, 0.08, 0, 0.0075, 0, 0x2a2d33), box(0.012, 0.08, 0.012, 0, 0.055, -0.025, 0x2a2d33), box(0.19, 0.12, 0.02, 0, 0.135, -0.01, 0x3a3f48, -0.25)];
    for (let j = 0; j < 3; j++) {
      const d = (j - 1) * 0.036;
      pieces.push(rod(0.011, 0.165, 0, 0.139 + 0.969 * d, 0.0065 - 0.247 * d, 0x9a86ff, Math.PI / 2));
    }
    return { pieces, loop: [0, 0.19] };
  },
  /** a radiotherapy machine: a stand, an arm with the head that aims the rays, and a couch */
  radiotherapy() {
    return {
      pieces: [
        box(0.06, 0.18, 0.07, -0.065, 0.09, 0, 0xe8eaee),
        box(0.13, 0.045, 0.06, 0, 0.158, 0, 0xe8eaee),
        rod(0.028, 0.035, 0.045, 0.118, 0, 0x7a8796, 0, 10),
        box(0.02, 0.02, 0.004, 0.045, 0.158, 0.032, 0xf2c230),
        box(0.15, 0.012, 0.045, 0.03, 0.056, 0, 0x2f6f8f),
        box(0.03, 0.05, 0.03, 0.06, 0.025, 0, 0x9aa1ab),
      ],
      loop: [-0.03, 0.18],
    };
  },
  /** a microwave oven */
  oven() {
    return {
      pieces: [
        box(0.2, 0.12, 0.12, 0, 0.068, 0, 0xe4e6ea),
        box(0.125, 0.085, 0.006, -0.03, 0.068, 0.061, 0x1d2530),
        box(0.045, 0.1, 0.006, 0.072, 0.068, 0.061, 0x3b4350),
        box(0.022, 0.009, 0.008, 0.072, 0.1, 0.064, 0x9ad7a0),
        box(0.02, 0.008, 0.1, -0.08, 0.004, 0, 0x2a2d33),
        box(0.02, 0.008, 0.1, 0.08, 0.004, 0, 0x2a2d33),
      ],
      loop: [0, 0.128],
    };
  },
  /** an endoscope: a hand piece with an eyepiece, and a long thin tube of optical fibres with a lit tip */
  endoscope() {
    return {
      pieces: [
        rod(0.016, 0.085, -0.05, 0.125, 0, 0x4a5058),
        rod(0.021, 0.02, -0.05, 0.178, 0, 0x23262c),
        tint(place(new THREE.TorusGeometry(0.06, 0.007, 6, 20, Math.PI * 1.5), 0.01, 0.07, 0, 0, 0, Math.PI / 2), 0x16181c),
        ball(0.011, 0.01, 0.13, 0, 0xfff2a8),
      ],
      loop: [-0.05, 0.188],
    };
  },
};

export function build(kit: ExhibitKit): Exhibit<SpectrumRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.stone.box(2.9, TOP - 0.08, 0.8, 0, (TOP - 0.08) / 2, -0.3, 0xb9b4a8);
  kit.paint.box(3.0, 0.08, 0.9, 0, TOP - 0.04, -0.3, 0x2f3a46);
  kit.colliders.push(boxCollider(0, 1.0, -0.35, 3.1, 2.0, 1.05));
  // the board the chart is on, with its posts, and a hook under each part
  kit.timber.box(CHART.w + 0.06, CHART.h + 0.06, 0.04, 0, CHART.y, CHART.z - 0.022, 0x6f4a25);
  for (const x of [-1.37, 0, 1.37]) kit.timber.box(0.06, CHART.y - CHART.h / 2 - TOP, 0.04, x, (CHART.y - CHART.h / 2 + TOP) / 2, CHART.z - 0.022, 0x6f4a25);
  for (let p = 0; p < PARTS.length; p++) kit.steel.box(0.014, 0.014, 0.085, columnX(p), HOOK_Y, CHART.z + 0.04, 0xb8bec6);
  // the screen, the rail in front of it, and the projector with its prism
  const mid = SCREEN.x0 + STRIP.length / 2;
  kit.paint.box(STRIP.length + 0.04, SCREEN.h + 0.04, 0.02, mid, SCREEN.y, SCREEN.z - 0.012, 0xf2f2ee);
  for (const x of [SCREEN.x0 + 0.03, SCREEN.x0 + STRIP.length - 0.03]) kit.steel.box(0.02, SCREEN.y - SCREEN.h / 2 - TOP, 0.02, x, (SCREEN.y - SCREEN.h / 2 + TOP) / 2, SCREEN.z - 0.012, 0x596069);
  kit.steel.box(STRIP.length + 0.04, 0.012, 0.03, mid, TOP + 0.006, (RAIL_Z + CARD_Z) / 2, 0x8b929b);
  kit.paint.box(0.26, 0.1, 0.17, PRISM[0], TOP + 0.05, 0.05, 0x23262d);
  kit.steel.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 12), PRISM[0], PRISM[1], -0.06, Math.PI / 2), 0x8b929b);
  kit.glass.cyl(0.04, 0.04, 0.07, PRISM[0], TOP + 0.04, PRISM[2], 0xdff3fa, 3);
  kit.steel.cyl(0.05, 0.05, 0.04, PRISM[0], TOP, PRISM[2], 0x596069, 12);
  // the shelf the objects stand on
  const shelfMid = SHELF.x0 + SHELF.pitch * 3;
  kit.paint.box(TAGS.w, SHELF.y - TOP, 0.24, shelfMid, (SHELF.y + TOP) / 2, SHELF.z, 0x23262d);

  /* ---- printed plates: the title on the front of the bench, and a label on the projector ---- */
  kit.plates.add(1.9, 0.3, [0, 0.45, 0.105], (c, w, h) => {
    c.fillStyle = '#101116';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.38}px ${FONT}`;
    c.fillText('The electromagnetic spectrum', w / 2, h * 0.36);
    c.font = `600 ${h * 0.22}px ${BODY}`;
    c.fillStyle = '#f5e3b3';
    c.fillText('What lies past the red and the violet?', w / 2, h * 0.76);
  }, { px: 260 });
  kit.plates.add(0.24, 0.07, [PRISM[0], TOP + 0.102, 0.05], (c, w, h) => {
    c.fillStyle = '#23262d';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f5e3b3';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${h * 0.5}px ${BODY}`;
    fitText(c, 'Lamp and prism', w / 2, h * 0.54, w * 0.92);
  }, { rx: -Math.PI / 2, px: 320 });

  /* ---- the picture: the chart, the screen with its band of colours, and the name tags ---- */
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE[0];
  canvas.height = PICTURE[1];
  const c = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const pictureMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const pictureGeo = merge([
    place(pictureQuad(CHART.w, CHART.h, P_CHART, PICTURE), 0, CHART.y, CHART.z),
    place(pictureQuad(STRIP.length, SCREEN.h, P_BAND, PICTURE), mid, SCREEN.y, SCREEN.z),
    place(pictureQuad(TAGS.w, TAGS.h, P_TAGS, PICTURE), shelfMid, TOP + TAGS.h / 2, TAGS.z),
  ]);
  object.add(new THREE.Mesh(pictureGeo, pictureMat));

  const drawBand = (): void => {
    const [left, top, w, h] = P_BAND;
    c.save();
    c.fillStyle = '#ecece6';
    c.fillRect(left, top, w, h);
    // the band lies between the red end and the violet end; the screen beyond them is unlit
    const x0 = left + (STRIP.red / STRIP.length) * w;
    const x1 = left + (STRIP.violet / STRIP.length) * w;
    const g = c.createLinearGradient(x0, 0, x1, 0);
    BAND.forEach((colour, k) => g.addColorStop((k + 0.5) / BAND.length, colour));
    c.fillStyle = g;
    c.fillRect(x0, top + h * 0.14, x1 - x0, h * 0.72);
    c.restore();
  };

  const drawTags = (): void => {
    const [left, top, w, h] = P_TAGS;
    c.save();
    c.fillStyle = '#23262d';
    c.fillRect(left, top, w, h);
    c.fillStyle = '#f5e3b3';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 24px ${BODY}`;
    const cell = (SHELF.pitch / TAGS.w) * w;
    THINGS.forEach((thing, k) => {
      const x = left + w / 2 + (k - 3) * cell;
      const words = thing.name.split(' ');
      if (words.length > 1 && c.measureText(thing.name).width > cell - 12) {
        c.fillText(words[0], x, top + h * 0.3);
        c.fillText(words.slice(1).join(' '), x, top + h * 0.72);
      } else c.fillText(thing.name, x, top + h * 0.52);
    });
    c.restore();
  };

  /** an arrow along the chart with a label on it: `way` +1 points right, -1 points left */
  const arrow = (y: number, way: number, label: string, colour: string): void => {
    const [left, , w] = P_CHART;
    const a = left + 36;
    const b = left + w - 36;
    const head = way > 0 ? b : a;
    c.strokeStyle = colour;
    c.fillStyle = colour;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(a, y);
    c.lineTo(b, y);
    c.stroke();
    c.beginPath();
    c.moveTo(head + way * 14, y);
    c.lineTo(head - way * 26, y - 17);
    c.lineTo(head - way * 26, y + 17);
    c.closePath();
    c.fill();
    c.font = `800 30px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const wide = c.measureText(label).width + 36;
    // the label sits on the line a quarter of the way from the arrow's tail, clear of the title above the middle
    const x = way > 0 ? left + w * 0.2 : left + w * 0.8;
    c.fillStyle = '#1d2430';
    c.fillRect(x - wide / 2, y - 20, wide, 40);
    c.fillStyle = colour;
    c.fillText(label, x, y + 1);
  };

  const draw = (hung: readonly boolean[]): void => {
    const [left, top, w, h] = P_CHART;
    const cell = w / PARTS.length;
    c.save();
    c.fillStyle = '#1d2430';
    c.fillRect(left, top, w, h);
    // from radio waves to gamma rays the frequency increases and the wavelength decreases
    arrow(top + 26, ARROWS.frequency, 'frequency increases', '#ffd166');
    arrow(top + 70, ARROWS.wavelength, 'wavelength increases', '#8fd3ff');
    // the parts that can harm
    const first = PARTS.findIndex((p) => p.damaging);
    const last = PARTS.length - 1 - [...PARTS].reverse().findIndex((p) => p.damaging);
    const ia = left + first * cell + 14;
    const ib = left + (last + 1) * cell - 14;
    c.strokeStyle = '#ff9e80';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(ia, top + 120);
    c.lineTo(ia, top + 108);
    c.lineTo(ib, top + 108);
    c.lineTo(ib, top + 120);
    c.stroke();
    c.font = `700 23px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const note = 'too much can damage living cells';
    const wide = c.measureText(note).width + 24;
    c.fillStyle = '#1d2430';
    c.fillRect((ia + ib) / 2 - wide / 2, top + 94, wide, 28);
    c.fillStyle = '#ff9e80';
    c.fillText(note, (ia + ib) / 2, top + 108);
    // the seven parts in order, and a pale panel under each for the object that uses it
    PARTS.forEach((part, p) => {
      const x = left + p * cell;
      c.fillStyle = p % 2 ? '#2a3445' : '#334056';
      c.fillRect(x + 2, top + 126, cell - 4, 96);
      c.fillStyle = hung[p] ? '#efe9d8' : '#d9d3c3';
      c.fillRect(x + 2, top + 224, cell - 4, h - 224);
      if (part.id === 'visible') {
        const g = c.createLinearGradient(x + 16, 0, x + cell - 16, 0);
        BAND.forEach((colour, k) => g.addColorStop((k + 0.5) / BAND.length, colour));
        c.fillStyle = g;
        c.fillRect(x + 16, top + 130, cell - 32, 9);
      }
      c.fillStyle = '#ffffff';
      c.font = `800 38px ${FONT}`;
      c.fillText(part.name, x + cell / 2, top + 166);
      c.font = `600 19px ${BODY}`;
      c.fillStyle = hung[p] ? '#bfe8c8' : 'rgba(255,255,255,0.45)';
      fitText(c, hung[p] ? part.use : 'which object uses these?', x + cell / 2, top + 203, cell - 20);
    });
    c.restore();
    tex.needsUpdate = true;
  };

  /* ---- what moves: the seven objects, the thermometer and the card, in one mesh ---- */
  interface Piece {
    start: number;
    count: number;
    base: Float32Array;
    grip: THREE.Mesh;
    /** from the base of the piece to the middle of its grip */
    lift: number;
  }
  const unseen = new THREE.MeshBasicMaterial();
  const proxyGeo = new THREE.BoxGeometry(1, 1, 1);
  const built: THREE.BufferGeometry[] = [];
  const pieces: Piece[] = [];
  const heights: number[] = [];
  const hangs: Array<[number, number]> = [];
  let total = 0;
  const add = (list: THREE.BufferGeometry[]): Piece => {
    const g = merge(list);
    for (const one of list) one.dispose();
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    const grip = new THREE.Mesh(proxyGeo, unseen);
    grip.scale.set(bb.max.x - bb.min.x + 0.02, bb.max.y - bb.min.y + 0.02, Math.max(0.04, bb.max.z - bb.min.z));
    // layer 1 is never drawn: the camera looks at layer 0 only
    grip.layers.set(1);
    object.add(grip);
    const count = g.attributes.position.count;
    const piece: Piece = { start: total, count, base: new Float32Array(g.attributes.position.array), grip, lift: (bb.max.y + bb.min.y) / 2 };
    // the grip's sideways place follows the middle of the piece
    grip.userData.dx = (bb.max.x + bb.min.x) / 2;
    total += count;
    built.push(g);
    pieces.push(piece);
    return piece;
  };
  for (const thing of THINGS) {
    const look = LOOKS[thing.id]();
    const [lx, ly] = look.loop;
    look.pieces.push(box(0.005, 0.03, 0.005, lx, ly + 0.015, 0, 0x16181c));
    add(look.pieces);
    heights.push(ly + 0.03);
    hangs.push([lx, ly + 0.03]);
  }
  // the thermometer on its stand: a blackened bulb at the height of the band, and a red thread that the station sets
  const thread = place(new THREE.BoxGeometry(0.007, 1, 0.004), 0, 0.5, 0.009);
  const threadCount = thread.attributes.position.count;
  const thermometer = add([
    box(0.07, 0.015, 0.05, 0, 0.0075, 0, 0x3a3f47),
    box(0.01, 0.27, 0.008, 0, 0.15, -0.014, 0x3a3f47),
    rod(0.0075, 0.17, 0, 0.2, 0, 0xf4f8fa),
    ball(0.018, 0, 0.105, 0, 0x101114),
    tint(thread, 0xd3302a),
  ]);
  // the thread is a metre long until the station sets it: the grip is only as tall as the thermometer
  thermometer.grip.scale.y = 0.31;
  thermometer.lift = 0.145;
  // the fluorescent card on its stand: its face is coloured by the station
  const face = place(new THREE.PlaneGeometry(0.12, 0.15), 0, 0.15, 0.0045);
  const faceCount = face.attributes.position.count;
  const card = add([box(0.07, 0.015, 0.05, 0, 0.0075, 0, 0x3a3f47), box(0.008, 0.07, 0.008, 0, 0.045, -0.006, 0x3a3f47), box(0.13, 0.16, 0.006, 0, 0.15, 0, 0xcfd3bd), tint(face, 0xeef5c9)]);
  const thingsGeo = merge(built);
  for (const g of built) g.dispose();
  const positions = thingsGeo.attributes.position as THREE.BufferAttribute;
  const colours = thingsGeo.attributes.color as THREE.BufferAttribute;
  const thingsMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const things = new THREE.Mesh(thingsGeo, thingsMat);
  things.frustumCulled = false;
  object.add(things);

  const move = (piece: Piece, x: number, y: number, z: number): void => {
    const a = positions.array as Float32Array;
    for (let i = 0; i < piece.count; i++) {
      const at = (piece.start + i) * 3;
      a[at] = piece.base[i * 3] + x;
      a[at + 1] = piece.base[i * 3 + 1] + y;
      a[at + 2] = piece.base[i * 3 + 2] + z;
    }
    positions.needsUpdate = true;
    piece.grip.position.set(x + (piece.grip.userData.dx as number), y + piece.lift, z);
  };

  const shelfAt = (k: number): Point => [SHELF.x0 + SHELF.pitch * k, SHELF.y, SHELF.z];
  const hookAt = (k: number, part: number): Point => [columnX(part) - hangs[k][0], HOOK_Y - 0.004 - hangs[k][1], HANG_Z];

  const stops = BAND.map((hex) => new THREE.Color(hex));
  const bandColour = (u: number, out: THREE.Color): THREE.Color => {
    const t = Math.max(0, Math.min(1, (u - STRIP.red) / (STRIP.violet - STRIP.red))) * COLOURS.length - 0.5;
    const k = Math.max(0, Math.min(COLOURS.length - 2, Math.floor(t)));
    return out.copy(stops[k]).lerp(stops[k + 1], Math.max(0, Math.min(1, t - k)));
  };

  const setThermometer = (u: number, reading: number): void => {
    const x = SCREEN.x0 + u;
    move(thermometer, x, TOP, RAIL_Z);
    // the thread: from just above the bulb, longer for a higher reading
    const long = Math.max(0.01, Math.min(0.16, (reading - THREAD.zero) * THREAD.perDegree));
    const a = positions.array as Float32Array;
    const from = thermometer.start + thermometer.count - threadCount;
    for (let i = 0; i < threadCount; i++) a[(from + i) * 3 + 1] = TOP + THREAD.base + thermometer.base[(from - thermometer.start + i) * 3 + 1] * long;
  };

  const PLAIN = new THREE.Color(0xeef5c9);
  const GLOWING = new THREE.Color(0x9dffb0);
  const shade = new THREE.Color();
  const setCard = (u: number, glow: number): void => {
    move(card, SCREEN.x0 + u, TOP, CARD_Z);
    // in the band the card shows the colour that falls on it; past the violet end it glows; elsewhere it is unlit
    if (zoneOf(u) === 'band') bandColour(u, shade).lerp(PLAIN, 0.2);
    else shade.copy(PLAIN).multiplyScalar(0.8).lerp(GLOWING, glow);
    const from = card.start + card.count - faceCount;
    for (let i = 0; i < faceCount; i++) colours.setXYZ(from + i, shade.r, shade.g, shade.b);
    colours.needsUpdate = true;
  };

  const rest = (): void => {
    THINGS.forEach((_, k) => move(pieces[k], ...shelfAt(k)));
    setThermometer(STRIP.thermometer, 25);
    setCard(STRIP.card, 0);
  };
  rest();
  drawBand();
  drawTags();
  draw(PARTS.map(() => false));

  const rig: SpectrumRig = {
    root: object,
    screen: { x0: SCREEN.x0, y: SCREEN.y, z: SCREEN.z, height: SCREEN.h },
    planes: { thermometer: RAIL_Z, card: CARD_Z, hang: HANG_Z },
    prism: PRISM,
    reach: { low: SHELF.y, high: HOOK_Y - 0.1, side: 1.42, hooks: CHART.y - CHART.h / 2 - 0.12 },
    shelfAt,
    hookAt,
    partAt: (x) => (Math.abs(x) > CHART.w / 2 ? null : Math.max(0, Math.min(PARTS.length - 1, Math.floor((x + CHART.w / 2) / COLUMN)))),
    grips: { thermometer: thermometer.grip, card: card.grip, things: THINGS.map((_, k) => pieces[k].grip) },
    heights,
    place: (k, x, y, z) => move(pieces[k], x, y, z),
    setThermometer,
    setCard,
    bandColour,
    draw,
  };

  return {
    object,
    rig,
    // seen from the front: the game puts the target in the middle of the screen that the panel leaves free
    shot: { position: [0, 1.62, 2.3], target: [0, 1.41, -0.5], fov: 44 },
    dispose() {
      pictureGeo.dispose();
      pictureMat.dispose();
      tex.dispose();
      thingsGeo.dispose();
      thingsMat.dispose();
      proxyGeo.dispose();
      unseen.dispose();
    },
  };
}
