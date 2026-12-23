// The distillation set in the water works: a flask of seawater on a tripod over a burner, a thermometer that
// slides in the flask's neck, a sloping condenser with a water jacket, two hoses (one from the cold tap, one to
// the sink) that are pushed onto the jacket's two ends, a gas tap, a receiving beaker, a salt probe, two
// droppers and a warm plate. A screen shows the thermometer's reading, the probe's readings and the volumes.
// The set stands on a raised board so that everything the student handles is at eye height.
// Built around its own origin: the visitor stands on the +z side; the shed's wall is behind, at -z.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { clamp } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import type { Bulb, Drop, Hose, Port } from '../../../stations/sims/mangrove/mangrove-still.model';
import { BODY, FONT } from '../../campus/base/signs';
import { Ghosts, makeScreen, partMaterial } from '../../campus/garden/handling';
import type { ExhibitKit } from '../../hall';
import { Loose, type Piece } from '../../mangrove/loose';

/** the bench top, the raised board the set stands on, and the line everything stands on */
const T = 0.8;
const S = 0.98;
const Z = -0.62;
/** the flask's middle */
const FX = -0.82;
/** the condenser's inner tube: from the flask's side arm down to its open end over the beaker */
const E1: [number, number] = [-0.79, 1.5];
const E2: [number, number] = [0.4, 1.19];
const LEN = Math.hypot(E2[0] - E1[0], E2[1] - E1[1]);
const U: [number, number] = [(E2[0] - E1[0]) / LEN, (E2[1] - E1[1]) / LEN];
/** square to the tube, pointing up */
const N: [number, number] = [-U[1], U[0]];
const SLOPE = Math.atan2(U[1], U[0]);
/** a point `s` metres down the tube from the side arm and `off` metres above it */
const along = (s: number, off = 0): [number, number] => [E1[0] + U[0] * s + N[0] * off, E1[1] + U[1] * s + N[1] * off];

/** Where things are on the bench, in the exhibit's own space (metres). */
export const RIG = {
  top: T,
  stage: S,
  z: Z,
  /** the flask: its middle, the lowest point inside it and its radius; the liquid stands `full` high at the start */
  flask: { x: FX, y: 1.28, bottom: 1.175, r: 0.105, full: 0.125 },
  /** the height of the thermometer's bulb in its two places, and where the probe goes in by the side neck */
  bulb: { arm: 1.5, liquid: 1.205 } as Record<Bulb, number>,
  sideNeck: { x: -0.8, y: 1.235, tilt: Math.PI / 6 },
  /** the condenser: its open end, its slope, and the water jacket (from, length, radius) */
  condenser: { end: E2, slope: SLOPE, up: N, jacket: { from: along(0.22), length: 0.78, r: 0.045 } },
  /** the tips of the jacket's two nipples, and the way a hose is pushed onto each */
  ports: { upper: along(0.32, 0.115), lower: along(0.9, -0.115) } as Record<Port, [number, number]>,
  push: { upper: [-N[0], -N[1]], lower: [N[0], N[1]] } as Record<Port, [number, number]>,
  /** each hose: where it is fixed (the tap or the sink's drain) and where its free end lies when it is off */
  hoses: { in: { fixed: [0.2, 1.09], rest: [0.03, 1.035] }, out: { fixed: [-0.25, 1.05], rest: [-0.46, 1.035] } } as Record<Hose, { fixed: [number, number]; rest: [number, number] }>,
  /** the gas tap's lever turns about this point */
  gas: { x: -1.16, y: 1.09 },
  beaker: { x: 0.44, r: 0.09, h: 0.17, full: 0.14 },
  probe: { x: 0.795, y: S + 0.07 },
  /** the warm plate: where each drop goes, and its top */
  plate: { sea: 0.95, distillate: 1.09, y: S + 0.034 },
  /** where each dropper stands */
  droppers: { sea: [1.27, S + 0.07], distillate: [0.62, S + 0.055] } as Record<Drop, [number, number]>,
} as const;

