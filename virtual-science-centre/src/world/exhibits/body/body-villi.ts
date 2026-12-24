// The wall of the small intestine, to build by hand: a piece of its lining, cut along the front, that starts out
// flat. A red ring pulls it up into folds; on the shelf above stand a jug of digested food, a mat of villi to set on the
// folds, and a comb of microvilli for the cells in the magnifier. Four tubes beside it collect what each wall absorbs.
// On the right is one villus cut open, with its epithelium, its capillaries and its lacteal.
// Built around its own origin: the visitor stands on the +z side.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import { fitText } from '../../../core/lettering';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { FOODS, type Food } from '../../../stations/sims/body/body-villi.model';
import { villus } from '../../body/details';
import { limb } from '../../body/mesher';
import { grip, Puppet, type Piece } from '../../body/puppet';
import { BODY, FONT } from '../../campus/base/signs';
import type { ExhibitKit } from '../../hall';

const TOP = 0.88;
const BOARD = -0.98;
/** the piece of wall: from x to x, from z to z, the height of its underside, of its flat surface, and of a fold */
const WALL = { x0: -1.42, x1: -0.14, z0: -0.82, z1: -0.34, foot: 0.98, y: 1.1, fold: 0.27, folds: 3 } as const;
/** the shelf, and where the jug, the mat of villi and the comb of microvilli stand on it */
const SHELF = { y: 1.98, z: -0.8, jug: -1.26, mat: -0.88, brush: -0.46 } as const;
/** the magnifier: its middle and radius, and how high in it the tops of the cells are */
const LENS = { x: 0.24, y: 2.14, r: 0.2, cells: 0.045 } as const;
/** the four collecting tubes */
const TUBES = { x: -0.02, length: 0.54, r: 0.036, y: [1.6, 1.4, 1.2, 1.0], z: -0.86 } as const;
/** the villus that is cut open: its middle line, its foot and tip, half its width, and how thick its epithelium is */
export const VILLUS = { x: 1.07, foot: 0.92, tip: 2.34, half: 0.26, skin: 0.055, loop: 0.13, lacteal: 0.045, lactealTip: 1.96, z: -0.74 } as const;

const COLOUR: Record<Food, number> = { glucose: 0xf0a81c, amino: 0x2f9e62, fat: 0xf6e7a6 };
/** particles in one jug of digested food: each is one hundredth of the meal */
export const PARTICLES = 100;

export interface VilliRig {
  root: THREE.Object3D;
  /** the things to take hold of */
  grips: { jug: THREE.Object3D; fold: THREE.Object3D; mat: THREE.Object3D; brush: THREE.Object3D };
  /** where the jug, the mat and the comb stand on the shelf, and where each has to go (exhibit's own space) */
  rest: { jug: THREE.Vector3; mat: THREE.Vector3; brush: THREE.Vector3 };
  goal: { jug: THREE.Vector3; mat: THREE.Vector3; brush: THREE.Vector3 };
  /** how far the red ring travels up, in metres */
  lift: number;
  wall: typeof WALL;
  /** height of the lining at a place along the wall */
  surface(x: number): number;
  setFolds(f: number): void;
  /** the villi on the wall, from 0 (none) to 1 (full height) */
  setVilli(k: number): void;
  /** the microvilli on the magnified cells, and on the villi of the wall */
  setMicrovilli(k: number): void;
  /** a place for the jug, how far it is tipped (radians), and whether food runs out of it */
  setJug(at: THREE.Vector3, tip: number, runs: boolean): void;
  setMat(at: THREE.Vector3 | null): void;
  setBrush(at: THREE.Vector3 | null): void;
  /** what a tube has collected, in per cent */
  setTube(i: number, percent: number): void;
  tubeEnd(i: number, out: THREE.Vector3): THREE.Vector3;
  /** the particles of the meal and the three to sort: made for an experiment, freed after it */
  effects(on: boolean): void;
  /** one particle of the meal; hidden when `size` is 0 */
  particle(i: number, x: number, y: number, z: number, size: number): void;
  particlesDone(): void;
  /** the three particles to sort: `joined` shows fatty acids and glycerol as a fat */
  tokens: Record<Food, THREE.Object3D> | null;
  setToken(food: Food, at: THREE.Vector3 | null, joined?: boolean): void;
  setLive(on: boolean): void;
  toWorld(v: THREE.Vector3): THREE.Vector3;
  toLocal(v: THREE.Vector3): THREE.Vector3;
  /** unit vectors in world space: up, and out of the exhibit towards the visitor */
  up: THREE.Vector3;
  front: THREE.Vector3;
}

