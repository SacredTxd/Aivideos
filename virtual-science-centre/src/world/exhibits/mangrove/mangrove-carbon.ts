// The carbon table in the shelter: a sloping table model of the carbon cycle in a mangrove. Four stores are
// drawn large (the air, the trees, the animals, the mud) with wells that hold carbon as black balls; one ball
// is gold, to be followed. A handle for each process moves one ball; a year crank runs a model year; an arrow
// is turned to predict; and the tree block lifts off the table to clear the forest.
// Built around its own origin: the visitor stands on the +z side; the shelter's wall is behind, at -z.
// The table leans back, so everything on it is placed in the table's own space: x across, y up the slope,
// z out of its face.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { BALLS, PROCESSES, START_PLACES, type Guess, type Place, type Process } from '../../../stations/sims/mangrove/mangrove-carbon.model';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';
import { fitText } from '../../../core/lettering';

/** how far the table leans back from upright, and where the middle of its bottom edge is */
const TILT = Math.PI / 6;
const Y0 = 1.0;
const Z0 = -0.2;
const W = 2.9;
const H = 1.1;
/** a ball's radius */
const BALL = 0.03;

/** a handle: where its knob rests, the way it is worked and how far it travels */
export interface HandleSpot {
  u: number;
  v: number;
  du: number;
  dv: number;
  travel: number;
}
const spot = (u: number, v: number, du: number, dv: number, travel = 0.06): HandleSpot => ({ u, v, du, dv, travel });

/** Where things are on the table, in the table's own space (metres). */
export const RIG = {
  tilt: TILT,
  origin: [0, Y0, Z0] as [number, number, number],
  ball: BALL,
  handles: {
    photosynthesis: spot(-0.9, 0.785, 0, -1),
    'respire-tree': spot(-0.52, 0.715, 0, 1),
    burn: spot(-0.2, 0.715, 0, 1),
    'respire-animal': spot(0.36, 0.715, 0, 1),
    'air-animal': spot(0.72, 0.785, 0, -1),
    feeding: spot(0.06, 0.56, 1, 0),
    'death-tree': spot(-0.66, 0.345, 0, -1, 0.05),
    'death-animal': spot(0.5, 0.345, 0, -1, 0.05),
    decompose: spot(1.08, 0.47, 0, 1),
    bury: spot(-0.62, 0.215, 0, -1),
  } as Record<Process, HandleSpot>,
  crank: { u: 1.29, v: 0.9, r: 0.085 },
  /** the prediction arrow, and the angle it points at for each guess (unset, it points left) */
  arrow: { u: 1.3, v: 0.41, angles: { rises: Math.PI / 2, same: 0, falls: -Math.PI / 2 } as Record<Guess, number>, unset: Math.PI },
  /** the tree block: where it stands, and where it lies when it is off the table */
  tree: { on: [-1.03, 0.52], off: [-1.24, 0.95] } as { on: [number, number]; off: [number, number] },
} as const;

/** Where the ball of a given rank in a place sits, in the table's space. */
export function slot(place: Place, rank: number): [number, number] {
  const grid = (u0: number, v0: number, cols: number, rows: number, du = 0.08, dv = -0.08): [number, number] => {
    const i = Math.min(rank, cols * rows - 1);
    return [u0 + (i % cols) * du, v0 + Math.floor(i / cols) * dv];
  };
  if (place === 'air') return grid(-0.44, 0.99, 12, 2);
  if (place === 'tree') return grid(-0.82, 0.57, 8, 2);
  if (place === 'animal') return grid(0.34, 0.57, 7, 2);
  if (place === 'litter') return grid(-0.36, 0.205, 10, 1);
  return grid(-0.4, 0.125, 11, 2, 0.08, -0.07);
}

export interface CarbonRig {
  /** the exhibit itself */
  root: THREE.Object3D;
  /** the sloping table: every position below is in its space */
  table: THREE.Object3D;
  /** what to take hold of: unseen boxes at the handles, the crank, the arrow and the tree block */
  grips: { handles: Record<Process, THREE.Object3D>; crank: THREE.Object3D; arrow: THREE.Object3D; tree: THREE.Object3D };
  /** a handle, by how far it is pushed along its travel (0 to 1) */
  setHandle(p: Process, pushed: number): void;
  /** a ball by its middle; the marked ball is gold */
  setBall(i: number, x: number, y: number, z: number, marked: boolean): void;
  setCrank(angle: number): void;
  setArrow(angle: number): void;
  /** the tree block by its middle, and how far it is turned on to its side */
  setTree(x: number, y: number, z: number, turn: number): void;
}