/** the cylinders of water made for a run: the jacket, the beaker, the drip, the two drops and the slices of the flask */
export const CYL = { jacket: 0, distillate: 1, drip: 2, dropSea: 3, dropPure: 4, flask: 5, slices: 8, count: 13 } as const;
/** the round things made for a run: the flame, bubbles, steam and salt crystals */
export const PUFF = { flame: 0, bubbles: 1, bubbleCount: 4, steam: 5, steamCount: 5, crystals: 10, crystalCount: 6, count: 16 } as const;

/** what the screen shows */
export interface StillView {
  reading: string;
  where: string;
  what: string;
  /** the probe's readings in g/dm³, or null until it is dipped */
  distillate: number | null;
  flask: number | null;
  /** cm³ in the flask, in the beaker and lost as steam */
  left: number;
  collected: number;
  steam: number;
}
export const IDLE_VIEW: StillView = { reading: '30.0 °C', where: 'bulb in the liquid', what: 'the seawater', distillate: null, flask: null, left: 100, collected: 0, steam: 0 };

export interface StillRig {
  /** the exhibit itself: every position is in its space */
  root: THREE.Object3D;
  /** what to take hold of: unseen boxes that follow the thermometer, the hose ends, the gas tap, the probe and the droppers */
  grips: { thermo: THREE.Object3D; hoses: Record<Hose, THREE.Object3D>; gas: THREE.Object3D; probe: THREE.Object3D; droppers: Record<Drop, THREE.Object3D> };
  /** the thermometer by the height of its bulb, and the temperature its thread shows */
  setThermo(bulbY: number, reading: number): void;
  /** a hose's free end, and the way it points (a unit vector in the bench's plane) */
  setHose(h: Hose, x: number, y: number, dx: number, dy: number): void;
  /** the gas tap's lever: 0 in line with the pipe (open), a quarter turn up (closed) */
  setGas(angle: number): void;
  setProbe(x: number, y: number, tilt?: number): void;
  setDropper(d: Drop, x: number, y: number, tilt?: number): void;
  /** make the water, flame and steam for a run, or free them when it ends */
  setLive(on: boolean): void;
  /** one of the CYL pieces: a cylinder by the middle of its base, leaning by `rz`; `on` false hides it */
  setCyl(i: number, on: boolean, x?: number, y?: number, r?: number, h?: number, colour?: THREE.ColorRepresentation, rz?: number): void;
  /** one of the PUFF pieces by its middle; `on` false hides it */
  setPuff(i: number, on: boolean, x?: number, y?: number, sx?: number, sy?: number, colour?: THREE.ColorRepresentation, dz?: number): void;
  draw(view: StillView): void;
}

const SEG = 8;
const THERMO = 0;
const THREAD = 1;
const HOSE: Record<Hose, number> = { in: 2, out: 2 + SEG };
const COLLAR: Record<Hose, number> = { in: 2 + SEG * 2, out: 3 + SEG * 2 };
const GAS = 4 + SEG * 2;
const PROBE = GAS + 1;
const DROPPER: Record<Drop, number> = { sea: GAS + 2, distillate: GAS + 3 };
const HOSE_TINT: Record<Hose, number> = { in: 0x2f7fd0, out: 0x8b949b };

