// The moxa bench. On the left are a basket of dried mugwort leaves, a mortar with its pestle and a bamboo sieve over a
// bowl. In the middle a sheet of mulberry paper lies ready to be rolled, with a pot of glue and a spirit lamp behind it.
// On the right a model arm lies on a cushion under an upright rail with a scale in cm, where the lit stick is held, and
// a patch on the skin measures the temperature. A sheet of shiny foil lies beside it. The screen draws the readings.
// The things to handle are drawn 1.6 times life size, and the scale with them.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU, clamp, rng } from '../../../core/math';
import { glowTex } from '../../../core/textures';
import type { Exhibit } from '../../../core/types';
import { MOXA } from '../../../stations/data/tcm/tcm-moxibustion';
import type { Reading } from '../../../stations/sims/tcm/tcm-moxibustion.model';
import { BODY, FONT } from '../../campus/base/signs';
import { grip } from '../../fair/pieces';
import type { ExhibitKit } from '../../hall';
import { buildArm, armTop } from '../../tcm/limb';
import { ZH } from '../../tcm/signs';
import { fitText } from '../../../core/lettering';

type V3 = [number, number, number];

/** the top of the bench */
const T = 0.86;
/** metres on the bench for 1 cm */
const CM = 0.016;
const S = CM * 100;
/** the arm: where the middle of its wrist crease is */
const ARM = { x: 0.86, y: T + 0.075, z: -0.34, long: 0.15 } as const;
/** the patch, in cm from the wrist crease, and the height of the skin there */
const PATCH = 5;
const SKIN_Y = ARM.y + (armTop(-PATCH / 100, 0) ?? 0.02) * S;

/** Where things stand while nobody handles them, and where they are used. */
export const SPOT = {
  top: T,
  basket: new THREE.Vector3(-1.03, T, -0.34),
  mortar: new THREE.Vector3(-0.72, T, -0.36),
  sieve: new THREE.Vector3(-0.36, T + 0.105, -0.34),
  /** the paper: the middle of the edge nearest to the visitor, and its size: 26 cm to roll, 20 cm wide */
  paper: new THREE.Vector3(0.07, T + 0.004, -0.17),
  long: 26 * CM,
  wide: 20 * CM,
  brush: new THREE.Vector3(0.325, T + 0.035, -0.18),
  lamp: new THREE.Vector3(0.38, T, -0.56),
  flame: new THREE.Vector3(0.38, T + 0.135, -0.56),
  /** the skin under the tip */
  skin: new THREE.Vector3(ARM.x - PATCH * CM, SKIN_Y, ARM.z),
  foil: new THREE.Vector3(0.535, T + 0.006, -0.38),
  /** the top and bottom of the pestle's stroke, above the mortar's place */
  pestle: { up: 0.19, down: 0.052 },
} as const;
/** the radius of the finished stick, 1.5 cm across */
const R = 0.75 * CM;
const STICK = 20 * CM;
/** how far above the tip the clamp holds the stick */
export const HANG = 0.12;

const SCREEN = { x: 0.02, y: T + 0.31, z: -0.76, w: 0.8, h: 0.4, tilt: -0.14 } as const;
const PX = { w: 880, h: 440 } as const;
const RAIL = { x: SPOT.skin.x, z: -0.52 } as const;
const BOARD = { x: 0, y: 1.78, w: 1.7, h: 0.52, z: -0.8 } as const;

const TIMBER = 0x8a5b36;
const DARK = 0x4a2a1b;
const BRASS = 0xd8ab4e;
const STONE = 0x8f9290;
const CREAM = 0xf3ead2;
const INK = '#14213a';

export type Mover = 'pestle' | 'heap' | 'bundle' | 'sieve' | 'sifted' | 'floss' | 'sheet' | 'layer' | 'roll' | 'brush' | 'stick' | 'clamp' | 'foil' | 'patch';

export interface MoxaView {
  mode: 'make' | 'heat';
  mass: number;
  grade: number;
  /** what the sieve still has to lose, for the bar: the masses so far */
  round: number;
  temperature: number;
  distance: number;
  readings: Reading[];
  foil: boolean;
}

export interface MoxaRig {
  root: THREE.Object3D;
  grips: Record<'leaves' | 'pestle' | 'sieve' | 'floss' | 'layer' | 'edge' | 'brush' | 'stick' | 'foil', THREE.Object3D>;
  views: Record<'pound' | 'paper' | 'light' | 'heat', { position: V3; target: V3; fov: number }>;
  /** Stand a moving piece at a place, turned and stretched; `null` puts it away. */
  put(what: Mover, at: THREE.Vector3 | null, turn?: THREE.Euler, size?: V3): void;
  colour(what: Mover, colour: THREE.Color): void;
  /** the height of the tip above the bench for a distance from the skin in cm, and back */
  tipAt(distance: number, out: THREE.Vector3): THREE.Vector3;
  distanceAt(y: number): number;
  /** the glowing tip, 0 to 1, and where it is */
  setEmber(glow: number, at: THREE.Vector3): void;
  setFlame(size: number): void;
  /** green dust under the sieve: a burst for each shake */
  dust(amount: number): void;
  /** smoke that rises from the tip, and the streaks that stand for infrared radiation; `blocked` is the foil's height, or null */
  air(dt: number, smoke: number, heat: number, tip: THREE.Vector3, blocked: number | null): void;
  draw(view: MoxaView): void;
  tags: Record<'screen' | 'skin', THREE.Object3D>;
  setLive(on: boolean): void;
}

const piece = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
  const f = g.index ? g.toNonIndexed() : g;
  f.deleteAttribute('uv');
  return tint(f, colour);
};
const lathe = (pts: [number, number][], sides: number): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), sides);

