// A giant eye cut open from front to back, seen from the side: light comes in from the left. The student focuses it with two red
// knobs that squeeze the ring of ciliary muscle, slides a book along a rail in front of it, and turns a lamp up and
// down with a dial. Two pictures hang on the board: the iris from the front, with its circular and radial muscles,
// and what falls on the retina. All lengths of the eye are 1/24 m for each mm: the eyeball is 1 m across.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { EYE, NEAR, pupilFor, type Point } from '../../../stations/sims/body/body-eye.model';
import { limb } from '../../body/mesher';
import { grip, Puppet, type Piece } from '../../body/puppet';
import { FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

const TOP = 0.88;
const BOARD = -0.98;
/** metres for each mm of the eye */
export const MM = 1 / 24;
/** the middle of the eyeball, in the plane it is cut in */
const C = { x: 0.72, y: 1.6, z: -0.5 } as const;
/** the rays run just in front of the cut */
const RAYS = C.z + 0.06;
const LENS_X = EYE.lens * MM;
const IRIS = { x: EYE.iris * MM - 0.01, root: 0.262 } as const;
/** the ciliary muscle: where it holds on to the wall, and its inner edge, relaxed and contracted */
const MUSCLE = { wall: 0.35, relaxed: 0.272, contracted: 0.208 } as const;
/** the lens: half its thickness and half its height, relaxed and contracted. The change is about twice as large as in life. */
const LENS = { thin: 0.07, thick: 0.108, wide: 0.2, narrow: 0.177 } as const;
const STRAND = MUSCLE.relaxed - LENS.wide + 0.004;
export const KNOB = { travel: 0.16, out: 0.6 } as const;

/** the rail: where the tree stands, where the book lies at first and where it is nearest; heights of tree and book */
const RAIL = { y: 1.36, tree: -1.42, far: -1.17, near: -0.42, z: C.z } as const;
export const HALF = { tree: 0.192, book: 0.15 } as const;
const FRONT = { x: -1.17, y: 2.11, z: BOARD + 0.03, r: 0.2 } as const;
const VIEW = { x: -0.5, y: 2.11, w: 0.6, h: 0.44 } as const;
const DIAL = { x: -0.78, y: 1.08, z: -0.3, r: 0.1, sweep: 1.5 * Math.PI } as const;
const LAMP = { x: -0.16, y: 1.16, z: -0.42 } as const;

export interface EyeRig {
  root: THREE.Object3D;
  grips: { top: THREE.Object3D; bottom: THREE.Object3D; book: THREE.Object3D; dial: THREE.Object3D };
  /** how far the ciliary muscles are contracted, 0 to 1 */
  setSqueeze(s: number): void;
  /** the book's place in dioptres (0 far, 4 near), and how far it stands up (0 to 1) */
  setBook(d: number, up: number): void;
  /** the pupil in mm across: in the eye and in the front view */
  setPupil(mm: number): void;
  setLamp(light: number): void;
  /** where the book is on the rail for a place in dioptres, and the other way round */
  railX(d: number): number;
  railAt(x: number): number;
  /** the middle of the object looked at, in mm from the middle of the eye */
  object(what: 'tree' | 'book', d: number): Point;
  /** the rays: each a list of points in mm from the middle of the eye, and its colour */
  setRays(rays: { points: Point[]; colour: number }[]): void;
  /** what falls on the retina */
  setView(what: 'tree' | 'book', size: number, blur: number, brightness: number): void;
  /** how high the image is, as a part of that picture */
  viewSize(what: 'tree' | 'book', d: number): number;
  effects(on: boolean): void;
  /** the dial's axis in world space */
  dialAxis(centre: THREE.Vector3, axis: THREE.Vector3, zero: THREE.Vector3): void;
  sweep: number;
  /** world places for the tags of the two muscles of the iris */
  tag(name: 'circular' | 'radial', out: THREE.Vector3): THREE.Vector3;
  setLive(on: boolean): void;
  toWorld(v: THREE.Vector3): THREE.Vector3;
  up: THREE.Vector3;
  front: THREE.Vector3;
  right: THREE.Vector3;
}

const bare = <T extends THREE.BufferGeometry>(g: T): T => {
  g.deleteAttribute('uv');
  return g;
};
/** a flat band of a ring in the plane of the cut, about the middle of the eye */
const band = (r0: number, r1: number, from: number, to: number, z: number, steps = 48): THREE.BufferGeometry => new THREE.RingGeometry(r0, r1, steps, 1, from, to - from).translate(C.x, C.y, C.z + z);

/** a hollow to look into: the inside of a round surface */
function inside(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  const [p, n] = [out.attributes.position, out.attributes.normal];
  for (let i = 0; i < p.count; i += 3)
    for (const a of [p, n]) {
      const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)];
      a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1));
      a.setXYZ(i + 1, x, y, z);
    }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return out;
}