export function build(kit: ExhibitKit): Exhibit<StillRig> {
  const object = new THREE.Group();
  const R = RIG;
  const B = R.beaker;
  const G = R.gas;

  /* ---- what never moves ---- */
  // the bench (the same maker's as the filter bench beside it) and the raised board
  kit.steel.box(2.9, 0.04, 0.78, 0, T - 0.02, Z, 0xb9c0c4);
  kit.timber.box(2.8, 0.16, 0.04, 0, T - 0.12, -0.25, 0x6b583f);
  for (const x of [-1.38, 1.38]) for (const z of [-0.96, -0.28]) kit.timber.box(0.09, T - 0.04, 0.09, x, (T - 0.04) / 2, z, 0x6b583f);
  kit.timber.box(2.7, 0.05, 0.6, 0, 0.26, Z, 0x7b674b);
  kit.colliders.push(boxCollider(0, 0.75, -0.64, 2.96, 1.5, 0.82));
  kit.timber.box(2.76, S - T - 0.012, 0.5, 0, (S + T - 0.012) / 2, Z, 0x7b674b);
  kit.steel.box(2.78, 0.012, 0.52, 0, S - 0.006, Z, 0xaab3b9);
  // the board behind, dark so that the glass shows against it
  kit.paint.box(2.78, 0.96, 0.04, 0, 1.52, -0.99, 0x2b3a44);
  for (const x of [-1.39, 1.39]) kit.timber.box(0.07, 2.02, 0.07, x, 1.01, -0.99, 0x7b674b);
  // the burner, the tripod and its gauze
  kit.paint.cyl(0.055, 0.06, 0.02, FX, S, Z, 0x30363d, 14);
  kit.steel.cyl(0.016, 0.018, 0.11, FX, S + 0.02, Z, 0xaab3b9, 10);
  for (const a of [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6]) kit.steel.cyl(0.007, 0.007, R.flask.bottom - 0.012 - S, FX + Math.cos(a) * 0.115, S, Z + Math.sin(a) * 0.115, 0x5d666c, 6);
  kit.steel.cyl(0.125, 0.125, 0.007, FX, R.flask.bottom - 0.014, Z, 0x8f989e, 16);
  // the bungs in the flask's neck and side neck
  kit.paint.cyl(0.034, 0.03, 0.04, FX, 1.545, Z, 0xa5512b, 12);
  kit.paint.add(place(new THREE.CylinderGeometry(0.026, 0.022, 0.03, 10), FX - 0.105, 1.462, Z, 0, 0, Math.PI / 6), 0xa5512b);
  // the stands and clamps that hold the flask and the condenser
  for (const [x, top, y] of [[FX, 1.6, 1.44], [-0.1, 1.5, along(0.713)[1]]]) {
    kit.steel.box(0.2, 0.02, 0.14, x, S + 0.01, -0.84, 0x5d666c);
    kit.steel.cyl(0.011, 0.011, top - S, x, S, -0.86, 0x8f989e, 6);
    kit.steel.box(0.028, 0.028, 0.22, x, y, -0.75, 0x5d666c);
  }
  // the gas tap and the tube to the burner
  kit.steel.cyl(0.012, 0.012, G.y - S, G.x, S, Z, 0xd9a531, 8);
  kit.paint.box(0.06, 0.05, 0.05, G.x, G.y, Z, 0xd9a531);
  kit.paint.beam([G.x + 0.03, G.y, Z], [FX - 0.05, S + 0.035, Z], 0.016, 0xb5522c);
  // the cold tap and the drain to the sink
  kit.steel.cyl(0.018, 0.018, R.hoses.in.fixed[1] - 0.02 - S, R.hoses.in.fixed[0], S, Z, 0x8f989e, 8);
  kit.paint.box(0.07, 0.02, 0.03, R.hoses.in.fixed[0], R.hoses.in.fixed[1] - 0.01, Z - 0.03, 0x2f7fd0);
  kit.steel.add(place(new THREE.CylinderGeometry(0.035, 0.016, R.hoses.out.fixed[1] - S, 10, 1, true), R.hoses.out.fixed[0], (R.hoses.out.fixed[1] + S) / 2, Z), 0x5d666c);
  // the probe's stand and meter, the dropper's block, the warm plate and the bottle of seawater
  kit.steel.box(0.1, 0.02, 0.1, R.probe.x - 0.035, S + 0.01, Z, 0x5d666c);
  kit.steel.cyl(0.008, 0.008, 0.2, R.probe.x - 0.07, S + 0.02, Z, 0x8f989e, 6);
  kit.paint.box(0.11, 0.07, 0.04, R.probe.x - 0.035, S + 0.07, Z - 0.09, 0x2f3b45);
  kit.timber.box(0.07, 0.05, 0.07, R.droppers.distillate[0], S + 0.025, Z, 0x6b583f);
  kit.paint.box(0.34, 0.03, 0.2, (R.plate.sea + R.plate.distillate) / 2, S + 0.015, Z, 0x2a2c31);
  for (const x of [R.plate.sea, R.plate.distillate]) kit.steel.cyl(0.05, 0.05, 0.004, x, S + 0.03, Z, 0x565b63, 16);
  kit.paint.box(0.02, 0.012, 0.012, (R.plate.sea + R.plate.distillate) / 2, S + 0.012, Z + 0.102, 0xd9412b);
  kit.paint.cyl(0.038, 0.042, 0.09, R.droppers.sea[0], S, Z, 0x4f8fb0, 12);

  /* ---- printed plates ---- */
  kit.plates.add(2.72, 0.12, [0, (S + T) / 2 - 0.006, Z + 0.252], (c, w, h) => {
    c.fillStyle = '#f4efdf';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = `800 ${Math.round(h * 0.46)}px ${FONT}`;
    const y = h * 0.52;
    const at = (x: number) => (w * (x + 1.36)) / 2.72;
    c.fillText('Gas tap', at(G.x), y, w * 0.07);
    c.fillText('Flask of seawater', at(FX + 0.02), y, w * 0.14);
    c.fillText('To the sink', at(R.hoses.out.fixed[0] - 0.1), y, w * 0.085);
    c.fillText('Cold tap', at(R.hoses.in.fixed[0] - 0.06), y, w * 0.07);
    c.fillText('Distillate', at(B.x + 0.02), y, w * 0.07);
    c.fillText('Salt probe', at(R.probe.x - 0.045), y, w * 0.07);
    c.fillText('Warm plate', at((R.plate.sea + R.plate.distillate) / 2), y, w * 0.075);
    c.fillText('Seawater', at(R.droppers.sea[0]), y, w * 0.055);
  });
  kit.plates.add(
    0.84,
    0.26,
    [-0.14, 1.83, -0.968],
    (c, w, h) => {
      c.textBaseline = 'middle';
      c.textAlign = 'left';
      c.fillStyle = '#ffd66b';
      c.font = `800 ${Math.round(h * 0.2)}px ${FONT}`;
      c.fillText('SIMPLE DISTILLATION', w * 0.02, h * 0.14, w * 0.96);
      c.fillStyle = '#f4efdf';
      c.font = `600 ${Math.round(h * 0.15)}px ${BODY}`;
      const rows = ['1 Boil: the water turns to vapour, the salt stays behind', '2 Cool: the vapour condenses in the condenser', '3 Collect: the pure water is the distillate'];
      rows.forEach((row, i) => c.fillText(row, w * 0.02, h * (0.42 + i * 0.22), w * 0.96));
    },
    { px: 640 },
  );

  /* ---- glass: the flask, the condenser and the beaker, one clear mesh ---- */
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.17, roughness: 0.06, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const lean = SLOPE - Math.PI / 2;
  const tube = (r: number, from: number, length: number, closed = false, off = 0): THREE.BufferGeometry => {
    const [x, y] = along(from + length / 2, off);
    return place(new THREE.CylinderGeometry(r, r, length, 14, 1, !closed), x, y, Z, 0, 0, lean);
  };
  const nipple = (s: number, side: number): THREE.BufferGeometry => {
    const [x, y] = along(s, side * 0.08);
    return place(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8, 1, true), x, y, Z, 0, 0, SLOPE);
  };
  const glass = new Loose(
    [
      [
        [place(new THREE.SphereGeometry(0.11, 18, 12), FX, R.flask.y, Z), 0xd8eaf1],
        [place(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12, 1, true), FX, 1.46, Z), 0xd8eaf1],
        [place(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10, 1, true), FX - 0.08, R.flask.y + 0.139, Z, 0, 0, Math.PI / 6), 0xd8eaf1],
        [tube(0.016, 0, LEN), 0xd8eaf1],
        [tube(R.condenser.jacket.r, 0.22, R.condenser.jacket.length, true), 0xd8eaf1],
        [nipple(0.32, 1), 0xd8eaf1],
        [nipple(0.9, -1), 0xd8eaf1],
        [place(new THREE.CylinderGeometry(B.r, B.r, B.h, 20, 1, true), B.x, S + B.h / 2, Z), 0xd8eaf1],
      ],
    ],
    glassMat,
  ).mesh;
  glass.renderOrder = 3;
  object.add(glass);

  /* ---- what is handled: the thermometer, the hoses, the gas tap, the probe and the droppers, as one mesh ---- */
  const partMat = partMaterial(0.7);
  const parts: Piece[][] = [];
  // the thermometer, by the middle of its bulb, and the thread inside it
  parts.push([
    [new THREE.CylinderGeometry(0.0055, 0.0055, 0.42, 8).translate(0, 0.21, 0), 0xeef4f6],
    [new THREE.SphereGeometry(0.013, 10, 8), 0xc8372d],
    [place(new THREE.SphereGeometry(0.009, 8, 6), 0, 0.42, 0), 0xeef4f6],
  ]);
  parts.push([[new THREE.CylinderGeometry(0.0065, 0.0065, 1, 6, 1, true).translate(0, 0.5, 0), 0xc8372d]]);
  for (const h of ['in', 'out'] as Hose[]) for (let i = 0; i < SEG; i++) parts.push([[new THREE.CylinderGeometry(0.011, 0.011, 1, 6, 1, true).translate(0, 0.5, 0), HOSE_TINT[h]]]);
  for (const h of ['in', 'out'] as Hose[]) parts.push([[new THREE.CylinderGeometry(0.019, 0.019, 0.075, 10).translate(0, -0.0075, 0), h === 'in' ? 0x1d5fa6 : 0x5d666c]]);
  parts.push([
    [new THREE.BoxGeometry(0.11, 0.024, 0.02).translate(0.045, 0, 0), 0xd23a2a],
    [place(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), 0, 0, 0, Math.PI / 2, 0, 0), 0x8f989e],
  ]);
  parts.push([
    [new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8).translate(0, 0.14, 0), 0x30363d],
    [place(new THREE.CylinderGeometry(0.013, 0.013, 0.05, 8), 0, 0.025, 0), 0xd9a531],
    [place(new THREE.SphereGeometry(0.016, 8, 6), 0, 0.28, 0), 0x30363d],
  ]);
  for (const d of ['sea', 'distillate'] as Drop[])
    parts.push([
      [new THREE.CylinderGeometry(0.007, 0.004, 0.13, 6).translate(0, 0.065, 0), 0xdfeef2],
      [place(new THREE.SphereGeometry(0.021, 8, 6), 0, 0.148, 0, 0, 0, 0, [1, 1.4, 1]), d === 'sea' ? 0x2c5d8f : 0xe9eef0],
    ]);
  const loose = new Loose(parts, partMat);
  object.add(loose.mesh);

  const ghosts = new Ghosts();
  const grips = {
    thermo: ghosts.make(0.14, 0.34, 0.12, object),
    hoses: { in: ghosts.make(0.13, 0.13, 0.12, object), out: ghosts.make(0.13, 0.13, 0.12, object) },
    gas: ghosts.make(0.2, 0.2, 0.1, object, G.x + 0.02, G.y + 0.02, Z + 0.04),
    probe: ghosts.make(0.12, 0.3, 0.12, object),
    droppers: { sea: ghosts.make(0.12, 0.22, 0.12, object), distillate: ghosts.make(0.12, 0.22, 0.12, object) },
  };

  /* ---- the water, flame, steam and crystals: made for a run, freed after it ---- */
  // the water writes depth, so that the far sides of its slices do not show through the near ones
  const waterMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.74, roughness: 0.12, metalness: 0 });
  // drawn over the water they are in: bubbles would otherwise hide behind its near side
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, toneMapped: false });
  let water: THREE.InstancedMesh | null = null;
  let puffs: THREE.InstancedMesh | null = null;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const colour = new THREE.Color();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const live = (geometry: THREE.BufferGeometry, material: THREE.Material, count: number, order: number): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, hide);
      mesh.setColorAt(i, colour.set(0xffffff));
    }
    object.add(mesh);
    return mesh;
  };
  const free = (mesh: THREE.InstancedMesh | null): null => {
    if (mesh) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    return null;
  };

  /* ---- the screen ---- */
  const screen = makeScreen(1000, 500, 1.04, 0.52);
  screen.mesh.position.set(0.85, 1.6, -0.966);
  object.add(screen.mesh);
  const draw = (view: StillView) => {
    const { c, w, h } = screen;
    c.fillStyle = '#0f1a20';
    c.fillRect(0, 0, w, h);
    const panel = (i: number, title: string, sub: string) => {
      const x = 10 + i * 330;
      c.fillStyle = '#18272f';
      c.fillRect(x, 10, 320, h - 20);
      c.fillStyle = '#9fe8c0';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 38px ${FONT}`;
      c.fillText(title, x + 160, 42, 308);
      c.fillStyle = '#8aa3ad';
      c.font = `600 27px ${BODY}`;
      c.fillText(sub, x + 160, h - 36, 308);
      return x;
    };
    // the thermometer
    let x = panel(0, 'THERMOMETER', 'pure water boils at 100 °C');
    c.fillStyle = '#0c1418';
    c.fillRect(x + 20, 120, 280, 130);
    c.fillStyle = '#ffffff';
    c.font = `800 78px ${FONT}`;
    c.fillText(view.reading, x + 160, 188, 264);
    c.fillStyle = '#ffd66b';
    c.font = `700 32px ${BODY}`;
    c.fillText(view.where, x + 160, 300, 308);
    c.fillStyle = '#f4efdf';
    c.fillText(`it reads ${view.what}`, x + 160, 346, 308);
    // the salt probe
    x = panel(1, 'SALT PROBE', 'seawater at the start: 35 g/dm³');
    const row = (y: number, name: string, value: number | null) => {
      c.fillStyle = '#8aa3ad';
      c.font = `700 30px ${BODY}`;
      c.fillText(name, x + 160, y, 308);
      c.fillStyle = '#0c1418';
      c.fillRect(x + 40, y + 24, 240, 82);
      c.fillStyle = value === null ? '#4d646e' : '#ffffff';
      c.font = `800 54px ${FONT}`;
      c.fillText(value === null ? '– –' : `${value} g/dm³`, x + 160, y + 68, 226);
    };
    row(100, 'in the distillate', view.distillate);
    row(262, 'in the flask', view.flask);
    // the volumes
    x = panel(2, 'VOLUMES', 'time speeded up · model values');
    const line = (y: number, name: string, value: number, tint: string) => {
      c.textAlign = 'left';
      c.fillStyle = '#f4efdf';
      c.font = `700 28px ${BODY}`;
      c.fillText(name, x + 20, y, 158);
      c.textAlign = 'right';
      c.fillStyle = tint;
      c.font = `800 38px ${FONT}`;
      c.fillText(`${value} cm³`, x + 304, y, 118);
      c.textAlign = 'center';
    };
    line(130, 'In the flask', view.left, '#ffffff');
    line(230, 'Distillate', view.collected, '#9fe8c0');
    line(330, 'Lost as steam', view.steam, view.steam > 0 ? '#ffb4a8' : '#4d646e');
    screen.changed();
  };
  draw(IDLE_VIEW);

  const Y = new THREE.Vector3(0, 1, 0);
  const c0 = new THREE.Vector3();
  const c1 = new THREE.Vector3();
  const c2 = new THREE.Vector3();
  const c3 = new THREE.Vector3();
  const pa = new THREE.Vector3();
  const pb = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const curve = (t: number, out: THREE.Vector3): THREE.Vector3 => {
    const k = 1 - t;
    return out
      .copy(c0)
      .multiplyScalar(k * k * k)
      .addScaledVector(c1, 3 * k * k * t)
      .addScaledVector(c2, 3 * k * t * t)
      .addScaledVector(c3, t * t * t);
  };
  const setThermo = (bulbY: number, reading: number) => {
    loose.put(THERMO, FX, bulbY, Z);
    loose.put(THREAD, FX, bulbY, Z, 0, 0, 0, 1, 0.04 + 0.36 * clamp(reading / 110, 0, 1), 1);
    grips.thermo.position.set(FX, bulbY + 0.31, Z);
  };
  const setHose = (h: Hose, x: number, y: number, dx: number, dy: number) => {
    const [fx, fy] = R.hoses[h].fixed;
    // the hose leaves the tap or the drain upwards, bulges towards the visitor and comes onto the nipple from behind its collar
    c0.set(fx, fy, Z);
    c1.set(fx, fy + 0.13, Z + 0.13);
    c2.set(x - dx * 0.16, y - dy * 0.16, Z + 0.11);
    c3.set(x - dx * 0.04, y - dy * 0.04, Z);
    for (let i = 0; i < SEG; i++) {
      curve(i / SEG, pa);
      curve((i + 1) / SEG, pb);
      const length = dir.subVectors(pb, pa).length();
      e.setFromQuaternion(q.setFromUnitVectors(Y, dir.divideScalar(length || 1)));
      loose.put(HOSE[h] + i, pa.x, pa.y, pa.z, e.x, e.y, e.z, 1, length, 1);
    }
    e.setFromQuaternion(q.setFromUnitVectors(Y, dir.set(dx, dy, 0).normalize()));
    loose.put(COLLAR[h], x, y, Z, e.x, e.y, e.z);
    grips.hoses[h].position.set(x - dx * 0.02, y - dy * 0.02, Z + 0.02);
  };
  const setGas = (angle: number) => loose.put(GAS, G.x, G.y, Z + 0.04, 0, 0, angle);
  const setProbe = (x: number, y: number, tilt = 0) => {
    loose.put(PROBE, x, y, Z + 0.02, 0, 0, tilt);
    grips.probe.position.set(x - Math.sin(tilt) * 0.17, y + Math.cos(tilt) * 0.17, Z + 0.02);
  };
  const setDropper = (d: Drop, x: number, y: number, tilt = 0) => {
    loose.put(DROPPER[d], x, y, Z, 0, 0, tilt);
    grips.droppers[d].position.set(x, y + 0.09, Z);
  };
  const rest = () => {
    setThermo(R.bulb.liquid, 30);
    for (const h of ['in', 'out'] as Hose[]) setHose(h, R.hoses[h].rest[0], R.hoses[h].rest[1], 0, -1);
    setGas(Math.PI / 2);
    setProbe(R.probe.x, R.probe.y);
    for (const d of ['sea', 'distillate'] as Drop[]) setDropper(d, R.droppers[d][0], R.droppers[d][1]);
  };
  rest();

  return {
    object,
    rig: {
      root: object,
      grips,
      setThermo,
      setHose,
      setGas,
      setProbe,
      setDropper,
      setLive(on) {
        if (on && !water) {
          water = live(new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0), waterMat, CYL.count, 2);
          puffs = live(new THREE.SphereGeometry(1, 10, 8), puffMat, PUFF.count, 4);
        } else if (!on) {
          water = free(water);
          puffs = free(puffs);
        }
      },
      setCyl(i, on, x = 0, y = 0, r = 0, h = 0, col = 0xffffff, rz = 0) {
        if (!water) return;
        if (!on || h <= 0.0005 || r <= 0.0005) water.setMatrixAt(i, hide);
        else {
          water.setMatrixAt(i, m.compose(v.set(x, y, Z), q.setFromEuler(e.set(0, 0, rz)), s.set(r, h, r)));
          water.setColorAt(i, colour.set(col));
          if (water.instanceColor) water.instanceColor.needsUpdate = true;
        }
        water.instanceMatrix.needsUpdate = true;
      },
      setPuff(i, on, x = 0, y = 0, sx = 0, sy = 0, col = 0xffffff, dz = 0) {
        if (!puffs) return;
        if (!on || sx <= 0.0002) puffs.setMatrixAt(i, hide);
        else {
          puffs.setMatrixAt(i, m.compose(v.set(x, y, Z + dz), q.identity(), s.set(sx, sy, sx)));
          puffs.setColorAt(i, colour.set(col));
          if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
        }
        puffs.instanceMatrix.needsUpdate = true;
      },
      draw,
    },
    shot: { position: [0, 1.3, 2.35], target: [0, 1.5, Z], fov: 40 },
    dispose() {
      ghosts.dispose();
      loose.dispose();
      glass.geometry.dispose();
      glassMat.dispose();
      partMat.dispose();
      free(water);
      free(puffs);
      waterMat.dispose();
      puffMat.dispose();
      screen.dispose();
    },
  };
}