/** A dried mugwort leaf, deeply cut into lobes, a little curled, about `long` metres. Dull green above and grey-white below. */
function leaf(long: number, curl: number): THREE.BufferGeometry[] {
  const half: [number, number][] = [[0, 0.012], [0.22, 0.03], [0.3, 0.17], [0.42, 0.21], [0.4, 0.06], [0.52, 0.08], [0.62, 0.23], [0.74, 0.2], [0.68, 0.06], [0.8, 0.09], [0.9, 0.09], [1, 0]];
  const pos: number[] = [];
  const at = ([x, y]: [number, number], s: number, d: number): V3 => [x * long, curl * long * (x * x * 0.8 + (y * 3) ** 2 * 0.7) + d, s * y * long];
  for (const d of [0.0006, -0.0006])
    for (const s of [1, -1])
      for (let i = 0; i < half.length - 1; i++) {
        const mid = (p: [number, number]): [number, number] => [p[0], 0];
        const [a, b] = [half[i], half[i + 1]];
        const quad: V3[] = [at(mid(a), s, d), at(a, s, d), at(b, s, d), at(mid(a), s, d), at(b, s, d), at(mid(b), s, d)];
        pos.push(...((s > 0) === d > 0 ? quad : [...quad].reverse()).flat());
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const n = pos.length / 3;
  const col = new Float32Array(n * 3);
  const [top, under] = [new THREE.Color(0x7d8a5c), new THREE.Color(0xc3c7b2)];
  for (let i = 0; i < n; i++) (i < n / 2 ? top : under).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return [g];
}

/** A heap of leaves round a point. */
function leaves(count: number, spread: number, high: number, long: number, seed: number): THREE.BufferGeometry[] {
  const r = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = i * 2.4 + r();
    const d = spread * Math.sqrt((i + 0.3) / count);
    const [g] = leaf(long * (0.8 + r() * 0.4), 0.25 + r() * 0.35);
    return place(g, Math.cos(a) * d, high * (1 - (d / spread) ** 2 * 0.8) + r() * 0.01, Math.sin(a) * d, (r() - 0.5) * 0.9 + (r() > 0.6 ? Math.PI : 0), r() * TAU, (r() - 0.5) * 0.8);
  });
}