const KNOB_TINT: Record<Process, number> = {
  photosynthesis: 0x3f9b4b,
  feeding: 0xe08a2c,
  'respire-tree': 0x3d7fc4,
  'respire-animal': 0x3d7fc4,
  'death-tree': 0x7a5a3a,
  'death-animal': 0x7a5a3a,
  decompose: 0x8a5fb0,
  bury: 0x4a4038,
  burn: 0xd23a2a,
  'air-animal': 0x8f989e,
};
const ARROW_INK: Record<Process, string> = {
  photosynthesis: '#2f7d3a',
  feeding: '#c26f14',
  'respire-tree': '#2c66a6',
  'respire-animal': '#2c66a6',
  'death-tree': '#6b4c2f',
  'death-animal': '#6b4c2f',
  decompose: '#6d4691',
  bury: '#3a322c',
  burn: '#b3261e',
  'air-animal': '#7b848b',
};

export function build(kit: ExhibitKit): Exhibit<CarbonRig> {
  const object = new THREE.Group();
  const R = RIG;
  /** a piece made in the table's space, moved into the exhibit's */
  const lean = (geometry: THREE.BufferGeometry, u: number, v: number, w: number): THREE.BufferGeometry => geometry.translate(u, v, w).rotateX(-TILT).translate(0, Y0, Z0);

  /* ---- what never moves ---- */
  // the plinth, the posts behind and the table itself with its rim and ledge
  kit.timber.box(2.6, 0.92, 0.42, 0, 0.46, -0.52, 0x6b583f);
  for (const x of [-1.34, 1.34]) kit.timber.box(0.08, 1.86, 0.08, x, 0.93, -0.8, 0x6b583f);
  kit.timber.add(lean(new THREE.BoxGeometry(W + 0.1, H + 0.08, 0.05), 0, H / 2, -0.027), 0x7b674b);
  kit.timber.add(lean(new THREE.BoxGeometry(W + 0.1, 0.04, 0.03), 0, H + 0.02, 0.013), 0x5d4b34);
  kit.timber.add(lean(new THREE.BoxGeometry(W + 0.1, 0.05, 0.09), 0, -0.025, 0.02), 0x5d4b34);
  for (const x of [-1, 1]) kit.timber.add(lean(new THREE.BoxGeometry(0.03, H + 0.08, 0.03), x * (W / 2 + 0.035), H / 2, 0.013), 0x5d4b34);
  kit.colliders.push(boxCollider(0, 1.0, -0.5, W + 0.12, 2.0, 0.72));

  /* ---- the sloping table ---- */
  const table = new THREE.Group();
  table.position.set(0, Y0, Z0);
  table.rotation.x = -TILT;
  object.add(table);

  /* ---- the table's printed face ---- */
  const PX = 600;
  const face = makeScreen(Math.round(W * PX), Math.round(H * PX), W, H, false);
  face.mesh.position.set(0, H / 2, 0.002);
  face.mesh.receiveShadow = true;
  table.add(face.mesh);
  {
    const { c, w, h } = face;
    const X = (u: number) => (u + W / 2) * PX;
    const Y = (v: number) => (H - v) * PX;
    const M = (m: number) => m * PX;
    const area = (u0: number, v0: number, u1: number, v1: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(X(u0), Y(v1), M(u1 - u0), M(v1 - v0), M(0.025));
      c.fill();
      c.strokeStyle = 'rgba(40,34,24,0.45)';
      c.lineWidth = 3;
      c.stroke();
    };
    const words = (text: string, u: number, v: number, size: number, ink = '#2a2418', weight = 800, align: CanvasTextAlign = 'left', max?: number) => {
      c.fillStyle = ink;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.font = `${weight} ${Math.round(M(size))}px ${weight >= 700 ? FONT : BODY}`;
      fitText(c, text, X(u), Y(v), max === undefined ? undefined : M(max));
    };
    /** an arrow along a line of points, with its head at the last */
    const arrow = (points: [number, number][], ink: string, width = 0.022, dashed = false) => {
      c.strokeStyle = ink;
      c.fillStyle = ink;
      c.lineWidth = M(width);
      c.lineJoin = 'round';
      c.setLineDash(dashed ? [M(0.03), M(0.022)] : []);
      const [bu, bv] = points[points.length - 1];
      const [au, av] = points[points.length - 2];
      const l = Math.hypot(bu - au, bv - av) || 1;
      const du = (bu - au) / l;
      const dv = (bv - av) / l;
      const head = width * 2.4;
      c.beginPath();
      points.forEach(([u, v], i) => (i ? c.lineTo(X(i === points.length - 1 ? u - du * head : u), Y(i === points.length - 1 ? v - dv * head : v)) : c.moveTo(X(u), Y(v))));
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.moveTo(X(bu), Y(bv));
      c.lineTo(X(bu - du * head - dv * head * 0.6), Y(bv - dv * head + du * head * 0.6));
      c.lineTo(X(bu - du * head + dv * head * 0.6), Y(bv - dv * head - du * head * 0.6));
      c.fill();
    };
    c.fillStyle = '#efe6d0';
    c.fillRect(0, 0, w, h);

    // the four stores
    area(-1.0, 0.84, 1.0, 1.07, '#d3e7f4');
    area(-1.17, 0.38, -0.08, 0.66, '#cfe3c2');
    area(0.26, 0.38, 1.0, 0.66, '#f3dcbd');
    area(-1.17, 0.02, 1.0, 0.255, '#a98c6c');
    c.fillStyle = '#86694c';
    c.fillRect(X(-1.16), Y(0.165), M(2.15), M(0.14));
    words('THE AIR', -0.97, 0.99, 0.05);
    words('carbon dioxide', -0.97, 0.925, 0.034, '#2a2418', 600);
    words('THE TREES', -0.83, 0.43, 0.04, '#24401f');
    words('THE ANIMALS', 0.31, 0.43, 0.04, '#5a3a12');
    words('THE MUD', -1.14, 0.215, 0.04, '#2a1d10');
    words('dead matter, waste', -0.93, 0.215, 0.03, '#2a1d10', 600, 'left', 0.27);
    words('BURIED', -1.14, 0.1, 0.036, '#f4e9d6');
    words('very little oxygen here:', 0.46, 0.125, 0.034, '#f4e9d6', 600, 'left', 0.5);
    words('decomposition is slow', 0.46, 0.07, 0.034, '#f4e9d6', 600, 'left', 0.5);
    // where the tree block stands (stumps show when it is lifted off) and where it lies when it is off
    c.fillStyle = '#8a6a48';
    for (const du of [-0.06, 0.05]) c.fillRect(X(R.tree.on[0] + du - 0.02), Y(0.45), M(0.04), M(0.05));
    words('stumps', R.tree.on[0], 0.48, 0.024, '#5a4630', 600, 'center');
    c.strokeStyle = 'rgba(40,34,24,0.5)';
    c.lineWidth = 3;
    c.setLineDash([M(0.02), M(0.015)]);
    c.strokeRect(X(-1.42), Y(1.07), M(0.37), M(0.23));
    c.setLineDash([]);
    words('TREE BLOCK OFF:', -1.235, 0.98, 0.026, '#2a2418', 800, 'center', 0.34);
    words('the forest is cleared', -1.235, 0.93, 0.024, '#2a2418', 600, 'center', 0.34);
    // a crab for the animals
    c.fillStyle = '#c8632a';
    c.beginPath();
    c.ellipse(X(0.92), Y(0.5), M(0.045), M(0.03), 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#c8632a';
    c.lineWidth = M(0.012);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(X(0.92 + s * 0.055), Y(0.545), M(0.02), 0, Math.PI * 2);
      c.stroke();
      for (const k of [0, 1, 2]) {
        c.beginPath();
        c.moveTo(X(0.92 + s * 0.035), Y(0.49 - k * 0.012));
        c.lineTo(X(0.92 + s * 0.07), Y(0.465 - k * 0.012));
        c.stroke();
      }
    }

    // the wells
    c.fillStyle = 'rgba(30,24,16,0.2)';
    const wells = (place: Place, n: number) => {
      for (let i = 0; i < n; i++) {
        const [u, v] = slot(place, i);
        c.beginPath();
        c.arc(X(u), Y(v), M(BALL * 1.08), 0, Math.PI * 2);
        c.fill();
      }
    };
    wells('air', 24);
    wells('tree', 16);
    wells('animal', 14);
    wells('litter', 10);
    wells('buried', 22);

    // every process: an arrow from the store the carbon leaves to the store it enters, and its name
    const hs = R.handles;
    const track = (p: Process) => {
      const s = hs[p];
      c.fillStyle = 'rgba(40,34,24,0.3)';
      c.beginPath();
      c.roundRect(X(Math.min(s.u, s.u + s.du * s.travel) - 0.014), Y(Math.max(s.v, s.v + s.dv * s.travel) + 0.014), M(Math.abs(s.du) * s.travel + 0.028), M(Math.abs(s.dv) * s.travel + 0.028), M(0.014));
      c.fill();
    };
    for (const p of PROCESSES) track(p);
    // air to trees
    arrow([[hs.photosynthesis.u - 0.07, 0.835], [hs.photosynthesis.u - 0.07, 0.665]], ARROW_INK.photosynthesis);
    words('PHOTOSYNTHESIS', hs.photosynthesis.u + 0.05, 0.75, 0.034, ARROW_INK.photosynthesis, 800, 'left', 0.23);
    // trees to air, twice
    arrow([[hs['respire-tree'].u - 0.07, 0.665], [hs['respire-tree'].u - 0.07, 0.835]], ARROW_INK['respire-tree']);
    words('RESPIRATION', hs['respire-tree'].u + 0.05, 0.75, 0.034, ARROW_INK['respire-tree'], 800, 'left', 0.175);
    arrow([[hs.burn.u - 0.07, 0.665], [hs.burn.u - 0.07, 0.835]], ARROW_INK.burn);
    words('BURNING', hs.burn.u + 0.05, 0.765, 0.034, ARROW_INK.burn, 800, 'left', 0.2);
    words('(combustion)', hs.burn.u + 0.05, 0.728, 0.024, ARROW_INK.burn, 600, 'left', 0.2);
    // animals to air; and the step that does not happen
    arrow([[hs['respire-animal'].u - 0.07, 0.665], [hs['respire-animal'].u - 0.07, 0.835]], ARROW_INK['respire-animal']);
    words('RESPIRATION', hs['respire-animal'].u + 0.05, 0.75, 0.034, ARROW_INK['respire-animal'], 800, 'left', 0.175);
    arrow([[hs['air-animal'].u - 0.07, 0.835], [hs['air-animal'].u - 0.07, 0.665]], ARROW_INK['air-animal'], 0.016, true);
    words('FROM THE AIR?', hs['air-animal'].u + 0.05, 0.75, 0.03, ARROW_INK['air-animal'], 800, 'left', 0.22);
    // trees to animals
    arrow([[-0.07, 0.47], [0.25, 0.47]], ARROW_INK.feeding);
    words('FEEDING', 0.09, 0.625, 0.034, ARROW_INK.feeding, 800, 'center');
    // trees and animals to the mud
    arrow([[hs['death-tree'].u - 0.07, 0.375], [hs['death-tree'].u - 0.07, 0.262]], ARROW_INK['death-tree']);
    words('DEATH AND WASTE', hs['death-tree'].u + 0.05, 0.318, 0.03, ARROW_INK['death-tree'], 800, 'left', 0.3);
    arrow([[hs['death-animal'].u - 0.07, 0.375], [hs['death-animal'].u - 0.07, 0.262]], ARROW_INK['death-animal']);
    words('DEATH AND WASTE', hs['death-animal'].u + 0.05, 0.318, 0.03, ARROW_INK['death-animal'], 800, 'left', 0.3);
    // the mud to the air, by the decomposers
    arrow([[1.005, 0.205], [1.13, 0.205], [1.13, 0.955], [1.005, 0.955]], ARROW_INK.decompose);
    c.save();
    c.translate(X(1.03), Y(0.58));
    c.rotate(-Math.PI / 2);
    c.fillStyle = ARROW_INK.decompose;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${Math.round(M(0.032))}px ${FONT}`;
    fitText(c, 'DECOMPOSITION', 0, 0, M(0.34));
    c.restore();
    // burial: down into the mud, where it stays
    arrow([[hs.bury.u + 0.07, 0.225], [hs.bury.u + 0.07, 0.13]], '#f4e9d6', 0.018);
    words('BURIAL', hs.bury.u + 0.1, 0.19, 0.028, '#f4e9d6', 800, 'left', 0.14);

    // the year crank and the prediction arrow
    words('YEAR CRANK', R.crank.u, 1.045, 0.034, '#2a2418', 800, 'center', 0.28);
    words('one turn =', R.crank.u, 0.775, 0.028, '#2a2418', 600, 'center', 0.28);
    words('one model year', R.crank.u, 0.74, 0.028, '#2a2418', 600, 'center', 0.28);
    c.strokeStyle = 'rgba(40,34,24,0.5)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(X(R.arrow.u), Y(R.arrow.v), M(0.09), 0, Math.PI * 2);
    c.stroke();
    words('PREDICT', R.arrow.u, 0.665, 0.034, '#b3261e', 800, 'center', 0.28);
    words('forest cleared:', R.arrow.u, 0.628, 0.027, '#2a2418', 600, 'center', 0.28);
    words('the air’s count…', R.arrow.u, 0.596, 0.027, '#2a2418', 600, 'center', 0.28);
    words('rises', R.arrow.u, R.arrow.v + 0.125, 0.032, '#2a2418', 800, 'center');
    words('falls', R.arrow.u, R.arrow.v - 0.125, 0.032, '#2a2418', 800, 'center');
    c.save();
    c.translate(X(R.arrow.u + 0.118), Y(R.arrow.v));
    c.rotate(Math.PI / 2);
    c.fillStyle = '#2a2418';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${Math.round(M(0.027))}px ${FONT}`;
    fitText(c, 'stays the same', 0, 0, M(0.22));
    c.restore();
    words('The numbers of balls', 1.235, 0.15, 0.027, '#2a2418', 600, 'center', 0.4);
    words('are the model’s own.', 1.235, 0.115, 0.027, '#2a2418', 600, 'center', 0.4);
    face.changed();
  }

  /* ---- the balls of carbon: one instanced mesh ---- */
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.1 });
  const balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(BALL, 1), ballMat, BALLS);
  balls.frustumCulled = false;
  const m = new THREE.Matrix4();
  const BLACK = new THREE.Color(0x1b1b1d);
  const GOLD = new THREE.Color(0xffc21a);
  const gold: boolean[] = [];
  const setBall = (i: number, x: number, y: number, z: number, marked: boolean) => {
    balls.setMatrixAt(i, m.makeTranslation(x, y, z));
    balls.instanceMatrix.needsUpdate = true;
    if (gold[i] !== marked) {
      gold[i] = marked;
      balls.setColorAt(i, marked ? GOLD : BLACK);
      if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    }
  };
  table.add(balls);
  // every ball in its well, as at the start
  {
    const rank: Partial<Record<Place, number>> = {};
    START_PLACES.forEach((p, i) => {
      const r = rank[p] ?? 0;
      rank[p] = r + 1;
      const [u, v] = slot(p, r);
      setBall(i, u, v, BALL, i === 0);
    });
  }

  /* ---- what is worked by hand: the handles, the crank, the arrow and the tree block, as one mesh ---- */
  const partMat = partMaterial(0.6);
  const parts: Piece[][] = [];
  const facing = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(Math.PI / 2);
  for (const p of PROCESSES) {
    // the knob that is pushed or pulled, and the rod that follows it
    parts.push([
      [facing(new THREE.CylinderGeometry(0.027, 0.032, 0.04, 10)).translate(0, 0, 0.022), KNOB_TINT[p]],
      [facing(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8)).translate(0, 0, 0.046), 0xf4efdf],
    ]);
    parts.push([[new THREE.BoxGeometry(1, 0.012, 0.01).translate(0.5, 0, 0.012), 0x4a5258]]);
  }
  const CRANK = PROCESSES.length * 2;
  const ARROW = CRANK + 1;
  const TREE = CRANK + 2;
  parts.push([
    [new THREE.TorusGeometry(R.crank.r, 0.011, 6, 14).translate(0, 0, 0.03), 0x4a5258],
    [new THREE.BoxGeometry(R.crank.r * 2, 0.016, 0.012).translate(0, 0, 0.03), 0x4a5258],
    [new THREE.BoxGeometry(0.016, R.crank.r * 2, 0.012).translate(0, 0, 0.03), 0x4a5258],
    [facing(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 8)).translate(R.crank.r, 0, 0.065), 0xd9a531],
    [facing(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8)).translate(0, 0, 0.02), 0x30363d],
  ]);
  parts.push([
    [new THREE.BoxGeometry(0.1, 0.026, 0.016).translate(-0.01, 0, 0.02), 0xd9412b],
    [new THREE.CylinderGeometry(0, 0.034, 0.06, 3).rotateZ(-Math.PI / 2).translate(0.065, 0, 0.02), 0xd9412b],
    [facing(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8)).translate(0, 0, 0.018), 0x30363d],
  ]);
  // the tree block: a mangrove tree on its prop roots
  parts.push([
    [new THREE.BoxGeometry(0.22, 0.3, 0.02).translate(0, 0, 0.01), 0xdfe9d3],
    [new THREE.BoxGeometry(0.034, 0.13, 0.03).translate(0, -0.035, 0.03), 0x6b4a2c],
    [new THREE.BoxGeometry(0.014, 0.1, 0.024).rotateZ(0.6).translate(-0.045, -0.1, 0.03), 0x6b4a2c],
    [new THREE.BoxGeometry(0.014, 0.1, 0.024).rotateZ(-0.6).translate(0.045, -0.1, 0.03), 0x6b4a2c],
    [new THREE.BoxGeometry(0.012, 0.07, 0.022).rotateZ(0.9).translate(-0.07, -0.115, 0.03), 0x6b4a2c],
    [new THREE.BoxGeometry(0.012, 0.07, 0.022).rotateZ(-0.9).translate(0.07, -0.115, 0.03), 0x6b4a2c],
    [new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.8, 0.45).translate(0, 0.075, 0.04), 0x3f8f45],
    [new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.8, 0.45).translate(-0.06, 0.04, 0.04), 0x4aa052],
    [new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.8, 0.45).translate(0.06, 0.045, 0.04), 0x358040],
  ]);
  const loose = new Loose(parts, partMat);
  table.add(loose.mesh);

  const ghosts = new Ghosts();
  const grips = {
    handles: {} as Record<Process, THREE.Object3D>,
    crank: ghosts.make(0.26, 0.26, 0.12, table, R.crank.u, R.crank.v, 0.05),
    arrow: ghosts.make(0.2, 0.2, 0.08, table, R.arrow.u, R.arrow.v, 0.03),
    tree: ghosts.make(0.22, 0.3, 0.08, table),
  };
  for (const p of PROCESSES) grips.handles[p] = ghosts.make(0.11, 0.11, 0.08, table);

  const setHandle = (p: Process, pushed: number) => {
    const s = R.handles[p];
    const i = PROCESSES.indexOf(p) * 2;
    const d = s.travel * pushed;
    const u = s.u + s.du * d;
    const v = s.v + s.dv * d;
    loose.put(i, u, v, 0);
    // the rod runs from the far end of the travel back to the knob
    const far = s.travel + 0.03;
    loose.put(i + 1, s.u + s.du * far, s.v + s.dv * far, 0, 0, 0, Math.atan2(-s.dv, -s.du), Math.max(0.001, far - d), 1, 1);
    grips.handles[p].position.set(u, v, 0.035);
  };
  const setCrank = (angle: number) => loose.put(CRANK, R.crank.u, R.crank.v, 0, 0, 0, angle);
  const setArrow = (angle: number) => loose.put(ARROW, R.arrow.u, R.arrow.v, 0, 0, 0, angle);
  const setTree = (x: number, y: number, z: number, turn: number) => {
    loose.put(TREE, x, y, z, 0, 0, turn);
    grips.tree.position.set(x, y, z + 0.03);
    grips.tree.rotation.z = turn;
  };
  for (const p of PROCESSES) setHandle(p, 0);
  setCrank(0);
  setArrow(R.arrow.unset);
  setTree(R.tree.on[0], R.tree.on[1], 0, 0);

  return {
    object,
    rig: { root: object, table, grips, setHandle, setBall, setCrank, setArrow, setTree },
    // close in and wide, so that the shelter's middle post stays behind the camera
    shot: { position: [0, 1.72, 2.5], target: [0, Y0 + (H / 2) * Math.cos(TILT) + 0.08, Z0 - (H / 2) * Math.sin(TILT)], fov: 48 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      partMat.dispose();
      balls.removeFromParent();
      balls.geometry.dispose();
      balls.dispose();
      ballMat.dispose();
      face.dispose();
    },
  };
}
