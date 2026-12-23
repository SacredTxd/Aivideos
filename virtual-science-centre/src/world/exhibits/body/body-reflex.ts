// The nerve bay beside the right knee of the giant: on the left a metre rule hangs from a release clip above a model hand,
// and a card turns the distance the rule falls into a time. On the right a board shows an arm, the spinal
// cord cut across and the brain, with the three places of a reflex arc left empty: the three model neurones
// and a model hot object lie loose on the tray below, to be lifted into place.
// The arm, the spinal cord and the brain are painted on the board (a relief, not solid models), so that the
// forearm can be shown pulled away and the impulse shown as a light that moves along the neurones.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { CARD, NEURONES, type Neurone } from '../../../stations/sims/body/body-reflex.model';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { LooseParts } from './body-punnett';

type P = [number, number];

/** the board: its left edge, its top, its size, and the planes of its face and of the pieces carried over it */
const B = { x0: -1.5, top: 2.75, w: 3, h: 1.8, z: -0.655, carry: -0.6 } as const;
const PXM = 1024 / B.w;
/** the ruler's centre line, and the height of the line on the fingers where its scale is read */
const RX = -1.28;
const HAND_Y = 1.45;
const RULER_Z = -0.5;
const SKIN = 0xe6b596;
const SKIN_INK = '#e6b596';
const ELBOW: P = [0.3, 1.6];
const SHOULDER: P = [0.3, 2.3];
/** elbow to fingertip, m, and the angle the forearm is pulled up through, rad */
const FORE = 0.68;
const FLEX = 0.8;
/** where the hot object sits when it touches the fingertip */
const HOT_AT: P = [-0.38, 1.525];
/** where the three neurones and the hot object lie on the tray */
const HOMES: P[] = [[-0.14, 1.14], [0.42, 1.14], [0.9, 1.14], [1.3, 1.12]];
const NAMES = ['sensory neurone', 'relay neurone', 'motor neurone', 'hot object'];
const COLOUR: Record<Neurone, string> = { sensory: '#1f6fd0', relay: '#1f8a4c', motor: '#c2410c' };
const CORD: P = [1.12, 1.95];

const tipAt = (flex: number): P => [ELBOW[0] - FORE * Math.cos(flex * FLEX), ELBOW[1] + FORE * Math.sin(flex * FLEX)];
/** from the receptor in the fingertip, along the arm and in by the dorsal root */
const sensoryPath = (flex: number): P[] => {
  const a = flex * FLEX;
  return [tipAt(flex), [ELBOW[0] - 0.1 * Math.cos(a), ELBOW[1] + 0.1 * Math.sin(a)], [0.35, 1.74], [0.35, 2.2], [0.38, 2.34], [0.5, 2.3], [0.64, 2.12], [0.84, 2.09], [0.985, 2.07]];
};
/** inside the grey matter of the spinal cord */
const RELAY: P[] = [[1.0, 2.03], [1.0, 1.9]];
/** out by the ventral root, and along the arm to the biceps */
const MOTOR: P[] = [[1.0, 1.84], [0.84, 1.83], [0.64, 1.99], [0.52, 2.2], [0.4, 2.26], [0.27, 2.2], [0.25, 2.08]];
/** up the spinal cord to the brain */
const TO_BRAIN: P[] = [[1.0, 2.07], [1.12, 2.19], [1.12, 2.43]];

/** The point a fraction f of the way along a line of points, and the direction of the line there. */
function along(pts: P[], f: number): { p: P; d: P } {
  const len: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    len.push(l);
    total += l;
  }
  let s = Math.min(1, Math.max(0, f)) * total;
  for (let i = 0; i < len.length; i++) {
    if (s <= len[i] || i === len.length - 1) {
      const t = len[i] ? Math.min(1, s / len[i]) : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d: [(b[0] - a[0]) / (len[i] || 1), (b[1] - a[1]) / (len[i] || 1)] };
    }
    s -= len[i];
  }
  return { p: pts[0], d: [1, 0] };
}