/** A soft lump, one unit across, white with grey hollows, to be coloured and stretched. */
function lump(seed: number, rough: number, detail = 3): THREE.BufferGeometry {
  const r = rng(seed);
  const waves = Array.from({ length: 9 }, () => ({ k: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(30), p: r() * TAU }));
  const g = new THREE.IcosahedronGeometry(0.5, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let s = 0;
    for (const w of waves) s += Math.sin(v.dot(w.k) + w.p);
    s /= waves.length;
    p.setXYZ(i, v.x * (1 + s * rough), v.y * (1 + s * rough), v.z * (1 + s * rough));
    const shade = clamp(0.84 + s * 0.45, 0.5, 1);
    col.set([shade, shade, shade], i * 3);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A flat, uneven layer of floss: one unit wide and high, and one long from the far edge towards the visitor. */
function wadding(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, 14, 1, 20).translate(0, 0, 0.5);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const wave = (x: number, z: number, k: number) => Math.sin(x * 17 * k + z * 9 + k) * Math.sin(z * 23 * k - x * 6 + 2 * k);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const edge = Math.min(0.5 - Math.abs(x), 0.5 - Math.abs(z - 0.5));
    const n = 0.6 * wave(x, z, 1) + 0.4 * wave(x, z, 2.3);
    // a ragged outline, a rounded rim and an uneven top
    const pull = edge < 0.01 ? 1 - 0.035 * (1 + n) : 1;
    p.setXYZ(i, x * pull, y > 0 ? (edge < 0.01 ? 0.1 : 0.5) + n * 0.3 : 0, 0.5 + (z - 0.5) * pull);
    const shade = clamp(0.9 + n * 0.16, 0.6, 1);
    col.set([shade, shade, shade], i * 3);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function build(kit: ExhibitKit): Exhibit<MoxaRig> {
  const object = new THREE.Group();

  /* ================================================================ what never moves */
  kit.timber.add(place(roundedBox(2.44, 0.05, 0.78, 0.016, 1), 0, T - 0.025, -0.41), TIMBER, 'turn');
  for (const s of [-1, 1]) {
    for (const z of [-0.08, -0.74]) kit.timber.box(0.07, T - 0.05, 0.07, s * 1.14, (T - 0.05) / 2, z, DARK);
    kit.timber.box(0.04, 0.09, 0.62, s * 1.14, T - 0.095, -0.41, DARK);
  }
  kit.timber.box(2.22, 0.09, 0.035, 0, T - 0.095, -0.08, DARK, 0, 'turn');
  // a shelf below with sacks of leaves
  kit.timber.box(2.22, 0.03, 0.6, 0, 0.24, -0.41, TIMBER, 0, 'turn');
  for (const [x, w, h] of [[-0.8, 0.4, 0.34], [-0.34, 0.36, 0.3], [0.62, 0.42, 0.33]] as const) {
    kit.paint.add(place(roundedBox(w, h, 0.36, 0.1, 3), x, 0.255 + h / 2, -0.4), 0xb8a888);
    kit.paint.add(place(new THREE.TorusGeometry(0.06, 0.012, 5, 12), x, 0.255 + h, -0.4, Math.PI / 2), 0x8a5b36);
  }
  kit.colliders.push(boxCollider(0, 0.75, -0.41, 2.46, 1.5, 0.8));

  // the board on its two posts, and a paper lantern that lights the bench in the evening
  for (const s of [-1, 1]) {
    kit.timber.box(0.055, 2.16, 0.055, s * (BOARD.w / 2 + 0.028), 1.08, BOARD.z, DARK);
    kit.colliders.push(cylinderCollider(s * (BOARD.w / 2 + 0.028), BOARD.z, 0.08, 2.1));
  }
  kit.timber.box(BOARD.w + 0.5, 0.05, 0.1, 0, 2.16, BOARD.z, DARK, 0, 'turn');
  kit.timber.box(BOARD.w, 0.035, 0.05, 0, BOARD.y - BOARD.h / 2 - 0.018, BOARD.z, DARK, 0, 'turn');
  kit.paint.box(BOARD.w, BOARD.h, 0.022, 0, BOARD.y, BOARD.z - 0.008, 0xefe4cb);
  kit.plates.add(BOARD.w, BOARD.h, [0, BOARD.y, BOARD.z + 0.005], drawBoard, { px: 440 });
  for (const s of [-1, 1]) {
    const x = s * (BOARD.w / 2 + 0.2);
    kit.timber.beam([x, 2.14, BOARD.z], [x, 2.02, BOARD.z], 0.008, DARK);
    kit.lamp.add(place(new THREE.SphereGeometry(0.1, 14, 10), x, 1.93, BOARD.z, 0, 0, 0, [1, 0.95, 1]), 0xfff0d2);
    for (const y of [2.02, 1.84]) kit.paint.cyl(0.045, 0.045, 0.02, x, y - 0.01, BOARD.z, 0xb3322e, 12);
  }

  /* ---- the basket of leaves ---- */
  const B = SPOT.basket;
  kit.timber.add(place(lathe([[0, 0.008], [0.095, 0.008], [0.1, 0], [0.135, 0.07], [0.138, 0.074], [0.13, 0.076], [0.094, 0.014], [0, 0.014]], 20), B.x, B.y, B.z), 0xc79f5e);
  for (const [r, y] of [[0.112, 0.024], [0.124, 0.047], [0.137, 0.073]] as const) kit.timber.add(place(new THREE.TorusGeometry(r, 0.005, 4, 24), B.x, B.y + y, B.z, Math.PI / 2), 0xa87f45);
  // (a leaf has two colours, which are its own: the batch takes them as they are)
  const own = (g: THREE.BufferGeometry) => {
    const c = g.attributes.color as THREE.BufferAttribute;
    let i = 0;
    kit.paint.add(g, 0xffffff, 'box', (_p, out) => out.fromBufferAttribute(c, i++));
  };
  for (const g of leaves(40, 0.1, 0.075, 0.115, 5)) own(g.translate(B.x, B.y + 0.012, B.z));

  /* ---- the mortar ---- */
  const M = SPOT.mortar;
  kit.stone.add(place(lathe([[0, 0], [0.075, 0], [0.085, 0.012], [0.07, 0.03], [0.095, 0.06], [0.118, 0.13], [0.122, 0.15], [0.108, 0.152], [0.1, 0.13], [0.078, 0.075], [0.04, 0.042], [0, 0.036]], 26), M.x, M.y, M.z), STONE);

  /* ---- the bowl under the sieve ---- */
  const V = SPOT.sieve;
  kit.paint.add(place(lathe([[0, 0.01], [0.055, 0.01], [0.06, 0], [0.068, 0.002], [0.12, 0.05], [0.142, 0.088], [0.137, 0.09], [0.112, 0.054], [0.06, 0.018], [0, 0.016]], 26), V.x, T, V.z), 0xf1efe8);
  kit.paint.add(place(new THREE.TorusGeometry(0.1395, 0.0035, 5, 28), V.x, T + 0.0885, V.z, Math.PI / 2), 0x2f5487);
  // green dust that has fallen through already
  kit.paint.add(place(new THREE.SphereGeometry(0.07, 14, 6, 0, TAU, 0, 1.2), V.x, T - 0.028, V.z, 0, 0, 0, [1, 0.8, 1]), 0x7f8a52);

  /* ---- a board under the paper, the pot of glue, the spirit lamp ---- */
  const P = SPOT.paper;
  kit.timber.add(place(roundedBox(SPOT.wide + 0.05, 0.012, SPOT.long + 0.05, 0.005, 1), P.x, T + 0.001, P.z - SPOT.long / 2), 0xb98a5a, 'turn');
  kit.paint.add(place(lathe([[0, 0], [0.03, 0], [0.036, 0.008], [0.036, 0.04], [0.031, 0.043], [0.029, 0.035], [0, 0.032]], 16), SPOT.brush.x + 0.01, T, SPOT.brush.z - 0.12), 0x8fb39a);
  kit.paint.cyl(0.029, 0.029, 0.004, SPOT.brush.x + 0.01, T + 0.032, SPOT.brush.z - 0.12, CREAM, 14);
  const L = SPOT.lamp;
  kit.steel.add(place(lathe([[0, 0], [0.042, 0], [0.05, 0.01], [0.05, 0.03], [0.036, 0.055], [0.014, 0.066], [0.014, 0.078], [0.009, 0.08], [0, 0.08]], 20), L.x, L.y, L.z), BRASS);
  kit.paint.cyl(0.0055, 0.0055, 0.018, L.x, L.y + 0.078, L.z, 0xf1efe8, 8);

  /* ---- the arm on its cushion, with the rail behind it ---- */
  kit.paint.add(place(roundedBox(0.42, 0.055, 0.24, 0.024, 2), ARM.x + 0.02, T + 0.026, ARM.z), 0x2f6f7a);
  const arm = buildArm(false, 0.0066, ARM.long);
  const skin = arm.geometry.toNonIndexed();
  arm.geometry.dispose();
  own(place(skin, ARM.x, ARM.y, ARM.z, 0, 0, 0, S));
  const cap = ARM.x - ARM.long * S;
  kit.timber.add(place(new THREE.CylinderGeometry(1, 1, 0.035, 24), cap - 0.008, ARM.y + 0.003, ARM.z, 0, 0, Math.PI / 2, [0.046, 1, 0.063]), DARK);
  const skinY = SKIN_Y;
  // the rail with the scale: 0 is level with the skin
  const top = skinY + MOXA.far * CM + 0.1;
  kit.steel.box(0.022, top - T, 0.012, RAIL.x, (T + top) / 2, RAIL.z, 0xa7adb5);
  kit.steel.add(place(roundedBox(0.16, 0.02, 0.1, 0.006, 1), RAIL.x, T + 0.01, RAIL.z), 0x59626e);
  const scale = { h: (MOXA.far + 1) * CM, w: 0.075 };
  kit.paint.box(scale.w + 0.008, scale.h + 0.008, 0.006, RAIL.x - 0.052, skinY + scale.h / 2 - 0.5 * CM, RAIL.z + 0.006, 0x20262c);
  kit.plates.add(scale.w, scale.h, [RAIL.x - 0.052, skinY + scale.h / 2 - 0.5 * CM, RAIL.z + 0.0105], drawScale, { px: 1500 });

  /* ---- the screen's case ---- */
  const face = new THREE.Matrix4().makeRotationX(SCREEN.tilt).setPosition(SCREEN.x, SCREEN.y, SCREEN.z);
  kit.paint.add(roundedBox(SCREEN.w + 0.05, SCREEN.h + 0.05, 0.03, 0.012, 1).translate(0, 0, -0.019).applyMatrix4(face), 0x20262c);
  for (const s of [-1, 1]) kit.steel.box(0.03, SCREEN.y - SCREEN.h / 2 - T, 0.02, SCREEN.x + s * 0.26, (T + SCREEN.y - SCREEN.h / 2) / 2, SCREEN.z + 0.01, 0x8b929b);

  /* ================================================================ what moves: one batch, one draw call */
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
  const net = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.0195);
  const chord = (d: number) => 2 * Math.sqrt(Math.max(0, 0.126 ** 2 - d * d));
  const paperRoll = () => new THREE.CylinderGeometry(R, R, STICK, 20, 1, true).rotateZ(Math.PI / 2);
  const shapes: Record<Mover, THREE.BufferGeometry[]> = {
    // its foot is the origin
    pestle: [piece(lathe([[0, 0], [0.034, 0.004], [0.04, 0.022], [0.03, 0.06], [0.019, 0.1], [0.0175, 0.22], [0.024, 0.262], [0.02, 0.285], [0, 0.29]], 16), 0xa9824f)],
    heap: [lump(3, 0.35)],
    bundle: leaves(9, 0.04, 0.035, 0.1, 11),
    sieve: [
      piece(new THREE.CylinderGeometry(0.132, 0.128, 0.05, 28, 1, true), 0xcaa468),
      piece(new THREE.TorusGeometry(0.131, 0.005, 5, 28).rotateX(Math.PI / 2).translate(0, 0.025, 0), 0xa87f45),
      ...net.flatMap((d) => [piece(new THREE.BoxGeometry(chord(d), 0.0016, 0.0022).translate(0, -0.022, d), 0xb99558), piece(new THREE.BoxGeometry(0.0022, 0.0016, chord(d)).translate(d, -0.0212, 0), 0xb99558)]),
      ...[-1, 1].map((s) => piece(roundedBox(0.045, 0.018, 0.05, 0.007, 1).translate(s * 0.146, 0.01, 0), 0xa87f45)),
    ],
    sifted: [lump(7, 0.3)],
    floss: [lump(9, 0.28)],
    // one unit long, from the far edge towards the visitor
    sheet: [piece(new THREE.BoxGeometry(SPOT.wide, 0.0016, 1).translate(0, 0, 0.5), CREAM)],
    layer: [wadding()],
    roll: [piece(paperRoll(), 0xeadfc0), ...[-1, 1].map((s) => piece(new THREE.CircleGeometry(R * 0.96, 16).rotateY((s * Math.PI) / 2).translate((s * STICK) / 2, 0, 0), 0xb7ad84))],
    brush: [piece(new THREE.CylinderGeometry(0.0055, 0.0045, 0.15, 8).translate(0, 0.095, 0), 0x8a5b36), piece(new THREE.CylinderGeometry(0.0075, 0.0055, 0.018, 8).translate(0, 0.02, 0), 0xc9d0d6), piece(new THREE.ConeGeometry(0.0085, 0.028, 8).rotateX(Math.PI).translate(0, 0.0, 0), 0xf4efe0)],
    // upright, with the tip that burns at the origin
    stick: [
      piece(new THREE.CylinderGeometry(R, R, STICK - 0.012, 20, 1, true).translate(0, STICK / 2 + 0.006, 0), 0xeadfc0),
      piece(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.09, 20, 1, true).translate(0, STICK * 0.66, 0), 0xb3322e),
      piece(new THREE.CircleGeometry(R * 0.96, 16).rotateX(-Math.PI / 2).translate(0, STICK, 0), 0xb7ad84),
      piece(new THREE.CylinderGeometry(R * 0.99, R * 0.82, 0.013, 18).translate(0, 0.0065, 0), 0x3b3631),
    ],
    clamp: [
      piece(new THREE.BoxGeometry(0.036, 0.04, 0.03), 0x2b3037),
      piece(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 8).rotateX(Math.PI / 2).translate(0, 0, 0.08), 0xa7adb5),
      piece(new THREE.TorusGeometry(R + 0.005, 0.005, 6, 18).rotateX(Math.PI / 2).translate(0, 0, -RAIL.z + ARM.z), 0xa7adb5),
      piece(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 12).rotateZ(Math.PI / 2).translate(0.03, 0, 0), 0xc8322a),
      // a rod down to the height of the tip, with a red pointer that shows it on the scale from wherever one looks
      piece(new THREE.BoxGeometry(0.007, HANG, 0.004).translate(0, -HANG / 2, 0.0145), 0xa7adb5),
      piece(new THREE.CylinderGeometry(0.009, 0.009, 0.005, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1.7, 0.8, 1).translate(-0.011, -HANG, 0.0165), 0xc8322a),
    ],
    foil: [piece(new THREE.BoxGeometry(0.17, 0.0024, 0.15), 0xe4e8ec), piece(roundedBox(0.07, 0.012, 0.05, 0.005, 1).translate(-0.115, 0, 0), 0x2b3037)],
    patch: [piece(new THREE.CylinderGeometry(0.019, 0.02, 0.004, 24), 0xffffff)],
  };
  const ids = Object.keys(shapes) as Mover[];
  const geos = ids.map((k) => (shapes[k].length > 1 ? merge(shapes[k]) : shapes[k][0]));
  for (const g of geos) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  const flat = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const movers = new THREE.BatchedMesh(ids.length, flat.reduce((n, g) => n + g.attributes.position.count, 0), 0, matte);
  const slot = {} as Record<Mover, number>;
  ids.forEach((k, i) => (slot[k] = movers.addInstance(movers.addGeometry(flat[i]))));
  const white = new THREE.Color(1, 1, 1);
  for (const k of ids) movers.setColorAt(slot[k], white);
  for (const list of [geos, flat, ...Object.values(shapes)]) for (const g of list) g.dispose();
  movers.frustumCulled = false;
  movers.perObjectFrustumCulled = false;
  movers.sortObjects = false;
  movers.receiveShadow = true;
  object.add(movers);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const col = new THREE.Color();
  const level = new THREE.Euler();

  /* ---- grips: one for each thing, carried with it ---- */
  const unseen = new THREE.MeshBasicMaterial({ visible: false });
  const hold = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.Object3D => {
    const node = new THREE.Object3D();
    node.add(grip(unseen, w, h, d, x, y, z));
    object.add(node);
    return node;
  };
  const grips: MoxaRig['grips'] = {
    leaves: hold(0.26, 0.14, 0.26, 0, 0.07, 0),
    pestle: hold(0.12, 0.26, 0.12, 0, 0.17, 0),
    sieve: hold(0.32, 0.09, 0.28, 0, 0.01, 0),
    floss: hold(0.17, 0.12, 0.17, 0, 0, 0),
    layer: hold(SPOT.wide, 0.05, SPOT.long, 0, 0.02, 0),
    edge: hold(SPOT.wide + 0.03, 0.06, 0.09, 0, 0.015, 0),
    brush: hold(0.08, 0.2, 0.08, 0, 0.08, 0),
    stick: hold(0.07, STICK, 0.07, 0, STICK / 2, 0),
    foil: hold(0.26, 0.05, 0.17, -0.03, 0, 0),
  };
  grips.leaves.position.copy(B);
  grips.sieve.position.copy(V);
  grips.layer.position.set(P.x, P.y, P.z - SPOT.long / 2);
  const carried: Partial<Record<Mover, THREE.Object3D>> = { pestle: grips.pestle, sieve: grips.sieve, floss: grips.floss, roll: grips.edge, brush: grips.brush, stick: grips.stick, foil: grips.foil };

  /* ---- the screen ---- */
  const canvas = document.createElement('canvas');
  canvas.width = PX.w;
  canvas.height = PX.h;
  const paint = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h).translate(0, 0, 0.0005).applyMatrix4(face), new THREE.MeshBasicMaterial({ map, toneMapped: false, color: 0xe6e6e6 }));
  object.add(glass);

  /* ---- what is there only while the station is open: the glow, the flame, dust, smoke and streaks ---- */
  interface Live {
    group: THREE.Group;
    ember: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    halo: THREE.Sprite;
    flame: THREE.Sprite;
    dust: THREE.InstancedMesh;
    smoke: THREE.InstancedMesh;
    rays: THREE.InstancedMesh;
    maps: THREE.Texture[];
  }
  let live: Live | null = null;
  const DUST = 60;
  const SMOKE = 26;
  const RAYS = 28;
  const grains = Array.from({ length: DUST }, () => ({ t: 9, x: 0, z: 0, fall: 1 }));
  const puffs = Array.from({ length: SMOKE }, (_, i) => ({ t: 9 + i, x: 0, y: 0, z: 0, turn: i * 1.7, sway: i * 2.1 }));
  const r = rng(77);
  // directions of the streaks: all round the tip, most of them where they can be seen
  const ways = Array.from({ length: RAYS }, (_, i) => {
    const a = (i / RAYS) * TAU + 0.1;
    return { x: Math.sin(a), y: -Math.cos(a), at: (i * 0.618) % 1 };
  });
  let nextPuff = 0;

  const makeLive = (): Live => {
    const group = new THREE.Group();
    const soft = glowTex(64, [[0, 'rgba(255,255,255,0.75)'], [0.5, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]);
    const fire = flameTex();
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.93, R * 0.72, 0.011, 18).translate(0, 0.0035, 0), new THREE.MeshBasicMaterial({ color: 0xff6a1c, toneMapped: false, transparent: true }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xff7a2a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(0.11);
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: fire, depthWrite: false, transparent: true, toneMapped: false }));
    flame.center.set(0.5, 0);
    const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.0025, 0.004), new THREE.MeshStandardMaterial({ color: 0x7f8a52, roughness: 0.9 }), DUST);
    const smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, color: 0xc9cfd6, transparent: true, opacity: 0.34, depthWrite: false }), SMOKE);
    const rays = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.0046, 0.026), new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), RAYS);
    for (const mesh of [dust, smoke, rays]) {
      mesh.frustumCulled = false;
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
      group.add(mesh);
    }
    group.add(ember, halo, flame);
    ember.visible = halo.visible = flame.visible = false;
    object.add(group);
    return { group, ember, halo, flame, dust, smoke, rays, maps: [soft, fire] };
  };
  const freeLive = () => {
    if (!live) return;
    live.group.removeFromParent();
    for (const o of [live.ember, live.dust, live.smoke, live.rays]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
    for (const o of [live.dust, live.smoke, live.rays]) o.dispose();
    for (const o of [live.halo, live.flame]) o.material.dispose();
    for (const t of live.maps) t.dispose();
    live = null;
  };

  const draw = (view: MoxaView): void => {
    const c = paint;
    const [w, h] = [PX.w, PX.h];
    c.fillStyle = '#0f2a35';
    c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    if (view.mode === 'make') {
      c.fillStyle = '#bfe3ee';
      c.font = `700 34px ${BODY}`;
      c.fillText('Left in the sieve', 30, 40);
      c.fillStyle = '#ffffff';
      c.font = `800 84px ${FONT}`;
      c.fillText(`${view.mass} g`, 30, 112);
      c.fillStyle = '#bfe3ee';
      c.font = `600 32px ${BODY}`;
      c.fillText(view.round ? `240 ÷ ${view.mass} = ${view.grade}` : 'of 240 g of leaves', 30, 180);
      c.fillStyle = '#ffd98a';
      c.font = `800 60px ${FONT}`;
      c.fillText(view.round ? `Grade ${view.grade}:1` : 'Leaves', 30, 240);
      // what is left, round by round
      const x0 = 470;
      const base = h - 66;
      const k = (h - 130) / MOXA.leaves;
      MOXA.left.forEach((g, i) => {
        const x = x0 + i * 98;
        const done = i <= view.round;
        c.fillStyle = done ? ['#7d8a5c', '#9da67c', '#c1c39a', '#efe6bf'][i] : 'rgba(190, 227, 238, 0.12)';
        const tall = done ? g * k : 26;
        c.beginPath();
        c.roundRect(x, base - tall, 74, tall, 6);
        c.fill();
        c.textAlign = 'center';
        c.fillStyle = done ? '#ffffff' : '#4f7886';
        c.font = `700 27px ${BODY}`;
        c.fillText(done ? `${g} g` : '?', x + 37, base - tall - 20);
        c.fillStyle = '#bfe3ee';
        c.font = `600 26px ${BODY}`;
        c.fillText(i ? `${i}` : 'start', x + 37, base + 24);
      });
      c.textAlign = 'left';
      c.fillStyle = '#bfe3ee';
      c.font = `600 28px ${BODY}`;
      c.fillText('Pound and sieve,', 30, 330);
      c.fillText('again and again', 30, 366);
    } else {
      // temperature against distance
      const [gx, gy, gw, gh] = [84, 34, 470, 332];
      const X = (d: number) => gx + (gw * d) / 11;
      const Y = (t: number) => gy + gh - (gh * (clamp(t, 30, 60) - 30)) / 30;
      c.fillStyle = 'rgba(72, 170, 104, 0.4)';
      c.fillRect(gx, Y(MOXA.warm[1]), gw, Y(MOXA.warm[0]) - Y(MOXA.warm[1]));
      c.fillStyle = 'rgba(216, 72, 50, 0.24)';
      c.fillRect(gx, gy, gw, Y(MOXA.warm[1]) - gy);
      c.strokeStyle = 'rgba(190, 227, 238, 0.22)';
      c.lineWidth = 1.5;
      c.fillStyle = '#bfe3ee';
      c.font = `600 25px ${BODY}`;
      for (let t = 30; t <= 60; t += 10) {
        line(c, gx, Y(t), gx + gw, Y(t));
        c.textAlign = 'right';
        c.fillText(String(t), gx - 10, Y(t));
      }
      for (let d = 0; d <= 10; d += 2) {
        line(c, X(d), gy, X(d), gy + gh);
        c.textAlign = 'center';
        c.fillText(String(d), X(d), gy + gh + 20);
      }
      c.fillText('distance in cm', gx + gw / 2, h - 18);
      c.save();
      c.translate(20, gy + gh / 2);
      c.rotate(-Math.PI / 2);
      c.fillText('skin in °C', 0, 0);
      c.restore();
      const pts = [...view.readings].sort((a, b) => a.distance - b.distance);
      c.strokeStyle = '#ffd98a';
      c.lineWidth = 3;
      c.setLineDash([9, 8]);
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(X(p.distance), Y(p.temperature)) : c.moveTo(X(p.distance), Y(p.temperature))));
      c.stroke();
      c.setLineDash([]);
      for (const p of pts) dot(c, X(p.distance), Y(p.temperature), 10, '#ffd98a');
      if (!view.foil) {
        c.strokeStyle = '#ffffff';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(X(view.distance), Y(view.temperature), 14, 0, TAU);
        c.stroke();
      }
      // the numbers
      const hot = view.temperature > MOXA.warm[1];
      const warm = !hot && view.temperature >= MOXA.warm[0];
      c.textAlign = 'left';
      c.fillStyle = hot ? '#a8432f' : warm ? '#2f8f5b' : '#1d4657';
      c.beginPath();
      c.roundRect(580, 26, 278, 150, 16);
      c.fill();
      c.fillStyle = '#ffffff';
      c.font = `800 66px ${FONT}`;
      c.fillText(`${view.temperature.toFixed(1)} °C`, 598, 82, 250);
      c.font = `700 30px ${BODY}`;
      c.fillText(hot ? 'too hot' : warm ? 'warm' : 'cool', 600, 144);
      c.fillStyle = '#bfe3ee';
      c.font = `600 28px ${BODY}`;
      c.fillText(view.foil ? 'foil in the way' : `tip at ${view.distance} cm`, 584, 208, 280);
      pts.forEach((p, i) => {
        c.fillStyle = i % 2 ? 'rgba(190, 227, 238, 0.06)' : 'rgba(190, 227, 238, 0.14)';
        c.fillRect(580, 236 + i * 38, 278, 36);
        c.fillStyle = '#ffffff';
        c.font = `600 27px ${BODY}`;
        c.fillText(`${p.distance} cm`, 596, 255 + i * 38);
        c.textAlign = 'right';
        c.fillText(`${p.temperature.toFixed(1)} °C`, 846, 255 + i * 38);
        c.textAlign = 'left';
      });
    }
    map.needsUpdate = true;
  };

  const tag = (x: number, y: number, z: number): THREE.Object3D => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    object.add(o);
    return o;
  };

  const rig: MoxaRig = {
    root: object,
    grips,
    views: {
      pound: { position: [-0.46, 1.98, 0.86], target: [-0.46, 1.14, -0.46], fov: 46 },
      paper: { position: [0.1, 1.98, 0.22], target: [0.1, 0.94, -0.43], fov: 41 },
      light: { position: [0.36, 1.76, 0.72], target: [0.36, 1.09, -0.48], fov: 45 },
      heat: { position: [0.47, 1.56, 0.74], target: [0.47, 1.13, -0.5], fov: 47 },
    },
    put(what, at, turn = level, size) {
      if (!at) movers.setMatrixAt(slot[what], m.makeScale(0, 0, 0).setPosition(0, -5, 0));
      else movers.setMatrixAt(slot[what], m.compose(at, q.setFromEuler(turn), size ? s3.set(...size) : s3.set(1, 1, 1)));
      const node = carried[what];
      if (!node) return;
      node.visible = !!at;
      if (!at) return;
      node.position.copy(at);
      node.quaternion.copy(q);
    },
    colour(what, colour) {
      movers.setColorAt(slot[what], colour);
    },
    tipAt: (distance, out) => out.set(SPOT.skin.x, skinY + distance * CM, SPOT.skin.z),
    distanceAt: (y) => (y - skinY) / CM,
    setEmber(glow, at) {
      if (!live) return;
      live.ember.visible = live.halo.visible = glow > 0.02;
      live.ember.position.copy(at);
      live.halo.position.copy(at);
      live.ember.material.color.setRGB(1, 0.24 + 0.2 * glow, 0.06 + 0.08 * glow);
      live.halo.material.opacity = 0.75 * glow;
    },
    setFlame(size) {
      if (!live) return;
      live.flame.visible = size > 0.01;
      live.flame.position.set(L.x, L.y + 0.09, L.z);
      live.flame.scale.set(0.045 * (0.85 + size * 0.15), 0.09 * size, 1);
    },
    dust(amount) {
      let n = Math.round(amount);
      for (const g of grains) {
        if (n <= 0) break;
        if (g.t < 1) continue;
        const a = r() * TAU;
        const d = Math.sqrt(r()) * 0.09;
        g.t = -r() * 0.18;
        g.x = V.x + Math.cos(a) * d;
        g.z = V.z + Math.sin(a) * d;
        g.fall = 0.8 + r() * 0.4;
        n--;
      }
    },
    air(dt, smoke, heat, tip, blocked) {
      if (!live) return;
      grains.forEach((g, i) => {
        if (g.t < 1) g.t += dt / 0.28;
        const on = g.t >= 0 && g.t < 1;
        const y = V.y - 0.026 - g.t * g.t * 0.07 * g.fall;
        live!.dust.setMatrixAt(i, on ? m.makeRotationY(i).setPosition(g.x, y, g.z) : m.makeScale(0, 0, 0));
      });
      live.dust.instanceMatrix.needsUpdate = true;
      nextPuff -= dt * smoke;
      puffs.forEach((p, i) => {
        p.t += dt / 2.4;
        if (p.t >= 1 && nextPuff <= 0 && smoke > 0) {
          nextPuff = 0.095;
          p.t = 0;
          p.x = tip.x + (r() - 0.5) * R;
          p.y = tip.y + 0.008;
          p.z = tip.z + (r() > 0.5 ? 1 : -1) * R * 0.9;
        }
        // hot air rises: the smoke goes up beside the stick and spreads out
        const up = p.t * 0.42;
        const size = p.t < 1 ? (0.014 + p.t * 0.1) * Math.min(1, p.t * 8) * (1 - p.t) ** 0.6 : 0;
        m.compose(v.set(p.x + Math.sin(p.sway + p.t * 5) * 0.022 * p.t + (p.x - tip.x) * p.t * 3, p.y + up, p.z), q.identity(), s3.set(size, size * 1.35, 1));
        live!.smoke.setMatrixAt(i, m);
      });
      live.smoke.instanceMatrix.needsUpdate = true;
      // the streaks run out from the tip in every direction that is open to them, and die away with distance
      const reach = 0.17;
      ways.forEach((w, i) => {
        w.at = (w.at + dt * 0.55) % 1;
        const d = R * 0.9 + w.at * reach;
        let x = tip.x + w.x * d;
        let y = tip.y + w.y * d;
        let up = w.y;
        const floor = blocked === null ? null : blocked + 0.004;
        if (floor !== null && y < floor && Math.abs(x - tip.x) < 0.085) {
          // the foil sends them back up
          y = 2 * floor - y;
          up = -up;
        }
        const inside = w.y > 0.55 || y < skinY + 0.002;
        const size = heat > 0 && !inside ? Math.sin(Math.PI * Math.min(1, w.at * 1.02)) : 0;
        x = clamp(x, tip.x - 0.3, tip.x + 0.3);
        m.compose(v.set(x, y, tip.z + 0.012), q.setFromAxisAngle(FACING, Math.atan2(-w.x, up)), s3.set(size, Math.max(size, 0.001), 1));
        live!.rays.setMatrixAt(i, m);
      });
      live.rays.instanceMatrix.needsUpdate = true;
    },
    draw,
    tags: { screen: tag(SCREEN.x, SCREEN.y + SCREEN.h / 2 + 0.02, SCREEN.z), skin: tag(SPOT.skin.x + 0.15, skinY + 0.06, SPOT.skin.z + 0.03) },
    setLive(on) {
      if (on && !live) live = makeLive();
      else if (!on) {
        freeLive();
        atRest();
      }
    },
  };

  /** everything as it stands before anybody touches it, with a finished stick on show in the clamp */
  const turn = new THREE.Euler();
  const atRest = () => {
    rig.put('pestle', v.set(M.x + 0.02, M.y + 0.05, M.z), turn.set(0, 0, -0.32).clone());
    rig.put('heap', null);
    rig.put('bundle', null);
    rig.put('sieve', V);
    rig.put('sifted', new THREE.Vector3(V.x, V.y - 0.004, V.z), level, [0.16, 0.045, 0.15]);
    rig.colour('sifted', col.setHex(0xefdb9c));
    rig.put('floss', null);
    rig.put('sheet', new THREE.Vector3(P.x, P.y + 0.004, P.z - SPOT.long), level, [1, 1, SPOT.long]);
    rig.put('layer', null);
    rig.put('roll', null);
    rig.put('brush', SPOT.brush, turn.set(0, 0.4, Math.PI / 2 - 0.12).clone());
    const tip = rig.tipAt(4, new THREE.Vector3());
    rig.put('stick', tip);
    rig.put('clamp', new THREE.Vector3(RAIL.x, tip.y + HANG, RAIL.z));
    rig.put('foil', SPOT.foil);
    rig.put('patch', new THREE.Vector3(SPOT.skin.x, skinY + 0.001, SPOT.skin.z));
    rig.colour('patch', col.setHex(0x5f8fb8));
    draw({ mode: 'heat', mass: 24, grade: 10, round: 3, temperature: MOXA.skin, distance: 4, readings: [], foil: false });
  };
  atRest();

  return {
    object,
    rig,
    shot: { position: [0, 1.95, 1.25], target: [0, 1.12, -0.45], fov: 48 },
    dispose() {
      rig.setLive(false);
      movers.dispose();
      matte.dispose();
      glass.geometry.dispose();
      glass.material.dispose();
      map.dispose();
      unseen.dispose();
    },
  };
}