const fold = (x: number): number => (0.5 - 0.5 * Math.cos(2 * Math.PI * WALL.folds * THREE.MathUtils.clamp((x - WALL.x0) / (WALL.x1 - WALL.x0), 0, 1))) ** 1.15;

/** the lining as a flat sheet of points: y is 0 on its surface, and less below it, down to -1 at its foot */
function lining(): Piece[] {
  const N = 60;
  const strip = (z0: number, y0: number, z1: number, y1: number, colour: number, normal: [number, number, number]): Piece => {
    const pos: number[] = [];
    const nor: number[] = [];
    for (let i = 0; i < N; i++) {
      const [a, b] = [i, i + 1].map((k) => WALL.x0 + ((WALL.x1 - WALL.x0) * k) / N);
      for (const [x, y, z] of [[a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y1, z1], [b, y0, z0], [a, y0, z0]]) {
        pos.push(x, y, z);
        nor.push(...normal);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return [g, colour];
  };
  const end = (x: number, side: number): Piece => {
    const g = new THREE.PlaneGeometry(WALL.z1 - WALL.z0, 1).rotateY((side * Math.PI) / 2).translate(x, -0.5, (WALL.z0 + WALL.z1) / 2);
    g.deleteAttribute('uv');
    return [g, 0xf3c3b2];
  };
  return [
    strip(WALL.z0, 0, (WALL.z0 + WALL.z1) / 2, 0, 0xe58d7b, [0, 1, 0]),
    strip((WALL.z0 + WALL.z1) / 2, 0, WALL.z1, 0, 0xe58d7b, [0, 1, 0]),
    // the cut: the epithelium, thin and dark, over the tissue below it
    strip(WALL.z1, 0, WALL.z1, -0.028, 0xc9584d, [0, 0, 1]),
    strip(WALL.z1, -0.028, WALL.z1, -1, 0xf7d3c5, [0, 0, 1]),
    end(WALL.x0, -1),
    end(WALL.x1, 1),
  ];
}

const bare = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  g.deleteAttribute('uv');
  return g;
};

/** a row of fine bristles `width` wide, their feet on y = 0 */
function comb(width: number, height: number, n: number): THREE.BufferGeometry[] {
  return Array.from({ length: n }, (_, i) => bare(new THREE.CylinderGeometry(0.0035, 0.0042, height, 4, 1, true)).translate(-width / 2 + (width * (i + 0.5)) / n, height / 2, 0));
}

/** the outline of the villus, a finger with a round tip, `by` metres inside its edge */
function finger(c: CanvasRenderingContext2D | THREE.Shape, half: number, foot: number, tip: number, x = 0): void {
  c.moveTo(x - half, foot);
  c.lineTo(x - half, tip);
  if (c instanceof THREE.Shape) c.absarc(x, tip, half, Math.PI, 0, true);
  else c.arc(x, tip, half, Math.PI, 0);
  c.lineTo(x + half, foot);
}

export function build(kit: ExhibitKit): Exhibit<VilliRig> {
  const object = new THREE.Group();

  /* ---- what never moves ---- */
  kit.paint.box(3.0, TOP - 0.04, 0.92, 0, (TOP - 0.04) / 2, -0.54, 0x8f2747);
  kit.steel.box(3.06, 0.04, 0.98, 0, TOP - 0.02, -0.54, 0x2a2f38);
  kit.colliders.push(boxCollider(0, 1.3, -0.55, 3.06, 2.6, 0.98));
  kit.paint.box(2.96, 2.58 - TOP, 0.03, 0, (2.58 + TOP) / 2, BOARD - 0.015, 0xb7d0d8);
  // the muscle under the lining: the stand of the model wall
  kit.paint.box(WALL.x1 - WALL.x0, WALL.foot - TOP, WALL.z1 - WALL.z0, (WALL.x0 + WALL.x1) / 2, (WALL.foot + TOP) / 2, (WALL.z0 + WALL.z1) / 2, 0xa84a3f);
  // the shelf with its three names
  const shelf = [WALL.x0 - 0.02, -0.24] as const;
  kit.steel.box(shelf[1] - shelf[0], 0.035, 0.26, (shelf[0] + shelf[1]) / 2, SHELF.y - 0.0175, -0.84, 0x59626e);
  const name = (x: number, w: number, text: string) =>
    kit.plates.add(w, 0.085, [x, SHELF.y - 0.075, -0.71], (c, W, H) => {
      c.fillStyle = '#fbf7f0';
      c.beginPath();
      c.roundRect(0, 0, W, H, H * 0.25);
      c.fill();
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${H * 0.62}px ${FONT}`;
      fitText(c, text, W / 2, H * 0.54, W * 0.92);
    });
  name(SHELF.jug, 0.36, 'Digested food');
  name(SHELF.mat, 0.26, 'Villi');
  name(SHELF.brush, 0.34, 'Microvilli');

  // the magnifier: cells of the epithelium, very much enlarged
  kit.steel.add(new THREE.TorusGeometry(LENS.r + 0.012, 0.016, 6, 32).translate(LENS.x, LENS.y, BOARD + 0.06), 0xd8b25a, 'keep');
  kit.paint.add(new THREE.CylinderGeometry(LENS.r + 0.01, LENS.r + 0.01, 0.05, 32).rotateX(Math.PI / 2).translate(LENS.x, LENS.y, BOARD + 0.025), 0xdfeaf0);
  kit.steel.beam([LENS.x - 0.17, LENS.y - 0.13, BOARD + 0.05], [WALL.x1 - 0.2, 1.42, WALL.z0 + 0.1], 0.012, 0xd8b25a);
  kit.plates.add(LENS.r * 2, LENS.r * 2, [LENS.x, LENS.y, BOARD + 0.056], (c, W, H) => {
    c.beginPath();
    c.arc(W / 2, H / 2, W / 2 - 1, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#e4eff5';
    c.fillRect(0, 0, W, H);
    const top = H * (0.5 - LENS.cells / (2 * LENS.r));
    for (let i = -1; i < 4; i++) {
      const x = W * (0.02 + i * 0.32);
      c.fillStyle = '#f0a596';
      c.strokeStyle = '#a2463d';
      c.lineWidth = W * 0.012;
      c.beginPath();
      c.rect(x, top, W * 0.32, H * 0.5);
      c.fill();
      c.stroke();
      c.fillStyle = '#7d3550';
      c.beginPath();
      c.ellipse(x + W * 0.16, top + H * 0.32, W * 0.07, H * 0.1, 0, 0, Math.PI * 2);
      c.fill();
    }
  });
  kit.plates.add(0.36, 0.07, [LENS.x, LENS.y + LENS.r + 0.075, BOARD + 0.03], (c, W, H) => {
    c.fillStyle = '#fbf7f0';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#14213a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 ${H * 0.72}px ${BODY}`;
    c.fillText('Cells enlarged', W / 2, H * 0.54, W * 0.98);
  });

  // the collecting tubes on a pale board, each with its name above it
  kit.paint.box(0.72, 0.86, 0.02, TUBES.x + TUBES.length / 2 + 0.03, 1.36, BOARD + 0.01, 0xf3eee2);
  ['Flat wall', 'Folds', 'Villi', 'Microvilli'].forEach((text, i) =>
    kit.plates.add(0.5, 0.07, [TUBES.x + 0.25, TUBES.y[i] + 0.085, BOARD + 0.023], (c, W, H) => {
      c.fillStyle = '#f3eee2';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#14213a';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `700 ${H * 0.82}px ${BODY}`;
      c.fillText(text, 1, H * 0.54, W - 2);
    }));
  for (const y of TUBES.y) {
    // an open gutter: the student sees how far it is filled
    kit.paint.box(TUBES.length, TUBES.r * 1.6, 0.03, TUBES.x + TUBES.length / 2, y, TUBES.z - 0.05, 0x33475a);
    for (const x of [TUBES.x, TUBES.x + TUBES.length]) kit.steel.add(new THREE.CylinderGeometry(TUBES.r + 0.008, TUBES.r + 0.008, 0.018, 12).rotateZ(Math.PI / 2).translate(x, y, TUBES.z), 0x8b929b);
  }

  /* the villus, cut open: a thick outline for the epithelium, painted with its cells, and vessels that stand out of it */
  const V = VILLUS;
  const round = V.tip - V.half;
  const cutOut = (half: number, z: number, deep: number, colour: number) => {
    const s = new THREE.Shape();
    finger(s, half, V.foot - 0.04, round);
    kit.paint.add(new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 14 }).translate(V.x, 0, z - deep), colour);
  };
  cutOut(V.half, V.z - 0.02, 0.2, 0xf0a08f);
  const inner = V.half - V.skin;
  cutOut(inner, V.z - 0.012, 0.012, 0xfce9dd);
  // the cells of the epithelium: a wall between each and the next, and a nucleus in every one
  const cell = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const long = Math.hypot(x1 - x0, y1 - y0);
    kit.paint.add(new THREE.PlaneGeometry(long, 0.007).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate(V.x + (x0 + x1) / 2, (y0 + y1) / 2, V.z - 0.016), 0xa84c42);
    kit.paint.add(new THREE.CircleGeometry(0.0125, 7).translate(V.x + nx, ny, V.z - 0.015), 0x7d3550);
  };
  const deep = V.half * 0.36 + inner * 0.64;
  for (let y = round; y > TOP + 0.03; y -= 0.066) for (const s of [-1, 1]) cell(s * V.half, y, s * inner, y, s * deep, y - 0.033);
  for (let i = 0; i <= 13; i++) {
    const [p, q] = [(Math.PI * i) / 13, (Math.PI * (i + 0.5)) / 13];
    if (i) cell(Math.cos(p) * V.half, round + Math.sin(p) * V.half, Math.cos(p) * inner, round + Math.sin(p) * inner, i < 13 ? Math.cos(q) * deep : 0, i < 13 ? round + Math.sin(q) * deep : round);
  }
  // the capillaries: blood comes up on the left (red) and leaves on the right (blue), past many cross-links
  const pipe = (line: [number, number, number, number][], along: number, round = 7) => limb(line.map(([x, y, z, r]) => [V.x + x, y, V.z + z, r] as [number, number, number, number]), along, round);
  const blood = (p: THREE.Vector3, c: THREE.Color) => {
    const t = THREE.MathUtils.smoothstep((p.x - V.x) / V.loop, -0.9, 0.9);
    c.setRGB(0.62 - 0.56 * t, 0.035 + 0.075 * t, 0.035 + 0.44 * t);
  };
  const L = V.loop;
  const crown = 2.1;
  // (the batch hands each point to `shade` in the exhibit's own space moved to its anchor, so the colour is set before that)
  const vessel = (g: THREE.BufferGeometry) => {
    const o = g.index ? g.toNonIndexed() : g;
    const p = o.attributes.position;
    const point = new THREE.Vector3();
    const colours: THREE.Color[] = [];
    for (let i = 0; i < p.count; i++) {
      const c = new THREE.Color();
      blood(point.fromBufferAttribute(p, i), c);
      colours.push(c);
    }
    let i = 0;
    kit.paint.add(o, 0xffffff, 'box', (_p, c) => void c.copy(colours[i++]));
  };
  vessel(pipe([[-L, V.foot, 0.01, 0.021], [-L, 1.5, 0.01, 0.02], [-L, crown - 0.06, 0.01, 0.018], [-L * 0.62, crown + 0.06, 0.01, 0.017], [0, crown + 0.095, 0.01, 0.016], [L * 0.62, crown + 0.06, 0.01, 0.017], [L, crown - 0.06, 0.01, 0.018], [L, 1.5, 0.01, 0.02], [L, V.foot, 0.01, 0.021]], 32));
  const R = rng(31);
  for (let i = 0; i < 7; i++) {
    const y = 1.08 + i * 0.145;
    const lean = (R() - 0.5) * 0.09;
    vessel(pipe([[-L, y - lean, 0.008, 0.011], [-L * 0.5, y + 0.02, 0.0, 0.01], [L * 0.5, y - 0.01, 0.0, 0.01], [L, y + lean, 0.008, 0.011]], 5, 5));
  }
  // the lacteal: one wide vessel with a closed end, in front of the cross-links
  kit.paint.add(pipe([[0, V.foot, 0.02, V.lacteal], [0, 1.4, 0.02, V.lacteal], [0, V.lactealTip - 0.08, 0.02, V.lacteal * 0.95], [0, V.lactealTip, 0.02, V.lacteal * 0.5]], 14), 0xf2dc8a);

  /* ---- what moves, in one mesh ---- */
  const jug = (): Piece[] => {
    const outline = [[0, 0], [0.062, 0], [0.078, 0.03], [0.08, 0.1], [0.06, 0.155], [0.066, 0.19]].map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
    return [
      [bare(new THREE.LatheGeometry(outline, 18)), 0xf4efe2],
      [bare(new THREE.CircleGeometry(0.06, 16).rotateX(-Math.PI / 2).translate(0, 0.168, 0)), 0xb98a3c],
      [bare(new THREE.TorusGeometry(0.052, 0.011, 6, 12, Math.PI).rotateZ(Math.PI / 2).translate(-0.072, 0.1, 0)), 0xf4efe2],
      [bare(new THREE.ConeGeometry(0.026, 0.06, 8).rotateZ(-2.2).translate(0.07, 0.178, 0)), 0xf4efe2],
      [bare(new THREE.CylinderGeometry(0.081, 0.081, 0.03, 18, 1, true).translate(0, 0.075, 0)), 0x2f7fe0],
    ];
  };
  const small = (): THREE.BufferGeometry[] => Array.from({ length: 21 }, (_, i) => villus().scale(0.3, 0.3, 0.3).translate(-0.1 + (i % 7) * 0.033, 0.018, -0.035 + Math.floor(i / 7) * 0.035));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const works = new Puppet('body-villi-works', {
    lining: lining(),
    ring: [
      [bare(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 8).translate(0, 0.05, 0)), 0x3a3f48],
      [bare(new THREE.TorusGeometry(0.05, 0.015, 8, 22).translate(0, 0.145, 0)), 0xd9483b],
    ],
    jug: jug(),
    stream: [[bare(new THREE.CylinderGeometry(0.011, 0.007, 1, 8).translate(0, -0.5, 0)), 0xb98a3c]],
    mat: [[bare(new THREE.BoxGeometry(0.25, 0.018, 0.13).translate(0, 0.009, 0)), 0xc9584d], ...small().map((g): Piece => [g, 0xf2a78f])],
    brush: [[bare(new THREE.BoxGeometry(0.27, 0.022, 0.05).translate(0, 0.011, 0)), 0x7d3550], ...comb(0.25, 0.09, 26).map((g): Piece => [g.translate(0, 0.02, 0), 0xf7c3b4])],
    fringe: comb(LENS.r * 1.86, 0.075, 34).map((g): Piece => [g, 0xc9584d]),
    ...Object.fromEntries(TUBES.y.map((_, i) => [`tube${i}`, [[bare(new THREE.CylinderGeometry(TUBES.r - 0.006, TUBES.r - 0.006, 1, 10).rotateZ(Math.PI / 2).translate(0.5, 0, 0)), 0xe9b13a]] as Piece[]])),
  }, material);
  object.add(works.mesh);

  /* ---- the villi on the wall ---- */
  const one = villus();
  const cells = new THREE.MeshStandardMaterial({ color: 0xf2a78f, roughness: 0.5, envMapIntensity: 0.6 });
  // spread evenly along the folded lining, not along the ground
  const places: { x: number; z: number; q: THREE.Quaternion; s: number }[] = [];
  {
    const n = 400;
    const run = [0];
    const xAt = (i: number): number => WALL.x0 + ((WALL.x1 - WALL.x0) * i) / n;
    for (let i = 1; i <= n; i++) run.push(run[i - 1] + Math.hypot(xAt(i) - xAt(i - 1), WALL.fold * (fold(xAt(i)) - fold(xAt(i - 1)))));
    const [across, deep] = [34, 6];
    const r = rng(5);
    let k = 0;
    for (let i = 0; i < across; i++) {
      const s = ((i + 0.5) / across) * run[n];
      while (run[k + 1] < s) k++;
      const x = xAt(k);
      const slope = (WALL.fold * (fold(x + 0.004) - fold(x - 0.004))) / 0.008;
      const up = new THREE.Vector3(-slope, 1, 0).normalize();
      for (let j = 0; j < deep; j++) {
        const lean = up.clone().add(new THREE.Vector3((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25)).normalize();
        places.push({ x, z: WALL.z0 + 0.03 + ((WALL.z1 - WALL.z0 - 0.05) * (j + (i % 2) * 0.5)) / (deep - 0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean), s: 0.3 + 0.07 * r() });
      }
    }
  }
  const carpet = new THREE.InstancedMesh(one, cells, places.length);
  carpet.name = 'body-villi-model';
  carpet.frustumCulled = false;
  carpet.visible = false;
  object.add(carpet);

  /* ---- the grips ---- */
  const grips = { jug: grip(0.22, 0.24, 0.16), fold: grip(0.15, 0.16, 0.08), mat: grip(0.28, 0.13, 0.14), brush: grip(0.3, 0.15, 0.1) };
  object.add(...Object.values(grips));

  const rest = { jug: new THREE.Vector3(SHELF.jug, SHELF.y, SHELF.z), mat: new THREE.Vector3(SHELF.mat, SHELF.y, SHELF.z), brush: new THREE.Vector3(SHELF.brush, SHELF.y, SHELF.z) };
  const middle = (WALL.x0 + WALL.x1) / 2;
  const goal = { jug: new THREE.Vector3(WALL.x0 + 0.14, 1.62, -0.58), mat: new THREE.Vector3(middle, WALL.y + WALL.fold + 0.05, -0.5), brush: new THREE.Vector3(LENS.x, LENS.y + LENS.cells, BOARD + 0.11) };

  let folds = -1;
  const surface = (x: number): number => WALL.y + WALL.fold * Math.max(0, folds) * fold(x);
  const setFolds = (f: number) => {
    const next = THREE.MathUtils.clamp(f, 0, 1);
    if (next === folds) return;
    folds = next;
    works.bend('lining', (p, n) => {
      const y = surface(p.x);
      if (n.y > 0.5) n.set(-(surface(p.x + 0.004) - surface(p.x - 0.004)) / 0.008, 1, 0).normalize();
      p.y = p.y <= -0.999 ? WALL.foot : y + p.y;
    });
    // the ring has done its work once the folds are up
    if (folds < 1) works.at('ring', middle, surface(middle) - 0.02, WALL.z1 + 0.012);
    else works.hide('ring');
    grips.fold.position.set(middle, surface(middle) + 0.12, WALL.z1 + 0.012);
  };
  const [m, at, size] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3()];
  let grown = -1;
  const setVilli = (k: number) => {
    if (k === grown) return;
    grown = k;
    carpet.visible = k > 0.01;
    if (!carpet.visible) return;
    places.forEach((p, i) => carpet.setMatrixAt(i, m.compose(at.set(p.x, surface(p.x), p.z), p.q, size.set(p.s, p.s * k, p.s))));
    carpet.instanceMatrix.needsUpdate = true;
  };
  const place = (id: 'mat' | 'brush') => (where: THREE.Vector3 | null) => {
    if (!where) {
      works.hide(id);
      return;
    }
    works.at(id, where.x, where.y, where.z);
    grips[id].position.copy(where).add(at.set(0, 0.06, 0));
  };
  const tip = new THREE.Vector3();
  const rig: VilliRig = {
    root: object,
    grips,
    rest,
    goal,
    lift: WALL.fold,
    wall: WALL,
    surface,
    setFolds,
    setVilli,
    setMicrovilli(k) {
      if (k > 0.01) works.at('fringe', LENS.x, LENS.y + LENS.cells, BOARD + 0.075, 0, 0, 0, 1, k, 1);
      else works.hide('fringe');
      // the villi of the wall get a paler, velvety edge
      cells.color.setHex(0xf2a78f).lerp(new THREE.Color(0xffd9c9), k * 0.7);
    },
    setJug(where, tilt, runs) {
      works.at('jug', where.x, where.y, where.z, 0, 0, -tilt);
      grips.jug.position.copy(where).add(at.set(0, 0.1, 0));
      if (!runs) {
        works.hide('stream');
        return;
      }
      // out of the lip of the tipped jug, straight down to the wall
      tip.set(0.085 * Math.cos(tilt) + 0.19 * Math.sin(tilt), -0.085 * Math.sin(tilt) + 0.19 * Math.cos(tilt), 0).add(where);
      works.at('stream', tip.x, tip.y, tip.z, 0, 0, 0, 1, Math.max(0.01, tip.y - surface(tip.x)), 1);
    },
    setMat: place('mat'),
    setBrush: place('brush'),
    setTube(i, percent) {
      if (percent <= 0) works.hide(`tube${i}`);
      else works.at(`tube${i}`, TUBES.x, TUBES.y[i], TUBES.z, 0, 0, 0, (TUBES.length * percent) / 100, 1, 1);
    },
    tubeEnd: (i, out) => rig.toWorld(out.set(TUBES.x + TUBES.length - 0.04, TUBES.y[i] - 0.05, TUBES.z + 0.04)),
    tokens: null,
    effects,
    particle(i, x, y, z, s) {
      meal?.setMatrixAt(i, m.makeScale(s, s, s).setPosition(x, y, z));
    },
    particlesDone() {
      if (meal) meal.instanceMatrix.needsUpdate = true;
    },
    setToken(food, where, joined = false) {
      const t = rig.tokens?.[food];
      if (!t) return;
      t.visible = !!where;
      if (where) t.position.copy(where);
      if (food === 'fat') {
        t.children[0].visible = !joined;
        t.children[1].visible = joined;
      }
    },
    setLive(on) {
      material.emissive.setHex(on ? 0x140806 : 0x000000);
      object.updateWorldMatrix(true, false);
      rig.up.set(0, 1, 0).transformDirection(object.matrixWorld);
      rig.front.set(0, 0, 1).transformDirection(object.matrixWorld);
    },
    toWorld(v) {
      object.updateWorldMatrix(true, false);
      return v.applyMatrix4(object.matrixWorld);
    },
    toLocal(v) {
      object.updateWorldMatrix(true, false);
      return object.worldToLocal(v);
    },
    up: new THREE.Vector3(0, 1, 0),
    front: new THREE.Vector3(0, 0, 1),
  };

  /* ---- the particles, only while the station runs ---- */
  let meal: THREE.InstancedMesh | null = null;
  let sort: THREE.Group | null = null;
  function effects(on: boolean): void {
    if (on === !!meal) return;
    if (!on) {
      meal!.removeFromParent();
      meal!.geometry.dispose();
      (meal!.material as THREE.Material).dispose();
      meal!.dispose();
      sort!.removeFromParent();
      sort!.traverse((o) => {
        const x = o as THREE.Mesh;
        if (!x.isMesh) return;
        x.geometry.dispose();
        (x.material as THREE.Material).dispose();
      });
      meal = sort = rig.tokens = null;
      return;
    }
    meal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0135, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.4 }), PARTICLES);
    meal.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < PARTICLES; i++) {
      meal.setMatrixAt(i, m.makeScale(0, 0, 0));
      meal.setColorAt(i, c.setHex(COLOUR[FOODS[i % 3]]));
    }
    object.add(meal);
    sort = new THREE.Group();
    const token = (parts: [THREE.BufferGeometry, number][]): THREE.Group => {
      const g = new THREE.Group();
      for (const [geometry, colour] of parts) g.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.35 })));
      return g;
    };
    const glucose = token([[new THREE.CylinderGeometry(0.047, 0.047, 0.03, 6).rotateX(Math.PI / 2), COLOUR.glucose]]);
    const amino = token([[new THREE.SphereGeometry(0.042, 16, 12), COLOUR.amino]]);
    const fat = new THREE.Group();
    // glycerol, a small block, and three fatty acids, long chains: apart outside the wall, joined to a fat inside it
    const loose = token([
      [new THREE.BoxGeometry(0.022, 0.075, 0.022).translate(-0.05, 0, 0), 0xb06ad0],
      ...[-1, 0, 1].map((k): [THREE.BufferGeometry, number] => [new THREE.CapsuleGeometry(0.0095, 0.06, 4, 8).rotateZ(Math.PI / 2).translate(0.022, k * 0.032, 0), 0xe8c33a]),
    ]);
    fat.add(loose, token([[new THREE.SphereGeometry(0.044, 16, 12), COLOUR.fat]]));
    sort.add(glucose, amino, fat);
    for (const t of [glucose, amino, fat]) t.visible = false;
    object.add(sort);
    rig.tokens = { glucose, amino, fat };
  }

  setFolds(0);
  setVilli(0);
  rig.setMicrovilli(0);
  rig.setJug(rest.jug, 0, false);
  rig.setMat(rest.mat);
  rig.setBrush(rest.brush);
  TUBES.y.forEach((_, i) => rig.setTube(i, 0));

  return {
    object,
    rig,
    shot: { position: [0, 1.7, 2.35], target: [0, 1.7, -0.6], fov: 58 },
    dispose() {
      effects(false);
      works.dispose();
      carpet.dispose();
      one.dispose();
      cells.dispose();
      for (const g of Object.values(grips)) {
        g.geometry.dispose();
        (g.material as THREE.Material).dispose();
      }
    },
  };
}
