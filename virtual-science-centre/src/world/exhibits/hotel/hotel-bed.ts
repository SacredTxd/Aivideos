// Three beds in a row, cut open along the front so that what is inside the mattresses can be seen, a wooden sleeper to
// lay on them, and a screen over each bed that shows where the body presses and how hard. The visitor stands at the
// foot side (+z), and the sleeper's head is to the left.
import * as THREE from 'three';
import { boxCollider, merge, place, roundedBox, tint } from '../../../core/geo';
import { TAU, clamp, lerp, smooth } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';
import { BEDS, PARTS, TABLE, inLine, meanPressure, pressure, sag, type Bed, type Part } from '../../../stations/sims/hotel/hotel-bed.model';

/** the top of every bed, the length and the width of a bed, and where the middles of the three are */
export const TOP = 0.62;
export const BED_LONG = 1.92;
const WIDE = 0.92;
export const PLACES: Record<Bed, number> = { board: -2.16, medium: 0, soft: 2.16 };
/** the front edge of the beds, where they are cut open, and the line along which the sleeper lies */
const FRONT = 0;
export const LIE = -0.3;
const THICK: Record<Bed, number> = { board: 0.03, medium: 0.26, soft: 0.34 };
/** the sleeper is this long */
export const TALL = 1.7;
/** height of the middle of the screens on the wall, and their size */
const SCREEN = { y: 1.72, w: 2.02, h: 0.88, z: -1.245 };
const WALL = -1.3;

export interface BedRig {
  root: THREE.Group;
  /** true while the experiment runs: the backbone shows through the sleeper */
  busy: boolean;
  /** Lay or carry the sleeper: the middle of the body at x, its lowest line at y, sunk by a share f into a bed. */
  setSleeper(x: number, y: number, z: number, bed: Bed | null, f: number): void;
  /** Show the readings of these beds on their screens. */
  setScreens(tried: ReadonlySet<Bed>): void;
  setRibbon(x: number, y: number, z: number): void;
  ribbonHome: THREE.Vector3;
  /** where the ribbon hangs on a bed */
  ribbonOn(b: Bed): THREE.Vector3;
  /** the whole sleeper, a small box at their middle (the first thing to take hold of), and the ribbon */
  grips: { sleeper: THREE.Object3D; middle: THREE.Object3D; ribbon: THREE.Object3D };
  /** a closer look at one bed at a time, for a tall narrow screen */
  nearView(b: Bed): { position: [number, number, number]; target: [number, number, number]; fov: number };
  /** all three beds for a low, wide screen, whose lower half the panel covers */
  lowView: { position: [number, number, number]; target: [number, number, number]; fov: number };
}

/* ------------------------------------------------------------------ the shape of a body that lies on its back */

/** where each part is along the body, in metres from the crown of the head */
const AT: Record<Part, number> = { head: 0.11, shoulders: 0.4, back: 0.67, hips: 0.92, legs: 1.2, heels: 1.63 };
/** the underside of the body on a flat board: the height of its lowest line above the board */
const UNDER: [number, number][] = [[0, 0.05], [0.06, 0.012], [0.11, 0.004], [0.18, 0.02], [0.25, 0.05], [0.33, 0.014], [0.42, 0], [0.52, 0.006], [0.6, 0.024], [0.67, 0.031], [0.74, 0.024], [0.84, 0.004], [0.92, 0], [1.0, 0.004], [1.1, 0.008], [1.28, 0.03], [1.4, 0.018], [1.55, 0.02], [1.63, 0], [1.7, 0.02]];
/** a smooth curve through points, level at each of them */
function through(points: [number, number][], u: number): number {
  if (u <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [b, vb] = points[i];
    if (u > b) continue;
    const [a, va] = points[i - 1];
    return va + (vb - va) * smooth(a, b, u);
  }
  return points[points.length - 1][1];
}
const under = (u: number): number => through(UNDER, u);
const SINKS = Object.fromEntries(BEDS.map((b) => [b, PARTS.map((p): [number, number] => [AT[p], TABLE[b][p].sink])])) as Record<Bed, [number, number][]>;
/** how far the body is let down at u metres from the crown, on this bed */
export const sinkAt = (b: Bed, u: number): number => through(SINKS[b], u);
/** the surface of the bed there: down where the body presses it, level where it does not touch */
const surfaceAt = (b: Bed, u: number): number => {
  const ends = smooth(-0.1, 0.06, u) * (1 - smooth(TALL - 0.05, TALL + 0.1, u));
  return Math.min(0, under(clamp(u, 0, TALL)) - sinkAt(b, u)) * ends;
};