/** What the board shows. */
export interface ReflexView {
  catches: readonly { cm: number; s: number }[];
  mean: number | null;
  /** a short line under the catches, such as "Too soon: not counted" */
  note: string;
  placed: Record<Neurone, boolean>;
  /** 0: the arm reaches out. 1: the biceps has contracted and pulled the hand away */
  flex: number;
  /** the light of the impulse: -1 none; 0 to 1 along the sensory neurone, 1 to 2 the relay, 2 to 3 the motor */
  impulse: number;
  /** the second, slower light: -1 none; 0 to 1 up the spinal cord to the brain */
  toBrain: number;
  pain: boolean;
  /** the hot object is at the fingertip */
  hot: boolean;
}

export const IDLE_VIEW: ReflexView = {
  catches: [],
  mean: null,
  note: '',
  placed: { sensory: false, relay: false, motor: false },
  flex: 0,
  impulse: -1,
  toBrain: -1,
  pain: false,
  hot: false,
};

export interface ReflexRig {
  root: THREE.Object3D;
  /** to take hold of: the model hand, the release clip, the three neurones (sensory, relay, motor) and the hot object */
  hand: THREE.Object3D;
  clip: THREE.Object3D;
  pieces: THREE.Object3D[];
  hot: THREE.Object3D;
  /** where piece k lies on the tray: 0 to 2 the neurones, 3 the hot object */
  home(k: number): P;
  /** where the hot object touches the fingertip */
  fingertip: P;
  /** the place of the arc nearest a point on the board, if it is near one */
  slotAt(x: number, y: number): Neurone | null;
  /** the plane a piece is carried in: a point on it and its normal, in the exhibit's own space */
  carry: { point: THREE.Vector3; normal: THREE.Vector3; minX: number; maxX: number; minY: number; maxY: number };
  /** put piece k (0 to 2 the neurones, 3 the hot object) at a place on the board, or put it out of sight */
  setPiece(k: number, x: number, y: number, shown: boolean): void;
  /** how far the ruler has fallen from the clip, cm */
  setRuler(fallenCm: number): void;
  /** 0: the fingers are open. 1: they have closed on the ruler */
  setFingers(closed: number): void;
  draw(view: ReflexView): void;
}

/** A geometry with every corner given one colour, ready to be one of the loose parts. */
function tinted(geo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  if (flat !== geo) geo.dispose();
  const c = new THREE.Color(hex);
  const n = flat.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return flat;
}

/** Several tinted geometries as one. */
function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    out.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list.flatMap((p) => [...(p.attributes[name].array as Float32Array)])), 3));
  }
  for (const p of list) p.dispose();
  return out;
}

const bar = (w: number, h: number, x: number, y: number, hex: number): THREE.BufferGeometry => tinted(new THREE.BoxGeometry(w, h, 0.02).translate(x, y, 0), hex);
const disc = (r: number, x: number, y: number, hex: number): THREE.BufferGeometry => tinted(new THREE.CylinderGeometry(r, r, 0.024, 16).rotateX(Math.PI / 2).translate(x, y, 0), hex);