const TREE_CROWN: [x: number, y: number, r: number][] = [[0, 0.34, 0.075], [-0.055, 0.27, 0.07], [0.055, 0.265, 0.072], [0, 0.23, 0.08]];

/** draw the tree or the book on a canvas, right way up, about its middle, `size` high */
function drawObject(c: CanvasRenderingContext2D, what: 'tree' | 'book', size: number): void {
  c.save();
  if (what === 'tree') {
    const k = size / 0.4;
    c.translate(0, size / 2);
    c.fillStyle = '#7a5230';
    c.fillRect(-0.018 * k, -0.2 * k, 0.036 * k, 0.2 * k);
    c.fillStyle = '#3f8f3a';
    for (const [x, y, r] of TREE_CROWN) {
      c.beginPath();
      c.arc(x * k, -y * k, r * k, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    const [w, h] = [size * 0.86, size];
    c.fillStyle = '#22539b';
    c.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
    c.fillStyle = '#fbf7ea';
    c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = '#14213a';
    c.font = `800 ${h * 0.55}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('F', 0, -h * 0.13);
    for (let i = 0; i < 3; i++) c.fillRect(-w * 0.36, h * (0.2 + i * 0.095), w * (i === 2 ? 0.45 : 0.72), h * 0.035);
  }
  c.restore();
}

const PX = 420;

/** what falls on the retina: the picture is upside down, and blurred by adding it up over a round patch */
function paintView(c: CanvasRenderingContext2D, W: number, H: number, what: 'tree' | 'book', size: number, blur: number, brightness: number): void {
  c.save();
  c.fillStyle = '#e3b9a4';
  c.fillRect(0, 0, W, H);
  c.beginPath();
  c.ellipse(W / 2, H / 2, W * 0.47, H * 0.47, 0, 0, Math.PI * 2);
  c.clip();
  // upside down: the ground is at the top
  const ground = H * 0.5 - (size * H) / 2;
  c.fillStyle = what === 'tree' ? '#cfe6f2' : '#e9ddc6';
  c.fillRect(0, 0, W, H);
  c.fillStyle = what === 'tree' ? '#9cc37c' : '#b98a5a';
  c.fillRect(0, 0, W, ground);
  const spots: [number, number][] = [[0, 0]];
  if (blur > 0.4) for (const [n, r] of [[6, 0.45], [12, 0.95]] as const) for (let i = 0; i < n; i++) spots.push([Math.cos((i / n) * Math.PI * 2) * r * blur, Math.sin((i / n) * Math.PI * 2) * r * blur]);
  // each copy is laid over the ones before with a falling weight, so that all of them count the same
  for (const [i, [x, y]] of spots.entries()) {
    c.save();
    c.globalAlpha = 1 / (i + 1);
    if (i > 0) {
      c.fillStyle = what === 'tree' ? '#cfe6f2' : '#e9ddc6';
      c.fillRect(0, 0, W, H);
      c.fillStyle = what === 'tree' ? '#9cc37c' : '#b98a5a';
      c.fillRect(0, 0, W, ground + y);
    }
    c.translate(W / 2 + x, H / 2 + y);
    c.rotate(Math.PI);
    drawObject(c, what, size * H);
    c.restore();
  }
  // too much light washes the picture out, too little leaves it dark
  const k = Math.log2(Math.max(0.05, brightness)) / 4;
  c.globalAlpha = Math.min(0.85, Math.abs(k) * 0.95);
  c.fillStyle = k > 0 ? '#ffffff' : '#0a0d16';
  c.fillRect(0, 0, W, H);
  c.restore();
}

export function build(kit: ExhibitKit): Exhibit<EyeRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, TOP - 0.04, 0.92, 0, (TOP - 0.04) / 2, -0.54, 0x2f5d73);
  kit.steel.box(3.06, 0.04, 0.98, 0, TOP - 0.02, -0.54, 0x2a2f38);
  kit.colliders.push(boxCollider(0, 1.3, -0.55, 3.06, 2.6, 0.98));
  kit.paint.box(2.96, 2.36 - TOP, 0.03, 0, (2.36 + TOP) / 2, BOARD - 0.015, 0xc3d8de);

  // the wall of the eyeball: the white sclera, the dark choroid and the retina, open in front where the cornea sits
  const R = EYE.shell * MM;
  const r = EYE.retina * MM;
  const open = Math.PI - Math.asin(5.8 / EYE.shell);
  kit.paint.add(band(r + 0.024, R, -open, open, 0), 0xf6f3ea);
  kit.paint.add(band(r + 0.01, r + 0.024, -open, open, 0.001), 0x6b2f33);
  const seen = Math.PI - 0.95; // the retina ends behind the ciliary muscle
  kit.paint.add(band(r - 0.008, r + 0.01, -seen, seen, 0.002), 0xe8894a);
  // the outside, for whoever looks from the side
  kit.paint.add(new THREE.SphereGeometry(R, 28, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.93).translate(C.x, C.y, C.z - 0.002), 0xf6f3ea);
  // the cornea
  const cr = EYE.corneaRadius * MM;
  const cx = C.x + (EYE.cornea + EYE.corneaRadius) * MM;
  const half = Math.asin(5.8 / EYE.corneaRadius);
  kit.paint.add(new THREE.RingGeometry(cr - 0.03, cr, 24, 1, Math.PI - half, half * 2).translate(cx, C.y, C.z + 0.001), 0x7cc3e6);
  // the fovea: a small pit in the middle of the retina
  kit.paint.add(new THREE.CircleGeometry(0.026, 16).scale(0.55, 1, 1).translate(C.x + r - 0.002, C.y, C.z + 0.004), 0xb8402c);
  // the optic nerve, turned down into the cut, and the blind spot where it leaves
  const blind = -0.42;
  const out = (k: number): [number, number] => [C.x + Math.cos(blind) * k, C.y + Math.sin(blind) * k];
  const [n0, n1] = [out(r - 0.004), out(R + 0.05)];
  kit.paint.add(limb([[...n0, C.z - 0.03, 0.036], [...n1, C.z - 0.03, 0.045], [1.4, 1.31, C.z - 0.05, 0.047], [1.49, 1.29, C.z - 0.06, 0.046]].map(([a, b, c, d]) => [a, b, c, d] as [number, number, number, number]), 12, 12), 0xf2cf5b);
  kit.paint.add(new THREE.CircleGeometry(0.036, 14).scale(0.45, 1, 1).rotateZ(blind).translate(n0[0], n0[1], C.z + 0.01), 0xfff3c4);
  kit.steel.cyl(0.03, 0.05, C.y - R - TOP + 0.02, C.x + 0.12, TOP, C.z - 0.1, 0x59626e, 12);

  // names on small signs, each with a line to its part
  const word = (text: string, x: number, y: number, w: number, h: number, z: number, ground = '#fffdf4', px = PX) =>
    kit.plates.add(w, h, [x, y, z], (c, W, H) => {
      c.fillStyle = ground;
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${H * 0.74}px ${FONT}`;
      c.fillText(text, W / 2, H * 0.54, W * 0.94);
    }, { px });
  const sign = (text: string, x: number, y: number, w: number, from: [number, number], to: [number, number]): void => {
    kit.paint.box(w, 0.062, 0.012, x, y, C.z + 0.085, 0xfffdf4);
    word(text, x, y, w - 0.006, 0.056, C.z + 0.0925);
    kit.steel.beam([from[0], from[1], C.z + 0.08], [C.x + to[0], C.y + to[1], C.z + 0.03], 0.006, 0x14213a);
  };
  sign('Cornea', 0.08, 1.98, 0.2, [0.12, 1.95], [-0.52, 0.13]);
  sign('Iris', 0.05, 1.29, 0.13, [0.115, 1.3], [-0.415, -0.215]);
  sign('Lens', 0.62, 1.87, 0.14, [0.58, 1.84], [-0.29, 0.12]);
  sign('Ciliary muscle', 0.83, 2.2, 0.35, [0.66, 2.18], [-0.28, 0.32]);
  sign('Suspensory ligaments', 0.82, 1.01, 0.52, [0.6, 1.04], [-0.305, -0.235]);
  sign('Retina', 1.38, 1.93, 0.2, [1.29, 1.91], [0.36, 0.27]);
  sign('Fovea', 1.39, 1.63, 0.18, [1.3, 1.63], [r, 0.0]);
  sign('Blind spot', 1.36, 1.5, 0.27, [1.225, 1.49], [Math.cos(blind) * r, Math.sin(blind) * r]);
  sign('Optic nerve', 1.33, 1.17, 0.3, [1.34, 1.2], [0.66, -0.3]);

  // the rail with its marks: the same step for each dioptre, so the distances are not to scale
  kit.steel.box(RAIL.near - RAIL.tree + 0.28, 0.03, 0.06, (RAIL.near + RAIL.tree) / 2, RAIL.y, RAIL.z, 0x59626e);
  for (const x of [RAIL.tree + 0.02, RAIL.near + 0.04]) kit.steel.box(0.04, RAIL.y - TOP, 0.04, x, (RAIL.y + TOP) / 2, RAIL.z - 0.02, 0x59626e);
  kit.paint.box(RAIL.near - RAIL.tree + 0.28, 0.062, 0.012, (RAIL.near + RAIL.tree) / 2, RAIL.y - 0.05, RAIL.z + 0.03, 0xfffdf4);
  const railX = (d: number): number => RAIL.far + ((RAIL.near - RAIL.far) * d) / NEAR;
  word('Far away', RAIL.tree + 0.06, RAIL.y - 0.05, 0.24, 0.052, RAIL.z + 0.0375);
  for (const [d, text] of [[1, '1 m'], [2, '50 cm'], [3, '33 cm'], [4, '25 cm']] as const) word(text, railX(d), RAIL.y - 0.05, 0.17, 0.052, RAIL.z + 0.0375);
  // the tree, very far away
  kit.paint.cyl(0.014, 0.02, 0.24, RAIL.tree, C.y - HALF.tree, RAIL.z, 0x7a5230, 8);
  for (const [x, y, k] of TREE_CROWN) kit.paint.add(new THREE.IcosahedronGeometry(k, 1).translate(RAIL.tree + x, C.y - HALF.tree + y, RAIL.z), 0x3f8f3a);
  kit.paint.box(0.16, 0.012, 0.1, RAIL.tree, C.y - HALF.tree - 0.006, RAIL.z, 0x86b06a);

  // the lamp, which shines at the eye, and the plate of its dial
  kit.steel.cyl(0.05, 0.07, 0.03, LAMP.x, TOP, LAMP.z, 0x3a3f48, 14);
  kit.steel.cyl(0.013, 0.013, 0.26, LAMP.x, TOP, LAMP.z, 0x59626e, 8);
  const aim = Math.atan2(C.y - LAMP.y, C.x + EYE.cornea * MM - LAMP.x);
  const head = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(aim - Math.PI / 2).translate(LAMP.x, LAMP.y, LAMP.z);
  kit.paint.add(head(new THREE.CylinderGeometry(0.075, 0.03, 0.12, 16, 1, false)), 0xe0a52e);
  kit.paint.add(head(new THREE.CylinderGeometry(0.064, 0.064, 0.004, 16).translate(0, 0.0605, 0)), 0xfff6d8);
  kit.paint.box(0.44, 0.34, 0.03, DIAL.x, DIAL.y, DIAL.z - 0.05, 0xfffdf4);
  kit.steel.box(0.05, 0.3, 0.05, DIAL.x, TOP + 0.12, DIAL.z - 0.09, 0x59626e);
  word('Lamp', DIAL.x, DIAL.y + 0.135, 0.2, 0.055, DIAL.z - 0.034);
  word('dim', DIAL.x - 0.15, DIAL.y - 0.135, 0.12, 0.05, DIAL.z - 0.034);
  word('bright', DIAL.x + 0.145, DIAL.y - 0.135, 0.14, 0.05, DIAL.z - 0.034);

  // the iris from the front: the white of the eye and the dark behind the pupil
  kit.paint.add(new THREE.CircleGeometry(FRONT.r + 0.035, 36).translate(FRONT.x, FRONT.y, FRONT.z - 0.012), 0xf6f3ea);
  kit.paint.add(new THREE.CircleGeometry(FRONT.r, 36).translate(FRONT.x, FRONT.y, FRONT.z - 0.008), 0x07080c);
  word('Iris and pupil from the front', FRONT.x, FRONT.y - 0.262, 0.54, 0.05, BOARD + 0.004, '#c3d8de');
  word('On the retina', VIEW.x, VIEW.y - 0.247, 0.3, 0.05, BOARD + 0.004, '#c3d8de');
  // what falls on the retina: how high the image is, as a part of the picture (the picture is 1.4 times as large as the image)
  const size = (what: 'tree' | 'book', d: number): number => (2 * HALF[what] * 17) / ((EYE.node - eyeX(what === 'tree' ? RAIL.tree : railX(d))) * VIEW.h) * 1.4;
  kit.plates.add(VIEW.w, VIEW.h, [VIEW.x, VIEW.y, BOARD + 0.006], (c, W, H) => paintView(c, W, H, 'tree', size('tree', 0), 0, 1), { px: 320 });

  function eyeX(x: number): number {
    return (x - C.x) / MM;
  }

  /* ---- what moves, in one mesh ---- */
  const strand = (): THREE.BufferGeometry => bare(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 4, 8, true).translate(0, 0.5, 0));
  const knob = (s: number): Piece[] => [
    [bare(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 8).translate(0, -0.13 * s, 0)), 0x8c949e],
    [bare(new THREE.SphereGeometry(0.045, 14, 9)), 0xd9483b],
  ];
  // the iris is built with radii 1 (edge of the pupil) to 2 (its root), and bent to the size of the pupil
  const iris: Piece[] = [[bare(new THREE.RingGeometry(1, 2, 48, 1)), 0x9a6433]];
  for (let i = 0; i < 4; i++) iris.push([bare(new THREE.RingGeometry(1.03 + i * 0.075, 1.03 + i * 0.075 + 0.045, 36, 1).translate(0, 0, 0.002)), 0xc23a35]);
  for (let i = 0; i < 28; i++) iris.push([bare(new THREE.PlaneGeometry(0.58, 0.055).translate(1.66, 0, 0.002).rotateZ((i / 28) * Math.PI * 2)), 0xe79a78]);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const muscle = (): Piece[] => [[bare(new THREE.SphereGeometry(1, 14, 10)), 0xc23a35]];
  const works = new Puppet('body-eye-works', {
    // the hollow of the eyeball and of the cornea: they stay where they are, but here they are smooth
    hollow: [
      [bare(inside(new THREE.SphereGeometry(r, 32, 9, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.92)).translate(C.x, C.y, C.z)), 0xffe9df],
      [bare(inside(new THREE.SphereGeometry(cr - 0.004, 20, 8, 0, Math.PI, 0, half).rotateZ(Math.PI / 2).rotateX(Math.PI)).translate(cx, C.y, C.z)), 0xd8edf5],
    ],
    lens: [[bare(new THREE.SphereGeometry(1, 24, 14)), 0xa9dcf2]],
    muscleTop: muscle(),
    muscleBottom: muscle(),
    irisTop: [[bare(new THREE.BoxGeometry(0.026, 1, 0.05).translate(0, 0.5, 0)), 0x9a6433]],
    irisBottom: [[bare(new THREE.BoxGeometry(0.026, 1, 0.05).translate(0, 0.5, 0)), 0x9a6433]],
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`strand${i}`, [[strand(), 0x3d5a80]] as Piece[]])),
    knobTop: knob(1),
    knobBottom: knob(-1),
    iris,
    book: [
      [bare(new THREE.BoxGeometry(0.02, 0.3, 0.26).translate(0, 0.15, 0)), 0x22539b],
      [bare(new THREE.BoxGeometry(0.012, 0.28, 0.24).translate(0.012, 0.15, 0)), 0xfbf7ea],
      ...[0.23, 0.2, 0.17, 0.14, 0.11, 0.08, 0.05].map((y, i): Piece => [bare(new THREE.BoxGeometry(0.003, 0.009, i % 3 === 2 ? 0.12 : 0.19).translate(0.019, y, 0)), 0x14213a]),
    ],
    slide: [[bare(new THREE.BoxGeometry(0.12, 0.05, 0.12)), 0xd9483b]],
    dial: [
      [bare(new THREE.CylinderGeometry(DIAL.r, DIAL.r * 1.06, 0.04, 28).rotateX(Math.PI / 2)), 0xd9483b],
      [bare(new THREE.BoxGeometry(0.016, DIAL.r * 0.8, 0.012).translate(0, DIAL.r * 0.52, 0.024)), 0xfffdf4],
    ],
  }, material);
  object.add(works.mesh);

  const grips = { top: grip(0.13, 0.13, 0.13), bottom: grip(0.13, 0.13, 0.13), book: grip(0.24, 0.36, 0.24), dial: grip(0.24, 0.24, 0.1) };
  grips.dial.position.set(DIAL.x, DIAL.y, DIAL.z);
  object.add(...Object.values(grips));

  const bent = new THREE.Vector3();
  const rig: EyeRig = {
    root: object,
    grips,
    setSqueeze(s) {
      const mix = (a: number, b: number): number => a + (b - a) * s;
      const inner = mix(MUSCLE.relaxed, MUSCLE.contracted);
      const wide = mix(LENS.wide, LENS.narrow);
      works.at('lens', C.x + LENS_X, C.y, C.z, 0, 0, 0, mix(LENS.thin, LENS.thick), wide, 0.05);
      // a strand keeps its length: when its ends come nearer it hangs in a curve
      const gap = inner - wide + 0.004;
      const sag = Math.sqrt(Math.max(0, 4 * (STRAND / gap - 1))) * (gap / Math.PI);
      for (const side of [1, -1]) {
        works.at(side > 0 ? 'muscleTop' : 'muscleBottom', C.x + LENS_X, C.y + (side * (MUSCLE.wall + inner)) / 2, C.z, 0, 0, 0, mix(0.042, 0.052), (MUSCLE.wall - inner) / 2, 0.045);
        works.at(side > 0 ? 'knobTop' : 'knobBottom', C.x + LENS_X, C.y + side * (KNOB.out - KNOB.travel * s), C.z, 0, 0, 0);
        (side > 0 ? grips.top : grips.bottom).position.set(C.x + LENS_X, C.y + side * (KNOB.out - KNOB.travel * s), C.z);
        for (let i = 0; i < 3; i++) {
          const lean = (i - 1) * 0.03;
          works.bend(`strand${(side > 0 ? 0 : 3) + i}`, (p) => {
            const t = p.y;
            bent.set(C.x + LENS_X + p.x + lean * (1 - 0.5 * t) + Math.sin(Math.PI * t) * sag * (i === 1 ? 0.7 : Math.sign(lean)), C.y + side * (wide - 0.004 + gap * t), C.z + 0.045 + p.z);
            p.copy(bent);
          });
        }
      }
    },
    setBook(d, up) {
      const bookX = railX(d);
      const foot = C.y - HALF.book;
      works.at('slide', bookX, foot - 0.03, RAIL.z);
      works.at('book', bookX, foot, RAIL.z, (1 - up) * 1.45, -0.62, 0);
      grips.book.position.set(bookX, foot + (up > 0.5 ? 0.13 : 0), RAIL.z + (up > 0.5 ? 0 : 0.08));
    },
    setPupil(mm) {
      const edge = (mm / 2) * MM;
      works.at('irisTop', C.x + IRIS.x, C.y + edge, C.z, 0, 0, 0, 1, IRIS.root - edge, 1);
      works.at('irisBottom', C.x + IRIS.x, C.y - edge, C.z, 0, 0, Math.PI, 1, IRIS.root - edge, 1);
      // the front view: 12 mm across the whole iris
      const inner = (FRONT.r * mm) / 12;
      works.bend('iris', (p) => {
        const far = Math.hypot(p.x, p.y);
        const to = inner + (FRONT.r - inner) * (far - 1);
        p.set(FRONT.x + (p.x / far) * to, FRONT.y + (p.y / far) * to, FRONT.z + p.z);
      });
    },
    setLamp(light) {
      works.at('dial', DIAL.x, DIAL.y, DIAL.z, 0, 0, (0.5 - light) * DIAL.sweep);
      if (glow) {
        glow.scale.setScalar(0.12 + 0.42 * light);
        glow.material.opacity = 0.12 + 0.8 * light;
      }
    },
    railX,
    railAt: (x) => THREE.MathUtils.clamp(((x - RAIL.far) / (RAIL.near - RAIL.far)) * NEAR, 0, NEAR),
    object: (what, d) => [eyeX(what === 'tree' ? RAIL.tree : railX(d)), HALF[what] / MM],
    setRays(list) {
      if (!beams) return;
      let n = 0;
      for (const { points, colour } of list)
        for (let i = 1; i < points.length && n < beams.count; i++, n++) {
          const a = put.set(C.x + points[i - 1][0] * MM, C.y + points[i - 1][1] * MM, RAYS);
          const dx = (points[i][0] - points[i - 1][0]) * MM;
          const dy = (points[i][1] - points[i - 1][1]) * MM;
          const long = Math.hypot(dx, dy);
          m.compose(a, turn.setFromAxisAngle(OUT, Math.atan2(dy, dx) - Math.PI / 2), wide.set(1, long, 1));
          beams.setMatrixAt(n, m);
          beams.setColorAt(n, tone.set(colour));
        }
      for (; n < beams.count; n++) beams.setMatrixAt(n, m.makeScale(0, 0, 0));
      beams.instanceMatrix.needsUpdate = true;
      if (beams.instanceColor) beams.instanceColor.needsUpdate = true;
    },
    setView(what, height, blur, brightness) {
      if (!screen) return;
      const key = `${what} ${height.toFixed(3)} ${blur.toFixed(1)} ${brightness.toFixed(2)}`;
      if (key === painted) return;
      painted = key;
      const canvas = screen.image as HTMLCanvasElement;
      paintView(canvas.getContext('2d')!, canvas.width, canvas.height, what, height, blur, brightness);
      screen.needsUpdate = true;
    },
    viewSize: size,
    effects,
    dialAxis(centre, axis, zero) {
      rig.toWorld(centre.set(DIAL.x, DIAL.y, DIAL.z));
      axis.copy(rig.front);
      zero.copy(rig.up);
    },
    sweep: DIAL.sweep,
    tag(name, out) {
      // under the picture of the iris, in the room between the tree and the book
      return rig.toWorld(out.set(-0.92, name === 'radial' ? 1.61 : 1.39, RAIL.z));
    },
    setLive(on) {
      material.emissive.setHex(on ? 0x100a08 : 0x000000);
      object.updateWorldMatrix(true, false);
      rig.up.set(0, 1, 0).transformDirection(object.matrixWorld);
      rig.front.set(0, 0, 1).transformDirection(object.matrixWorld);
      rig.right.set(1, 0, 0).transformDirection(object.matrixWorld);
    },
    toWorld(v) {
      object.updateWorldMatrix(true, false);
      return v.applyMatrix4(object.matrixWorld);
    },
    up: new THREE.Vector3(0, 1, 0),
    front: new THREE.Vector3(0, 0, 1),
    right: new THREE.Vector3(1, 0, 0),
  };

  /* ---- made for an experiment and freed after it: the rays, the picture on the retina, and the light of the lamp ---- */
  const OUT = new THREE.Vector3(0, 0, 1);
  const [m, turn, put, wide, tone] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];
  let beams: THREE.InstancedMesh | null = null;
  let screen: THREE.CanvasTexture | null = null;
  let painted = '';
  let glow: THREE.Sprite | null = null;
  let extra: THREE.Group | null = null;
  function effects(on: boolean): void {
    if (on === !!extra) return;
    if (!on) {
      extra!.removeFromParent();
      extra!.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.material) return;
        if (o !== glow) mesh.geometry.dispose(); // sprites share one geometry
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      beams?.dispose();
      extra = beams = screen = glow = null;
      return;
    }
    extra = new THREE.Group();
    const thin = new THREE.CylinderGeometry(0.0042, 0.0042, 1, 6, 1, true).translate(0, 0.5, 0);
    beams = new THREE.InstancedMesh(thin, new THREE.MeshBasicMaterial({ toneMapped: false }), 18);
    beams.frustumCulled = false;
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 220;
    screen = new THREE.CanvasTexture(canvas);
    screen.colorSpace = THREE.SRGBColorSpace;
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(VIEW.w, VIEW.h).translate(VIEW.x, VIEW.y, BOARD + 0.016), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }));
    const spot = document.createElement('canvas');
    spot.width = spot.height = 64;
    const c = spot.getContext('2d')!;
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,250,225,1)');
    g.addColorStop(0.25, 'rgba(255,238,170,0.75)');
    g.addColorStop(1, 'rgba(255,225,130,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glow.position.set(LAMP.x + Math.cos(aim) * 0.09, LAMP.y + Math.sin(aim) * 0.09, LAMP.z + 0.03);
    extra.add(beams, picture, glow);
    object.add(extra);
    painted = '';
  }

  rig.setSqueeze(0);
  rig.setBook(0, 0);
  rig.setPupil(pupilFor(0.5));
  rig.setLamp(0.5);

  return {
    object,
    rig,
    // from further back than the other two, with a longer lens: a narrow phone then still gets the tree and the names in
    shot: { position: [0, 1.7, 3.0], target: [0, 1.7, -0.6], fov: 48.9 },
    dispose() {
      effects(false);
      works.dispose();
      for (const g of Object.values(grips)) {
        g.geometry.dispose();
        (g.material as THREE.Material).dispose();
      }
    },
  };
}