/** A tube of oval slices along the body: [u, half height, half width, height of the middle, z of the middle, colour]. */
type Slice = [number, number, number, number, number, number];
function loft(slices: Slice[], sides: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  // more slices in between, so that the body bends smoothly
  const fine: Slice[] = [];
  slices.forEach((s, i) => {
    if (i) {
      const p = slices[i - 1];
      const n = Math.max(1, Math.round((s[0] - p[0]) / 0.035));
      for (let j = 1; j < n; j++) {
        const t = j / n;
        const e = t * t * (3 - 2 * t);
        fine.push([lerp(p[0], s[0], t), lerp(p[1], s[1], e), lerp(p[2], s[2], e), lerp(p[3], s[3], e), lerp(p[4], s[4], e), t < 0.5 ? p[5] : s[5]]);
      }
    }
    fine.push(s);
  });
  for (const [u, h, w, y, z, colour] of fine) {
    c.set(colour);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU;
      pos.push(u, y + Math.sin(a) * h, z + Math.cos(a) * w);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let r = 0; r + 1 < fine.length; r++)
    for (let i = 0; i < sides; i++) {
      const [a, b] = [r * sides + i, r * sides + ((i + 1) % sides)];
      idx.push(a, b, a + sides, b, b + sides, a + sides);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const WOOD = 0xd9a873;
const SHIRT = 0xf4d67e;
const TROUSERS = 0x93cbc2;
function sleeperShape(): THREE.BufferGeometry {
  const on = (u: number, h: number, w: number, colour: number, z = 0, lift = 0): Slice => [u, h, w, under(u) + h + lift, z, colour];
  const list = [
    // head and neck
    loft([on(0.0, 0.004, 0.004, WOOD, 0, 0.04), on(0.02, 0.05, 0.045, WOOD), on(0.07, 0.088, 0.072, WOOD), on(0.13, 0.092, 0.075, WOOD), on(0.19, 0.07, 0.06, WOOD), on(0.22, 0.05, 0.05, WOOD), on(0.3, 0.055, 0.056, WOOD)], 14),
    // trunk
    loft([on(0.27, 0.03, 0.05, SHIRT), on(0.305, 0.062, 0.15, SHIRT), on(0.35, 0.09, 0.2, SHIRT), on(0.45, 0.115, 0.185, SHIRT), on(0.57, 0.105, 0.165, SHIRT), on(0.68, 0.088, 0.15, SHIRT), on(0.78, 0.09, 0.16, TROUSERS), on(0.9, 0.105, 0.182, TROUSERS), on(0.98, 0.09, 0.178, TROUSERS), on(1.03, 0.05, 0.13, TROUSERS)], 18),
  ];
  for (const s of [-1, 1]) {
    list.push(loft([on(0.93, 0.05, 0.05, TROUSERS, s * 0.095), on(0.98, 0.082, 0.085, TROUSERS, s * 0.095), on(1.12, 0.075, 0.075, TROUSERS, s * 0.098), on(1.28, 0.052, 0.055, TROUSERS, s * 0.095), on(1.4, 0.055, 0.055, TROUSERS, s * 0.092), on(1.54, 0.036, 0.038, TROUSERS, s * 0.09), on(1.57, 0.033, 0.034, WOOD, s * 0.09), on(1.64, 0.037, 0.036, WOOD, s * 0.09), on(1.668, 0.02, 0.022, WOOD, s * 0.09, 0.012)], 10));
    // the foot points up
    list.push(loft([on(1.6, 0.02, 0.02, WOOD, s * 0.095, 0.05), on(1.612, 0.062, 0.036, WOOD, s * 0.097, 0.03), on(1.645, 0.105, 0.043, WOOD, s * 0.1, 0.012), on(1.675, 0.1, 0.04, WOOD, s * 0.102, 0.04), on(1.69, 0.03, 0.02, WOOD, s * 0.102, 0.13)], 10));
    // an arm beside the body
    list.push(loft([on(0.315, 0.035, 0.03, SHIRT, s * 0.2, 0.03), on(0.36, 0.05, 0.048, SHIRT, s * 0.222, 0.02), on(0.5, 0.043, 0.042, SHIRT, s * 0.236, 0.012), on(0.62, 0.037, 0.037, SHIRT, s * 0.238, 0), on(0.74, 0.034, 0.034, SHIRT, s * 0.234, 0.004), on(0.85, 0.027, 0.028, WOOD, s * 0.232, 0.006), on(0.9, 0.022, 0.042, WOOD, s * 0.232, 0.006), on(0.98, 0.017, 0.038, WOOD, s * 0.232, 0.006), on(1.03, 0.006, 0.012, WOOD, s * 0.232, 0.012)], 8));
  }
  return merge(list);
}

/* ------------------------------------------------------------------ colours for pressure */

const RAMP: [number, [number, number, number]][] = [[0, [38, 60, 140]], [1300, [44, 134, 196]], [2000, [60, 178, 130]], [3000, [214, 206, 70]], [5000, [240, 142, 40]], [8000, [214, 40, 46]]];
export function toneOf(p: number): string {
  let i = 1;
  while (i < RAMP.length - 1 && p > RAMP[i][0]) i++;
  const [a, ca] = RAMP[i - 1];
  const [b, cb] = RAMP[i];
  const t = clamp((p - a) / (b - a), 0, 1);
  return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * t)).join(',')})`;
}

const NAMES: Record<Bed, string> = { board: 'HARD BOARD', medium: 'MEDIUM', soft: 'VERY SOFT' };

export function build(k: ExhibitKit): Exhibit<BedRig> {
  const root = new THREE.Group();
  const own: { dispose(): void }[] = [];
  still(k);

  /* ---- the two mattresses: a top that gives way, and the cut face, on which the springs are printed ---- */
  const inside = insides();
  const mattressMat = new THREE.MeshStandardMaterial({ map: inside, roughness: 0.85 });
  const COLS = 44;
  const ROWS = 7;
  interface Vert {
    bed: Bed;
    u: number;
    /** how much of the hollow is felt here, 0 to 1, and how high up the mattress it is */
    give: number;
    up: number;
  }
  const verts: Vert[] = [];
  const mp: number[] = [];
  const mu: number[] = [];
  const mi: number[] = [];
  for (const bed of ['medium', 'soft'] as const) {
    const x0 = PLACES[bed] - BED_LONG / 2;
    const thick = THICK[bed];
    const cell = bed === 'medium' ? 0.5 : 0;
    const sheet = (rows: number, at: (r: number) => { y: number; z: number; v: number; give: number; up: number }) => {
      const base = verts.length;
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= COLS; c++) {
          const s = at(r);
          const x = x0 + (c / COLS) * BED_LONG;
          verts.push({ bed, u: x - PLACES[bed] + TALL / 2, give: s.give, up: s.up });
          mp.push(x, s.y, s.z);
          mu.push(c / COLS, s.v);
        }
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < COLS; c++) {
          const a = base + r * (COLS + 1) + c;
          const b = a + COLS + 1;
          mi.push(a, a + 1, b, a + 1, b + 1, b);
        }
    };
    // the cut face, from its foot to its top edge, and then the top, from the front edge to the back
    sheet(4, (r) => ({ y: TOP - thick + (thick * r) / 4, z: FRONT, v: cell + 0.004 + (0.4 * r) / 4, give: 1, up: r / 4 }));
    sheet(ROWS, (r) => {
      const z = FRONT + (-WIDE * r) / ROWS;
      const d = Math.max(0, Math.abs(z - LIE) - 0.24);
      return { y: TOP, z, v: cell + 0.43 + (0.05 * r) / ROWS, give: z > LIE ? 1 : Math.exp(-((d / 0.14) ** 2)), up: 1 };
    });
  }
  const mGeo = new THREE.BufferGeometry();
  const mPos = new THREE.Float32BufferAttribute(mp, 3);
  mPos.setUsage(THREE.DynamicDrawUsage);
  mGeo.setAttribute('position', mPos);
  mGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mu, 2));
  mGeo.setIndex(mi);
  mGeo.computeVertexNormals();
  const mattresses = new THREE.Mesh(mGeo, mattressMat);
  mattresses.receiveShadow = true;
  root.add(mattresses);
  own.push(inside, mattressMat, mGeo);
  /** how far each mattress is pressed, 0 to 1 */
  const pressed: Record<Bed, number> = { board: 0, medium: 0, soft: 0 };
  const hollow = () => {
    verts.forEach((v, i) => {
      const thick = THICK[v.bed];
      const top = surfaceAt(v.bed, v.u) * pressed[v.bed] * v.give;
      mPos.setY(i, TOP - thick + (thick + top) * v.up);
    });
    mPos.needsUpdate = true;
    mGeo.computeVertexNormals();
  };

  /* ---- the sleeper ---- */
  const rest = sleeperShape();
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const p0 = Float32Array.from(rest.attributes.position.array);
  const bPos = rest.attributes.position as THREE.BufferAttribute;
  bPos.setUsage(THREE.DynamicDrawUsage);
  const sleeper = new THREE.Mesh(rest, bodyMat);
  // the sleeper bends all the time: a sphere that is large enough for any bed
  rest.boundingSphere = new THREE.Sphere(new THREE.Vector3(TALL / 2, 0.1, 0), 1.2);
  root.add(sleeper);
  own.push(rest, bodyMat);

  /* ---- the backbone, drawn over the body: seventeen vertebrae, and a straight rod at the height of the shoulders ---- */
  const SPINE = 17;
  const boneGeo = roundedBox(0.03, 0.042, 0.03, 0.009, 2);
  const boneMat = new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, toneMapped: false });
  const bones = new THREE.InstancedMesh(boneGeo, boneMat, SPINE + 1);
  bones.renderOrder = 5;
  bones.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, TOP, LIE), 4.2);
  bones.visible = false;
  root.add(bones);
  own.push(boneGeo, boneMat, bones);
  const m = new THREE.Matrix4();
  const good = new THREE.Color(0x2fd07a);
  const bad = new THREE.Color(0xff3b30);
  const tone = new THREE.Color();
  const q = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3(1, 1, 1);

  let lastBed: Bed | null = null;
  const setSleeper = (x: number, y: number, z: number, bed: Bed | null, f: number) => {
    sleeper.position.set(x - TALL / 2, y, z);
    const down = (u: number): number => (bed ? sinkAt(bed, u) * f : 0);
    for (let i = 0; i < bPos.count; i++) bPos.setY(i, p0[i * 3 + 1] - down(p0[i * 3]));
    bPos.needsUpdate = true;
    rest.computeVertexNormals();
    if (lastBed && lastBed !== bed) pressed[lastBed] = 0;
    if (bed) pressed[bed] = f;
    lastBed = bed;
    hollow();
    grip.position.set(x, y + 0.1 - (bed ? 0.05 : 0), z);
    // the vertebrae, each turned along the line of the back
    const line = (u: number) => under(u) + 0.045 - down(u);
    const shoulders = down(AT.shoulders);
    for (let i = 0; i < SPINE; i++) {
      const u = lerp(0.27, 0.93, i / (SPINE - 1));
      const slope = Math.atan2(line(u + 0.02) - line(u - 0.02), 0.04);
      m.compose(v3.set(x - TALL / 2 + u, y + line(u), z + 0.2), q.setFromAxisAngle(zAxis, slope), s3.set(1, 1, 1));
      bones.setMatrixAt(i, m);
      bones.setColorAt(i, tone.copy(good).lerp(bad, smooth(0.015, 0.045, Math.abs(down(u) - shoulders))));
    }
    m.compose(v3.set(x - TALL / 2 + 0.62, y + 0.045 - shoulders - 0.036, z + 0.2), q.identity(), s3.set(25, 0.12, 0.2));
    bones.setMatrixAt(SPINE, m);
    bones.setColorAt(SPINE, tone.set(0xffffff));
    bones.instanceMatrix.needsUpdate = true;
    bones.instanceColor!.needsUpdate = true;
  };

  /* ---- the screens ---- */
  const CW = 1024;
  const CH = Math.round((CW * SCREEN.h) / SCREEN.w);
  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH * 3;
  const c2 = canvas.getContext('2d')!;
  const screenMap = new THREE.CanvasTexture(canvas);
  screenMap.colorSpace = THREE.SRGBColorSpace;
  screenMap.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenMap, toneMapped: false });
  const screenGeo = merge(
    BEDS.map((b, i) => {
      const g = place(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), PLACES[b], SCREEN.y, SCREEN.z);
      const uv = g.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / 3);
      return g;
    }),
  );
  root.add(new THREE.Mesh(screenGeo, screenMat));
  own.push(screenMap, screenMat, screenGeo);
  let shown = '';
  const setScreens = (tried: ReadonlySet<Bed>) => {
    const key = BEDS.filter((b) => tried.has(b)).join();
    if (key === shown) return;
    shown = key;
    BEDS.forEach((b, i) => {
      c2.save();
      c2.translate(0, i * CH);
      drawScreen(c2, CW, CH, b, tried.has(b));
      c2.restore();
    });
    screenMap.needsUpdate = true;
  };

  /* ---- the ribbon: a gold rosette on a stand at the right-hand end ---- */
  const rosette: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) rosette.push(tint(place(new THREE.CircleGeometry(0.045, 8), Math.cos((i / 14) * TAU) * 0.095, Math.sin((i / 14) * TAU) * 0.095, 0).toNonIndexed(), i % 2 ? 0xe5b33c : 0xf2cc62));
  rosette.push(tint(place(new THREE.CircleGeometry(0.1, 24), 0, 0, 0.006).toNonIndexed(), 0x6f4b8b));
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const [r, a] = [i % 2 ? 0.032 : 0.075, (i / 10) * TAU + Math.PI / 2];
    if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  rosette.push(tint(place(new THREE.ShapeGeometry(star), 0, 0, 0.012).toNonIndexed(), 0xffe9a8));
  for (const s of [-1, 1]) rosette.push(tint(place(new THREE.PlaneGeometry(0.06, 0.2), s * 0.045, -0.18, -0.004, 0, 0, s * 0.22).toNonIndexed(), 0x6f4b8b));
  const ribbonGeo = merge(rosette);
  const ribbonMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  root.add(ribbon);
  own.push(ribbonGeo, ribbonMat);
  const ribbonHome = new THREE.Vector3(3.42, 1.02, 0.06);

  /* ---- a box round the sleeper to take hold of ---- */
  const gripGeo = new THREE.BoxGeometry(1.6, 0.26, 0.46);
  const gripMat = new THREE.MeshBasicMaterial({ visible: false });
  const grip = new THREE.Mesh(gripGeo, gripMat);
  const middleGeo = new THREE.BoxGeometry(0.34, 0.22, 0.4);
  const middle = new THREE.Mesh(middleGeo, gripMat);
  root.add(grip);
  grip.add(middle);
  own.push(gripGeo, middleGeo, gripMat);

  const idle = () => {
    setSleeper(PLACES.board, TOP, LIE, 'board', 1);
    setScreens(new Set<Bed>(['board']));
    ribbon.position.copy(ribbonHome);
  };
  idle();
  const rig: BedRig = {
    root,
    busy: false,
    setSleeper,
    setScreens,
    setRibbon: (x, y, z) => ribbon.position.set(x, y, z),
    ribbonHome,
    ribbonOn: (b) => new THREE.Vector3(PLACES[b] + 0.72, TOP - 0.42, 0.05),
    grips: { sleeper: grip, middle, ribbon },
    lowView: { position: [0.14, 1.85, 5.3], target: [0.14, 0.97, -0.4], fov: 48 },
    nearView: (b) => {
      const x = PLACES[b] + (b === 'soft' ? 0.24 : 0);
      return { position: [x, 1.6, 3.6], target: [x, 1.16, -0.4], fov: 42 };
    },
  };
  let wasBusy = false;
  return {
    object: root,
    rig,
    shot: { position: [0.14, 1.85, 5.3], target: [0.14, 1.31, -0.4], fov: 42 },
    update() {
      if (wasBusy && !rig.busy) idle();
      wasBusy = rig.busy;
      bones.visible = rig.busy;
    },
    dispose() {
      for (const o of own) o.dispose();
    },
  };
}

/* ------------------------------------------------------------------ drawings */

/** What is inside the mattresses: springs in the medium one (upper half), soft foam in the other, each with a plain strip for its top. */
function insides(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  // each half: the cut face takes the lower 0.4 of 0.5, the top's cloth the strip above it
  const half = (y0: number, cloth: string, cut: (h: number) => void) => {
    c.fillStyle = cloth;
    c.fillRect(0, y0, W, H / 2);
    c.save();
    c.translate(0, y0 + H * 0.09);
    c.beginPath();
    c.rect(0, 0, W, H * 0.41);
    c.clip();
    cut(H * 0.41);
    c.restore();
  };
  half(0, '#f3efe6', (h) => {
    c.fillStyle = '#efe4cb';
    c.fillRect(0, 0, W, h);
    // the cover, a layer of foam, and the springs in their pockets
    c.fillStyle = '#8fa9c9';
    c.fillRect(0, 0, W, h * 0.05);
    c.fillStyle = '#f2d79b';
    c.fillRect(0, h * 0.05, W, h * 0.2);
    const n = 24;
    const w = W / n;
    for (let i = 0; i < n; i++) {
      const x = i * w;
      c.fillStyle = i % 2 ? '#fbf8f0' : '#f1ebdd';
      c.fillRect(x + 2, h * 0.27, w - 4, h * 0.66);
      c.strokeStyle = '#6d7480';
      c.lineWidth = 4;
      c.beginPath();
      for (let j = 0; j <= 60; j++) {
        const t = j / 60;
        const px = x + w / 2 + Math.cos(t * TAU * 5) * w * 0.3;
        const py = h * (0.31 + 0.58 * t) + Math.sin(t * TAU * 5) * 4;
        if (j) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    }
    c.fillStyle = '#8fa9c9';
    c.fillRect(0, h * 0.95, W, h * 0.05);
  });
  half(H / 2, '#f1e8f4', (h) => {
    c.fillStyle = '#f7e2ea';
    c.fillRect(0, 0, W, h);
    c.fillStyle = '#b695c4';
    c.fillRect(0, 0, W, h * 0.05);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? 'rgba(190, 140, 165, 0.45)' : 'rgba(255, 255, 255, 0.7)';
      c.beginPath();
      c.arc((i * 367.7) % W, h * 0.08 + ((i * 91.3) % (h * 0.84)), 2 + (i % 4), 0, TAU);
      c.fill();
    }
    for (const y of [0.36, 0.66]) {
      c.fillStyle = 'rgba(182, 149, 196, 0.6)';
      c.fillRect(0, h * y, W, 3);
    }
    c.fillStyle = '#b695c4';
    c.fillRect(0, h * 0.95, W, h * 0.05);
  });
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const spaced = (n: number): string => String(Math.round(n));

/** One screen: the back of the body seen from below, each part that touches coloured by its pressure. */
function drawScreen(c: CanvasRenderingContext2D, W: number, H: number, bed: Bed, on: boolean): void {
  c.fillStyle = '#121a2c';
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillStyle = '#ffffff';
  c.font = `800 50px ${FONT}`;
  c.fillText(NAMES[bed], 28, 42);
  // the outline
  const x0 = 60;
  const s = (W - 120) / TALL;
  const mid = H * 0.545;
  const X = (u: number) => x0 + u * s;
  c.fillStyle = on ? '#2b3a5e' : '#1d2944';
  const oval = (u: number, z: number, a: number, b: number) => {
    c.beginPath();
    c.ellipse(X(u), mid + z * s, a * s, b * s, 0, 0, TAU);
    c.fill();
  };
  const bar = (u0: number, u1: number, z: number, b: number) => {
    c.beginPath();
    c.roundRect(X(u0), mid + (z - b) * s, (u1 - u0) * s, 2 * b * s, b * s);
    c.fill();
  };
  oval(0.11, 0, 0.12, 0.08);
  bar(0.18, 0.34, 0, 0.05);
  bar(0.29, 1.03, 0, 0.17);
  for (const z of [-1, 1]) {
    bar(0.9, 1.7, z * 0.095, 0.062);
    bar(0.31, 1.0, z * 0.225, 0.04);
  }
  if (!on) {
    c.fillStyle = '#9fb0d0';
    c.font = `600 40px ${BODY}`;
    c.textAlign = 'center';
    c.fillText('Lay the sleeper here', W / 2, H - 38);
    return;
  }
  // the patches that touch, each as large as its area, in the colour of its pressure
  const blob = (u: number, z: number, long: number, area: number, p: number) => {
    // an oval of this area, `long` times as long as it is wide
    const b = Math.sqrt(area / (Math.PI * long));
    c.fillStyle = toneOf(p);
    oval(u, z, b * long, b);
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 2;
    c.stroke();
  };
  const T = TABLE[bed];
  const say = (text: string, u: number, y: number, size = 38) => {
    c.font = `800 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.lineWidth = 7;
    c.strokeStyle = '#121a2c';
    c.strokeText(text, X(u), y);
    c.fillStyle = '#ffffff';
    c.fillText(text, X(u), y);
  };
  for (const p of PARTS) {
    const { area } = T[p];
    if (!area) continue;
    const pr = pressure(bed, p);
    if (p === 'legs' || p === 'heels') for (const z of [-1, 1]) blob(AT[p] + (p === 'legs' ? 0.06 : 0), z * 0.095, p === 'legs' ? 3.2 : 1.1, area / 2, pr);
    else blob(AT[p], 0, p === 'shoulders' || p === 'hips' ? 0.8 : p === 'back' ? 0.55 : 1, area, pr);
  }
  const top = H * 0.235;
  say(spaced(pressure(bed, 'shoulders')), AT.shoulders, top);
  say(spaced(pressure(bed, 'hips')), AT.hips, top);
  say(spaced(pressure(bed, 'heels')), AT.heels - 0.05, top);
  c.textAlign = 'right';
  c.fillStyle = '#9fb0d0';
  c.font = `600 34px ${BODY}`;
  c.fillText('Pressure in Pa', W - 28, 38);
  // the foot line: the whole body, and the sag of the back
  c.font = `700 40px ${BODY}`;
  c.textAlign = 'left';
  c.fillStyle = toneOf(meanPressure(bed));
  c.fillRect(28, H - 62, 34, 34);
  c.fillStyle = '#ffffff';
  c.fillText(`Mean ${spaced(meanPressure(bed))} Pa`, 74, H - 44);
  c.textAlign = 'right';
  c.fillStyle = inLine(bed) ? '#5fe39a' : '#ff8a80';
  c.fillText(inLine(bed) ? 'Spine in line' : `Spine sags ${Math.round(sag(bed) * 100)} cm`, W - 28, H - 44);
}