export function build(kit: ExhibitKit): Exhibit<ReflexRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(2.0, 0.9, 0.7, 0.5, 0.45, -0.35, 0x1f6f78);
  kit.steel.box(2.04, 0.04, 0.74, 0.5, 0.92, -0.35, 0x2a2f38);
  // the ruler's bay has only a low base, so that a ruler that is missed can fall right through the hand
  kit.paint.box(1.0, 0.3, 0.7, -1.0, 0.15, -0.35, 0x1f6f78);
  kit.paint.box(3.0, 2.5, 0.06, 0, 1.55, -0.69, 0xe9e2d4);
  kit.colliders.push(boxCollider(0, 1.4, -0.36, 3.06, 2.8, 0.76));
  // the post, its arm and the release clip
  kit.steel.box(0.05, 2.36, 0.05, -1.45, 1.48, -0.62, 0x59626e);
  kit.steel.box(0.22, 0.04, 0.04, -1.36, 2.62, -0.58, 0x59626e);
  kit.steel.box(0.03, 0.12, 0.03, RX, 2.57, -0.54, 0x59626e);
  kit.paint.box(0.18, 0.09, 0.016, RX, 2.49, RULER_Z + 0.016, 0xd9483b);
  kit.paint.box(0.18, 0.09, 0.016, RX, 2.49, RULER_Z - 0.016, 0xd9483b);
  // the model hand: its palm behind the ruler; the finger and thumb in front of it move
  kit.paint.box(0.42, 0.15, 0.04, RX, HAND_Y, -0.565, SKIN);
  kit.paint.box(0.13, 0.13, 0.09, RX, HAND_Y, -0.625, SKIN);
  kit.plates.add(1.5, 0.17, [0.5, 0.56, 0.004], (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.5}px ${FONT}`;
    c.fillText('Reaction and reflex', w / 2, h * 0.36);
    c.font = `600 ${h * 0.3}px ${BODY}`;
    c.fillText('Catch the ruler · build a reflex arc', w / 2, h * 0.78);
  }, { px: 230 });

  /* ---- the board's face: one picture, repainted when something on it changes ---- */
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 614;
  const g = canvas.getContext('2d')!;
  const face = new THREE.CanvasTexture(canvas);
  face.colorSpace = THREE.SRGBColorSpace;
  face.anisotropy = 4;
  // the board is seen at a little over half the picture's size: plain smoothing keeps its small print sharper
  face.generateMipmaps = false;
  face.minFilter = THREE.LinearFilter;
  const faceMat = new THREE.MeshBasicMaterial({ map: face, toneMapped: false });
  const faceGeo = new THREE.PlaneGeometry(B.w, B.h);
  const board = new THREE.Mesh(faceGeo, faceMat);
  board.position.set(0, B.top - B.h / 2, B.z);
  object.add(board);
  const X = (x: number): number => (x - B.x0) * PXM;
  const Y = (y: number): number => (B.top - y) * PXM;
  const INK = '#14213a';
  const GREY = '#59626e';
  const text = (s: string, x: number, y: number, size: number, o: { weight?: number; colour?: string; align?: CanvasTextAlign; font?: string } = {}) => {
    g.font = `${o.weight ?? 700} ${size * PXM}px ${o.font ?? BODY}`;
    g.fillStyle = o.colour ?? INK;
    g.textAlign = o.align ?? 'center';
    g.textBaseline = 'middle';
    g.fillText(s, X(x), Y(y));
  };
  const line = (pts: P[], width: number, colour: string, dash?: number[]) => {
    g.strokeStyle = colour;
    g.lineWidth = width * PXM;
    g.lineCap = dash ? 'butt' : 'round';
    g.lineJoin = 'round';
    g.setLineDash(dash ?? []);
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.stroke();
    g.setLineDash([]);
  };
  const dot = (p: P, r: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(X(p[0]), Y(p[1]), r * PXM, 0, Math.PI * 2);
    g.fill();
  };
  const glow = (p: P, r: number, inner: string, outer: string) => {
    const grad = g.createRadialGradient(X(p[0]), Y(p[1]), 0, X(p[0]), Y(p[1]), r * PXM);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(X(p[0]), Y(p[1]), r * PXM, 0, Math.PI * 2);
    g.fill();
  };
  /** an arrowhead on a neurone, pointing the way the impulse travels */
  const arrow = (pts: P[], f: number) => {
    const { p, d } = along(pts, f);
    const s = 0.04;
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(X(p[0] + d[0] * s), Y(p[1] + d[1] * s));
    g.lineTo(X(p[0] - d[0] * s * 0.6 - d[1] * s * 0.75), Y(p[1] - d[1] * s * 0.6 + d[0] * s * 0.75));
    g.lineTo(X(p[0] - d[0] * s * 0.6 + d[1] * s * 0.75), Y(p[1] - d[1] * s * 0.6 - d[0] * s * 0.75));
    g.closePath();
    g.fill();
  };
  const ellipse = (c: P, rx: number, ry: number, fill: string, stroke = '') => {
    g.beginPath();
    g.ellipse(X(c[0]), Y(c[1]), rx * PXM, ry * PXM, 0, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 2.5;
      g.stroke();
    }
  };

  const draw = (v: ReflexView) => {
    g.fillStyle = '#f6f1e7';
    g.fillRect(0, 0, 1024, 614);
    line([[-0.49, 0.97], [-0.49, 2.73]], 0.008, '#cfc6b4');

    /* the ruler's bay: the card, and the catches */
    text('REACTION TIME', -1.08, 2.67, 0.058, { weight: 800, align: 'left', font: FONT });
    g.fillStyle = '#ffffff';
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(X(-1.08), Y(2.6), 0.56 * PXM, 0.7 * PXM, 8);
    g.fill();
    g.stroke();
    text('fallen', -0.84, 2.545, 0.044, { align: 'right', colour: GREY });
    text('time', -0.57, 2.545, 0.044, { align: 'right', colour: GREY });
    CARD.forEach((row, i) => {
      const y = 2.465 - i * 0.084;
      text(`${row.cm} cm`, -0.84, y, 0.054, { align: 'right' });
      text(`${row.s.toFixed(2)} s`, -0.57, y, 0.054, { align: 'right' });
    });
    text('distance = ½ × g × t × t', -0.8, 1.84, 0.041, { colour: GREY });
    text('g = 10 m/s²', -0.8, 1.785, 0.041, { colour: GREY });
    text('YOUR CATCHES', -1.08, 1.69, 0.046, { weight: 800, align: 'left', font: FONT });
    for (let i = 0; i < 3; i++) {
      const c = v.catches[i];
      const y = 1.605 - i * 0.082;
      text(`${i + 1}`, -1.06, y, 0.052, { align: 'left', colour: GREY });
      text(c ? `${c.cm} cm` : '–', -0.8, y, 0.054, { align: 'right' });
      text(c ? `${c.s.toFixed(2)} s` : '–', -0.55, y, 0.054, { align: 'right' });
    }
    text(v.mean === null ? 'mean of 3:  –' : `mean: ${v.mean.toFixed(2)} s`, -1.08, 1.33, 0.06, { weight: 800, align: 'left' });
    if (v.note) text(v.note, -1.08, 1.245, 0.043, { align: 'left', colour: '#b5451b' });
    ['The screen and the', 'mouse add a little', 'delay of their own.'].forEach((s, i) => text(s, -1.08, 1.13 - i * 0.052, 0.042, { align: 'left', colour: GREY, weight: 600 }));

    /* the reflex arc */
    text('REFLEX ARC', -0.44, 2.67, 0.058, { weight: 800, align: 'left', font: FONT });
    text('Impulses travel one way:', -0.44, 2.575, 0.046, { align: 'left', colour: GREY });
    text('receptor → effector', -0.44, 2.515, 0.046, { align: 'left', colour: GREY });
    // the tray
    g.fillStyle = '#e7dcc6';
    g.beginPath();
    g.roundRect(X(-0.45), Y(1.28), 1.93 * PXM, 0.31 * PXM, 8);
    g.fill();
    NAMES.forEach((name, k) => text(name, HOMES[k][0], 1.012, 0.046, { colour: k < 3 && v.placed[NEURONES[k]] ? '#9aa3b0' : INK }));
    // the brain, on top of the spinal cord
    line([[1.12, 2.19], [1.12, 2.44]], 0.06, '#d8cfbd');
    ellipse([1.12, 2.55], 0.2, 0.13, '#e8b4b8', INK);
    text('brain', 1.12, 2.55, 0.05);
    dot([0.84, 2.6], 0.045, v.pain ? '#ff3b30' : '#8a93a0');
    if (v.pain) glow([0.84, 2.6], 0.1, 'rgba(255,59,48,0.55)', 'rgba(255,59,48,0)');
    text('pain felt', 0.775, 2.6, 0.054, { weight: 800, align: 'right', colour: v.pain ? '#c81e12' : '#8a93a0' });
    // the spinal cord, cut across: white matter outside, grey matter inside
    ellipse(CORD, 0.3, 0.24, '#f7f0df', INK);
    for (const cx of [1.0, 1.24]) ellipse([cx, CORD[1]], 0.07, 0.17, '#b9b1a3');
    g.fillStyle = '#b9b1a3';
    g.fillRect(X(1.0), Y(1.99), 0.24 * PXM, 0.08 * PXM);
    dot(CORD, 0.012, '#f7f0df');
    text('spinal cord', 1.12, 1.655, 0.048);
    text('(cut across)', 1.12, 1.598, 0.044, { colour: GREY, weight: 600 });
    // the arm
    const a = v.flex * FLEX;
    const d: P = [-Math.cos(a), Math.sin(a)];
    const at = (r: number): P => [ELBOW[0] + d[0] * r, ELBOW[1] + d[1] * r];
    const tip = tipAt(v.flex);
    if (v.hot) glow(HOT_AT, 0.2, 'rgba(255,120,0,0.6)', 'rgba(255,120,0,0)');
    dot(SHOULDER, 0.13, SKIN_INK);
    line([SHOULDER, ELBOW], 0.2, SKIN_INK);
    line([ELBOW, at(0.48)], 0.15, SKIN_INK);
    line([at(0.48), at(0.61)], 0.11, SKIN_INK);
    line([at(0.6), tip], 0.05, SKIN_INK);
    // the biceps: shorter and fatter when it contracts. It lies on the front of the upper arm, the side the
    // forearm bends towards; a muscle on the back of the arm would straighten the elbow, not bend it
    ellipse([0.25, 1.97], 0.045 + 0.03 * v.flex, 0.17 - 0.035 * v.flex, '#c0504d');
    text('biceps', 0.15, 2.19, 0.052, { align: 'right' });
    text('(effector)', 0.15, 2.128, 0.046, { align: 'right', colour: GREY, weight: 600 });
    text('receptor', -0.44, 1.78, 0.052, { align: 'left' });
    // the three places of the arc: dashed while empty, the neurone itself once it is in place
    const paths: Record<Neurone, P[]> = { sensory: sensoryPath(v.flex), relay: RELAY, motor: MOTOR };
    for (const n of NEURONES) {
      if (!v.placed[n]) {
        line(paths[n], 0.016, '#8a93a0', [9, 7]);
        continue;
      }
      line(paths[n], 0.024, COLOUR[n]);
      if (n === 'sensory') {
        // its cell body sits on a side branch, just outside the spinal cord
        line([[0.74, 2.105], [0.74, 2.2]], 0.016, COLOUR[n]);
        dot([0.74, 2.225], 0.036, COLOUR[n]);
        for (const f of [0.22, 0.5, 0.93]) arrow(paths[n], f);
      } else if (n === 'relay') {
        dot([1.0, 1.965], 0.026, COLOUR[n]);
        arrow(paths[n], 0.92);
      } else {
        dot(MOTOR[0], 0.036, COLOUR[n]);
        for (const f of [0.38, 0.8]) arrow(paths[n], f);
      }
    }
    text(v.placed.sensory ? 'sensory' : '?', 0.62, 2.43, 0.055, { colour: v.placed.sensory ? COLOUR.sensory : GREY });
    text(v.placed.relay ? 'relay' : '?', 1.135, 2.08, 0.05, { colour: v.placed.relay ? COLOUR.relay : GREY });
    text(v.placed.motor ? 'motor' : '?', 0.67, 1.79, 0.055, { colour: v.placed.motor ? COLOUR.motor : GREY });
    dot(tip, 0.026, '#6a3d9a');
    // the impulse, and the slower one on its way to the brain
    if (v.impulse >= 0) {
      const f = v.impulse;
      const p = f <= 1 ? along(paths.sensory, f).p : f <= 2 ? along(RELAY, f - 1).p : along(MOTOR, f - 2).p;
      glow(p, 0.075, 'rgba(255,245,150,1)', 'rgba(255,200,0,0)');
      dot(p, 0.022, '#fff7b0');
    }
    if (v.toBrain >= 0 && v.toBrain < 1) {
      const p = along(TO_BRAIN, v.toBrain).p;
      glow(p, 0.06, 'rgba(255,170,120,1)', 'rgba(255,120,60,0)');
      dot(p, 0.017, '#ffd0b0');
    }
    face.needsUpdate = true;
  };

  /* ---- the ruler: a metre rule, zero at the bottom ---- */
  const scale = document.createElement('canvas');
  scale.width = 128;
  scale.height = 1024;
  const sc = scale.getContext('2d')!;
  sc.fillStyle = '#f4d35e';
  sc.fillRect(0, 0, 128, 1024);
  sc.fillStyle = '#14213a';
  sc.textAlign = 'center';
  sc.textBaseline = 'middle';
  for (let cm = 0; cm <= 100; cm++) {
    const y = 1024 - cm * 10.24;
    const major = cm % 10 === 0;
    sc.fillRect(0, y - (major ? 2 : 1), major ? 50 : cm % 5 === 0 ? 36 : 20, major ? 4 : 2);
    if (major && cm > 0 && cm < 100) {
      sc.font = `800 46px ${FONT}`;
      sc.fillText(String(cm), 92, y + 2);
    }
  }
  const scaleTex = new THREE.CanvasTexture(scale);
  scaleTex.colorSpace = THREE.SRGBColorSpace;
  scaleTex.anisotropy = 4;
  const rulerGeo = new THREE.BoxGeometry(0.12, 1, 0.012);
  const rulerMat = new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.6 });
  const ruler = new THREE.Mesh(rulerGeo, rulerMat);
  ruler.position.set(RX, HAND_Y + 0.5, RULER_Z);
  object.add(ruler);

  /* ---- the loose parts: finger and thumb, the three neurones and the hot object, all one mesh ---- */
  const BLUE = 0x1f6fd0;
  const GREEN = 0x1f8a4c;
  const RED = 0xc2410c;
  const pad = (): THREE.BufferGeometry => join([tinted(new THREE.BoxGeometry(0.07, 0.11, 0.08), SKIN), tinted(new THREE.BoxGeometry(0.07, 0.012, 0.004).translate(0, 0, 0.042), 0x14213a)]);
  const looseMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const loose = new LooseParts(
    [
      pad(),
      pad(),
      // sensory neurone: its cell body on a side branch; the receptor's end on the left
      join([bar(0.36, 0.02, 0, 0, BLUE), bar(0.02, 0.06, 0, 0.04, BLUE), disc(0.036, 0, 0.085, BLUE), bar(0.014, 0.07, -0.18, 0, BLUE), disc(0.016, 0.185, 0, BLUE)]),
      // relay neurone: short
      join([bar(0.18, 0.02, 0, 0, GREEN), disc(0.03, 0, 0, GREEN), bar(0.014, 0.06, -0.09, 0, GREEN), disc(0.016, 0.095, 0, GREEN)]),
      // motor neurone: its cell body at the spinal cord's end, a long axon, and the end plate on the muscle
      join([disc(0.042, -0.16, 0, RED), bar(0.014, 0.05, -0.16, 0.06, RED), bar(0.014, 0.05, -0.16, -0.06, RED), bar(0.05, 0.014, -0.22, 0, RED), bar(0.3, 0.02, 0.01, 0, RED), bar(0.014, 0.07, 0.165, 0, RED)]),
      // the hot object: a block of hot metal on a handle
      join([tinted(new THREE.BoxGeometry(0.16, 0.09, 0.06), 0xd9480f), tinted(new THREE.BoxGeometry(0.14, 0.022, 0.03).translate(0.15, 0, 0), 0x2a2f38)]),
    ],
    looseMat,
  );
  object.add(loose.mesh);

  /* ---- grips: unseen boxes for the hand to find ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const handGeo = new THREE.BoxGeometry(0.5, 0.4, 0.12);
  const hand = new THREE.Mesh(handGeo, unseen);
  hand.position.set(RX, HAND_Y, RULER_Z);
  const clipGeo = new THREE.BoxGeometry(0.3, 0.26, 0.12);
  const clip = new THREE.Mesh(clipGeo, unseen);
  clip.position.set(RX, 2.5, RULER_Z);
  const pieceGeo = new THREE.BoxGeometry(0.4, 0.2, 0.04);
  const pieces = [0, 1, 2, 3].map((k) => {
    const m = new THREE.Mesh(pieceGeo, unseen);
    m.position.set(HOMES[k][0], HOMES[k][1], B.carry);
    return m;
  });
  object.add(hand, clip, ...pieces);

  const setPiece = (k: number, x: number, y: number, shown: boolean) => {
    if (shown) loose.place(2 + k, x, y, B.carry);
    else loose.hide(2 + k);
    pieces[k].position.set(x, shown ? y : -50, B.carry);
  };
  const setFingers = (closed: number) => {
    const off = 0.14 - 0.043 * closed;
    loose.place(0, RX - off, HAND_Y, RULER_Z);
    loose.place(1, RX + off, HAND_Y, RULER_Z);
  };
  const fixed: Record<Neurone, P[]> = { sensory: sensoryPath(0), relay: RELAY, motor: MOTOR };

  const rig: ReflexRig = {
    root: object,
    hand,
    clip,
    pieces: pieces.slice(0, 3),
    hot: pieces[3],
    home: (k) => HOMES[k],
    fingertip: HOT_AT,
    slotAt(x, y) {
      // anywhere inside the spinal cord is the relay neurone's place
      if (((x - CORD[0]) / 0.3) ** 2 + ((y - CORD[1]) / 0.24) ** 2 <= 1) return 'relay';
      let best: Neurone | null = null;
      let least = 0.15;
      for (const n of NEURONES) {
        for (let f = 0; f <= 1.0001; f += 0.025) {
          const p = along(fixed[n], f).p;
          const far = Math.hypot(x - p[0], y - p[1]);
          if (far < least) {
            least = far;
            best = n;
          }
        }
      }
      return best;
    },
    carry: { point: new THREE.Vector3(0, 0, B.carry), normal: new THREE.Vector3(0, 0, 1), minX: -0.44, maxX: 1.45, minY: 1.0, maxY: 2.7 },
    setPiece,
    setRuler(fallenCm) {
      ruler.position.y = HAND_Y + 0.5 - fallenCm / 100;
    },
    setFingers,
    draw,
  };
  // as the bay stands when nobody is using it
  draw(IDLE_VIEW);
  setFingers(0);
  for (let k = 0; k < 4; k++) setPiece(k, HOMES[k][0], HOMES[k][1], true);

  return {
    object,
    rig,
    // the game slides the picture up so that the target sits in the middle of the space above the panel
    shot: { position: [0, 2.0, 2.72], target: [0, 2.05, B.z], fov: 58 },
    dispose() {
      loose.dispose();
      looseMat.dispose();
      faceGeo.dispose();
      faceMat.dispose();
      face.dispose();
      rulerGeo.dispose();
      rulerMat.dispose();
      scaleTex.dispose();
      handGeo.dispose();
      clipGeo.dispose();
      pieceGeo.dispose();
      unseen.dispose();
    },
  };
}