const FACING = new THREE.Vector3(0, 0, 1);

function flameTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d')!;
  for (const [w, y, colour] of [[26, 6, 'rgba(255, 150, 40, 0.75)'], [18, 34, 'rgba(255, 220, 110, 0.95)'], [10, 74, 'rgba(110, 170, 255, 0.85)']] as const) {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(32, y);
    g.bezierCurveTo(32 + w * 0.5, y + 34, 32 + w, 74, 32 + w * 0.8, 104);
    g.quadraticCurveTo(32, 134, 32 - w * 0.8, 104);
    g.bezierCurveTo(32 - w, 74, 32 - w * 0.5, y + 34, 32, y);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function line(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string): void {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
}

/** The scale on the rail, in cm above the skin. Half a centimetre of card is left below 0 and above 10. */
function drawScale(c: CanvasRenderingContext2D, w: number, h: number): void {
  const cm = h / (MOXA.far + 1);
  c.fillStyle = '#fbf7ea';
  c.fillRect(0, 0, w, h);
  c.fillStyle = INK;
  c.textBaseline = 'middle';
  c.textAlign = 'right';
  for (let i = 0; i <= MOXA.far * 2; i++) {
    const y = h - (0.5 + i / 2) * cm;
    const whole = i % 2 === 0;
    const long = w * (whole ? 0.36 : 0.2);
    c.fillRect(w - long, y - 1.5, long, 3);
    if (!whole) continue;
    c.font = `800 ${cm * 0.78}px ${FONT}`;
    c.fillText(String(i / 2), w * 0.56, y + 1);
  }
  c.font = `700 ${cm * 0.5}px ${BODY}`;
  c.fillText('cm', w * 0.3, h - 0.5 * cm + 1);
}

/** The painted board: what the three things are called, from leaf to stick. */
function drawBoard(c: CanvasRenderingContext2D, w: number, h: number): void {
  const u = h / 100;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f3e9d2');
  g.addColorStop(1, '#e4d3ae');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#a8763a';
  c.lineWidth = u * 0.9;
  c.strokeRect(u * 3, u * 3, w - u * 6, h - u * 6);
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillStyle = '#4a1f14';
  c.font = `700 ${u * 21}px ${ZH}`;
  c.fillText('艾灸', u * 10, u * 22);
  c.fillStyle = '#7d2f22';
  c.font = `800 ${u * 13}px ${FONT}`;
  c.fillText('Moxibustion', u * 58, u * 17);
  c.fillStyle = '#4a3524';
  c.font = `600 ${u * 8}px ${BODY}`;
  c.fillText('warming the skin with smouldering mugwort', u * 58, u * 30);

  const y = u * 58;
  // a leaf
  c.save();
  c.translate(u * 36, y);
  c.rotate(-0.35);
  c.fillStyle = '#7d8a5c';
  c.beginPath();
  const half = [[-26, 0], [-12, -2], [-10, -13], [-3, -16], [-3, -4], [3, -6], [8, -17], [15, -14], [11, -5], [18, -7], [28, 0]];
  half.forEach(([x, dy], i) => (i ? c.lineTo(x * u * 0.9, dy * u * 0.9) : c.moveTo(x * u * 0.9, dy * u * 0.9)));
  [...half].reverse().forEach(([x, dy]) => c.lineTo(x * u * 0.9, -dy * u * 0.9));
  c.fill();
  c.strokeStyle = '#dfe2cf';
  c.lineWidth = u * 0.9;
  line(c, -34 * u * 0.9, 0, 24 * u * 0.9, 0);
  c.restore();
  // a ball of floss
  const r = rng(4);
  for (let i = 0; i < 130; i++) {
    const a = r() * TAU;
    const d = Math.sqrt(r()) * 14 * u;
    c.strokeStyle = ['#efe6bf', '#d9cd98', '#c8bb86'][i % 3];
    c.lineWidth = u * 1.1;
    c.beginPath();
    c.arc(w * 0.5 - u * 48 + Math.cos(a) * d * 1.25, y + Math.sin(a) * d, u * (3 + r() * 4), r() * TAU, r() * TAU);
    c.stroke();
  }
  // a stick
  c.save();
  c.translate(w * 0.5 + u * 24, y);
  c.rotate(-0.22);
  c.fillStyle = '#f7f0d8';
  c.strokeStyle = '#8a6a40';
  c.lineWidth = u * 0.8;
  c.fillRect(-u * 30, -u * 5.5, u * 60, u * 11);
  c.strokeRect(-u * 30, -u * 5.5, u * 60, u * 11);
  c.fillStyle = '#b3322e';
  c.fillRect(-u * 8, -u * 5.5, u * 22, u * 11);
  c.fillStyle = '#ff7a2a';
  c.fillRect(-u * 33, -u * 5, u * 4, u * 10);
  c.restore();
  c.textAlign = 'center';
  // each thing's two names stand side by side under it, inside the frame
  c.textAlign = 'left';
  for (const [x, zh, en] of [[u * 36, '艾叶', 'mugwort leaf'], [w * 0.5 - u * 45, '艾绒', 'moxa floss'], [w * 0.5 + u * 24, '艾条', 'moxa stick']] as const) {
    c.font = `700 ${u * 6.8}px ${BODY}`;
    const from = Math.max(u * 7, x - (c.measureText(en).width + u * 19.5) / 2);
    c.fillStyle = '#4a3524';
    c.fillText(en, from + u * 19.5, u * 86);
    c.fillStyle = '#7d2f22';
    c.font = `700 ${u * 8.4}px ${ZH}`;
    c.fillText(zh, from, u * 86);
  }
  c.textAlign = 'center';
  c.fillStyle = '#7d2f22';
  for (const x of [w * 0.5 - u * 82, w * 0.5 - u * 18]) {
    c.beginPath();
    c.moveTo(x - u * 5, y - u * 4);
    c.lineTo(x + u * 4, y);
    c.lineTo(x - u * 5, y + u * 4);
    c.fill();
  }
  // the warning
  c.fillStyle = '#7d2f22';
  c.beginPath();
  c.roundRect(w - u * 84, u * 14, u * 74, u * 74, u * 5);
  c.fill();
  c.fillStyle = '#ffffff';
  c.font = `800 ${u * 11}px ${FONT}`;
  c.fillText('Only for', w - u * 47, u * 32);
  fitText(c, 'trained hands', w - u * 47, u * 46, u * 66);
  c.font = `600 ${u * 7.6}px ${BODY}`;
  c.fillText('It can burn, and the', w - u * 47, u * 64);
  c.fillText('smoke is harmful.', w - u * 47, u * 75);
}