/* ------------------------------------------------------------------ what stands still */

function still(k: ExhibitKit): void {
  const OAK = 0x9a6a44;
  const DARK = 0x5a3322;
  for (const b of BEDS) {
    const x = PLACES[b];
    const base = TOP - THICK[b];
    const zc = FRONT - WIDE / 2;
    // a box bed with short legs, its head to the left
    k.timber.box(BED_LONG + 0.06, base - 0.14, WIDE + 0.02, x, 0.14 + (base - 0.14) / 2, zc, OAK);
    for (const sx of [-1, 1]) for (const z of [FRONT - 0.08, FRONT - WIDE + 0.08]) k.timber.box(0.08, 0.15, 0.08, x + sx * (BED_LONG / 2 - 0.08), 0.075, z, DARK);
    k.timber.box(0.05, 0.98, WIDE + 0.06, x - BED_LONG / 2 - 0.045, 0.62, zc, DARK, 0, 'turn');
    if (b === 'board') k.timber.box(BED_LONG, THICK.board, WIDE, x, TOP - THICK.board / 2, zc, 0xd8b483);
    else {
      // the ends and the back of the mattress, which do not move
      const colour = b === 'medium' ? 0xc9d6e8 : 0xddcbe6;
      k.paint.box(0.012, THICK[b] - 0.01, WIDE, x + BED_LONG / 2 - 0.004, base + THICK[b] / 2 - 0.004, zc, colour);
    }
    k.plates.add(1.02, 0.17, [x, Math.max(0.24, base - 0.13), FRONT + 0.018], (c, w, h) => {
      c.fillStyle = '#412858';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff3d8';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.66}px ${FONT}`;
      c.fillText(NAMES[b], w / 2, h * 0.54);
    }, { px: 380 });
    // the frame of the screen over it
    k.paint.box(SCREEN.w + 0.07, SCREEN.h + 0.07, 0.04, x, SCREEN.y, WALL + 0.03, 0x232a36);
  }
  /* ---- the key to the colours, over the middle screen ---- */
  k.plates.add(3.4, 0.22, [0, 2.335, WALL + 0.03], (c, w, h) => {
    c.fillStyle = '#121a2c';
    c.fillRect(0, 0, w, h);
    const x0 = w * 0.17;
    const x1 = w * 0.83;
    for (let x = x0; x < x1; x++) {
      c.fillStyle = toneOf(((x - x0) / (x1 - x0)) * 8000);
      c.fillRect(x, h * 0.08, 1.5, h * 0.36);
    }
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.font = `700 ${h * 0.44}px ${BODY}`;
    c.textAlign = 'center';
    for (const p of [0, 2000, 4000, 6000, 8000]) c.fillText(String(p), x0 + ((x1 - x0) * p) / 8000, h * 0.73);
    c.textAlign = 'left';
    c.fillText('Pressure', w * 0.02, h * 0.52);
    c.textAlign = 'right';
    c.fillText('Pa', w * 0.96, h * 0.52);
  }, { px: 300 });
  // the stand for the ribbon
  k.steel.cyl(0.018, 0.022, 1.2, 3.42, 0, 0, 0xd2a245, 8);
  k.steel.cyl(0.16, 0.18, 0.03, 3.42, 0, 0, 0xd2a245, 18);
  k.colliders.push(boxCollider(0, 0.6, FRONT - WIDE / 2 - 0.1, 6.45, 1.2, WIDE + 0.3), boxCollider(3.42, 0.6, 0, 0.3, 1.2, 0.3));
}
