// The sublimation bench: an evaporating dish with a mixture of sand and iodine on a tripod, a Bunsen burner on its
// hose that can be slid under the dish and away again, a filter funnel that goes over the dish upside down, a tuft of
// cotton wool for its stem, a sheet of paper with a cradle, and a spatula. It stands on an island bench. The dish
// and the funnel are drawn a quarter larger than the rest of the glassware, so that the crystals can be seen. While
// nobody works at it, the set stands ready as two meshes; the parts that move are made when the experiment starts
// and freed when it stops.
import * as THREE from 'three';
import { clamp, rng } from '../../../core/math';
import { place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import { SUBLIME as F } from '../../../stations/data/chem/chem-sublimation';
import {
  BENCH,
  BURNER,
  BenchScreen,
  DISH,
  FUNNEL,
  Fill,
  Flame,
  Hose,
  type Shape,
  TAP_PIN,
  Vapour,
  type Vessel,
  Ware,
  burner,
  evaporatingDish,
  filterFunnel,
  gasLever,
  gasTap,
  glassy,
  ink,
  intoBatch,
  lathe,
  moved,
  pipe,
  poured,
  rod,
  tripod,
} from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** the dish and the funnel are this much larger than the laboratory's usual ones */
const BIG = 1.25;
const X = -0.15;
const GAUZE = 0.255;
const SEAT = BENCH + GAUZE + 0.08;
/** the funnel, upside down: its origin is the point of its cone, so its rim is this far below */
const CONE = FUNNEL.h * BIG;
const STEM = FUNNEL.stem * BIG;
const HOME = V(0.68, BENCH + 0.195, -0.12);
const TURN = 0.92;
const mouth = V(-Math.cos(TURN), 0, Math.sin(TURN)).multiplyScalar(CONE).add(HOME);

/** Where things stand, in the exhibit's own space. */
export const SET = {
  dish: V(X, BENCH + GAUZE, 0),
  funnel: { home: HOME, on: V(X, SEAT - 0.013 + CONE, 0), lying: Math.PI / 2, turn: TURN },
  /** the middle of the funnel's mouth while it lies in its cradle */
  mouth,
  stem: STEM,
  wool: { home: V(0.24, BENCH + 0.034, 0.1), r: 0.03 },
  burner: { under: X, away: -0.62, mouth: BENCH + BURNER.mouth },
  gas: V(-0.97, BENCH + TAP_PIN, 0.08),
  spatula: { home: V(0.985, BENCH + 0.016, 0.08), lean: -0.12, work: -0.75 },
  paper: V(0.47, BENCH, 0.2),
  /** the panel on the screen: left, top, right and bottom, in metres */
  panel: { x0: -1.07, y0: BENCH + 0.905, x1: -0.52, y1: BENCH + 0.42 },
} as const;

export interface PanelView {
  phase: 'start' | 'heat' | 'end';
  temp: number;
  molten: boolean;
  lost: boolean;
  say: string;
  iodine: number;
}

export interface SublimationSet {
  funnel: THREE.Group;
  wool: THREE.Group;
  burner: THREE.Group;
  lever: THREE.Group;
  spatula: THREE.Group;
  hose: Hose;
  flame: Flame;
  screen: BenchScreen;
  /** violet vapour under the funnel, 0 to 1, and what gets past the wool, 0 to 1 */
  mist(dt: number, inside: number, past: number, still: boolean): void;
  /** the share of the iodine that is in the sand, on the glass and on the paper, 0 to 1 */
  crystals(sand: number, glass: number, paper: number): void;
  draw(v: PanelView): void;
}
export interface SublimationRig {
  root: THREE.Object3D;
  begin(): SublimationSet;
  end(): void;
}

const IODINE = 0x35283f;
const VIOLET = 0x8d3fd6;
const HOSE = 0xc9622e;
const bowl: Vessel = { floor: DISH.floor * BIG, rim: DISH.rim * BIG, radius: (y) => DISH.radius(y / BIG) * BIG };
/** the mixture fills the dish to here, and is heaped up a little in the middle */
const HEAP = 0.066;
const MOUND = 0.034;
const heaped = (r: number): number => HEAP + MOUND * Math.max(0, 1 - (r / 0.125) ** 2);
/** The mixture's top, as a low mound. */
const mound = (): THREE.BufferGeometry => lathe(Array.from({ length: 8 }, (_, i): [number, number] => [0.132 * (1 - i / 7), heaped(0.132 * (1 - i / 7))]), 26);
/** radius of the inside of the funnel, this far from the point of its cone */
const cone = (y: number): number => (0.02 + (FUNNEL.r - 0.02) * clamp((y / BIG - 0.02) / (FUNNEL.h - 0.02), 0, 1)) * BIG - 0.004;

const scaled = (w: Shape, k: number): Shape => {
  for (const g of [...(w.solid ?? []), ...(w.clear ?? [])]) g.scale(k, k, k);
  return w;
};
/** Cotton wool: a few soft lumps. */
const tuft = (): Shape => ({
  solid: [
    [0, 0, 0, 0.022],
    [0.012, 0.012, 0.006, 0.016],
    [-0.012, 0.01, -0.004, 0.017],
    [0.004, -0.014, 0.008, 0.017],
    [-0.006, -0.012, -0.008, 0.016],
  ].map(([x, y, z, r]) => tint(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), 0xfafafa)),
});
/** The spatula: a flat blade with a wooden handle. Its origin is the end of the blade. */
const spatula = (): Shape => ({
  solid: [
    tint(place(new THREE.BoxGeometry(0.026, 0.09, 0.004), 0, 0.045, 0), 0xc9d0d6),
    tint(rod([0, 0.085, 0], [0, 0.17, 0], 0.0045, 8), 0xaab2ba),
    tint(rod([0, 0.165, 0], [0, 0.3, 0], 0.011, 10, 0.013), 0x8a5a2f),
  ],
});

/** Small dark plates that lie at any angle, in one draw. */
class Crystals {
  readonly mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly m = new THREE.Matrix4();
  private readonly size = new THREE.Vector3();

  constructor(private readonly at: { p: THREE.Vector3; q: THREE.Quaternion; s: number; when: number }[]) {
    this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: IODINE, roughness: 0.28, metalness: 0.55 }), at.length);
    this.mesh.frustumCulled = false;
    this.show(0);
  }
  /** Each plate is there once `share` has passed its own moment, and grows from then on. */
  show(share: number, gone = 0): void {
    this.at.forEach(({ p, q, s, when }, i) => {
      const k = when < gone ? 0 : clamp((share - when * 0.8) / 0.2, 0, 1);
      this.mesh.setMatrixAt(i, this.m.compose(p, q, this.size.set(s, s * 0.8, s * 0.22).multiplyScalar(k)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

export function build(kit: ExhibitKit): Exhibit<SublimationRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;
  const rand = rng(1811);
  const any = (): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28));

  /* ---- where the crystals are: in the sand, on the inside of the funnel, on the paper ---- */
  const inSand = Array.from({ length: 60 }, (_, i) => {
    const a = rand() * 6.28;
    const r = Math.sqrt(rand()) * 0.12;
    return { p: V(S.dish.x + Math.cos(a) * r, S.dish.y + heaped(r) + 0.001 + rand() * 0.003, Math.sin(a) * r), q: any(), s: 0.007 + rand() * 0.006, when: i / 60 };
  });
  const onGlass = Array.from({ length: 170 }, (_, i) => {
    const y = CONE * (0.1 + 0.72 * rand() ** 1.35);
    const a = rand() * 6.28;
    const r = cone(y) - 0.002;
    return { p: V(Math.cos(a) * r, y, Math.sin(a) * r), q: any(), s: 0.007 + rand() * 0.009, when: i / 170 };
  });
  const onPaper = Array.from({ length: 90 }, (_, i) => {
    const a = rand() * 6.28;
    const r = 0.085 * Math.sqrt(rand());
    return { p: V(S.paper.x + Math.cos(a) * r * 1.3, BENCH + 0.006 + 0.03 * Math.max(0, 1 - r / 0.07) * rand(), S.paper.z + Math.sin(a) * r * 0.7), q: any(), s: 0.007 + rand() * 0.008, when: i / 90 };
  });

  /* ---- what never moves goes into the laboratory's batches ---- */
  intoBatch(kit.paint, moved(tripod(GAUZE, 0.15), X, BENCH, 0));
  intoBatch(kit.steel, moved(gasTap(), S.gas.x, BENCH, S.gas.z, 0, Math.PI));
  kit.paint.box(0.4, 0.003, 0.27, S.paper.x, BENCH + 0.0025, S.paper.z, 0xfdfdf8);
  // the cradle: a block under the cone and one under the stem
  kit.timber.box(0.07, 0.092, 0.07, HOME.x - 0.09, BENCH + 0.046, HOME.z + 0.118, 0x8a5f36);
  kit.timber.box(0.06, 0.16, 0.06, HOME.x + 0.085, BENCH + 0.08, HOME.z - 0.112, 0x8a5f36);
  kit.paint.add(place(new THREE.CylinderGeometry(0.042, 0.036, 0.11, 18, 1, true), S.spatula.home.x, BENCH + 0.055, S.spatula.home.z), 0x5b49b5);
  kit.paint.add(place(new THREE.CylinderGeometry(0.05, 0.034, 0.02, 20), S.wool.home.x, BENCH + 0.01, S.wool.home.z), 0xdfe6ea);

  /* ---- the set as it stands ready: two meshes. The funnel is over the dish, with crystals on its glass. ---- */
  const upturned = (w: Shape, x: number, y: number, z: number): Shape => moved(w, x, y, z, Math.PI);
  const flat = (at: { p: THREE.Vector3; q: THREE.Quaternion; s: number }): THREE.BufferGeometry =>
    tint(new THREE.OctahedronGeometry(1, 0).applyMatrix4(new THREE.Matrix4().compose(at.p, at.q, V(at.s, at.s * 0.8, at.s * 0.22))), IODINE);
  const on = S.funnel.on;
  const fog = (): THREE.BufferGeometry => lathe([[0, 0.028], [cone(0.03) * 0.9, 0.03], [cone(CONE * 0.86) * 0.95, CONE * 0.86], [0, CONE * 0.8]], 24);
  const idle = ware.idle([
    moved(scaled(evaporatingDish(), BIG), S.dish.x, S.dish.y, 0),
    { solid: poured(bowl, HEAP, 0xd2b06f, 1).clear!.map((g) => moved({ solid: [tint(g, 0xd2b06f)] }, S.dish.x, S.dish.y, 0).solid![0]) },
    moved({ solid: [tint(mound(), 0xd2b06f)] }, S.dish.x, S.dish.y, 0),
    { solid: inSand.slice(0, 26).map(flat) },
    upturned(scaled(filterFunnel(), BIG), on.x, on.y, 0),
    upturned({ solid: onGlass.slice(0, 80).map(flat) }, on.x, on.y, 0),
    upturned({ clear: [glassy(fog(), VIOLET, 0.34)] }, on.x, on.y, 0),
    moved(tuft(), on.x, on.y + STEM - 0.012, 0),
    moved(burner(), S.burner.away, BENCH, 0),
    { solid: [pipe([[S.gas.x + 0.06, S.gas.y, S.gas.z], [S.gas.x + 0.11, S.gas.y, S.gas.z], [S.burner.away - 0.14, BENCH + 0.03, 0.05], [S.burner.away - 0.07, BENCH + 0.034, 0.02]], 0.011, HOSE, 7)] },
    moved(gasLever(), S.gas.x, S.gas.y, S.gas.z),
    moved(moved(spatula(), 0, 0, 0, S.spatula.lean), S.spatula.home.x, S.spatula.home.y, S.spatula.home.z),
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: SublimationSet; free: () => void } | null = null;

  const begin = (): SublimationSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape, to: THREE.Object3D = group): THREE.Group => {
      const g = ware.part(w);
      to.add(g);
      return g;
    };
    const dish = part(scaled(evaporatingDish(), BIG));
    dish.position.copy(S.dish);
    const sand = new Fill(bowl, 0xd2b06f, 1, { rough: 0.95 });
    sand.set(bowl.floor, HEAP);
    dish.add(sand.mesh);
    part({ solid: [tint(mound(), 0xd2b06f)] }, dish);
    const funnel = part(scaled(filterFunnel(), BIG));
    const wool = part(tuft());
    const flameBurner = part(burner());
    const lever = part(gasLever());
    lever.position.copy(S.gas);
    const blade = part(spatula());
    const hose = new Hose(0.011, HOSE);
    const flame = new Flame();
    flame.object.position.set(0, BURNER.mouth, 0);
    flameBurner.add(flame.object);
    const grains = new Crystals(inSand);
    const frost = new Crystals(onGlass);
    const heap = new Crystals(onPaper);
    funnel.add(frost.mesh);
    // the vapour itself is an even violet, and soft puffs show how it moves
    const haze = new THREE.Mesh(fog(), new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    haze.rotation.z = Math.PI;
    haze.position.copy(S.funnel.on);
    haze.renderOrder = 3;
    group.add(haze);
    const cloud = new Vapour(64, 0.12, VIOLET);
    const wisp = new Vapour(22, 0.11, VIOLET);
    const screen = new BenchScreen();
    group.add(hose.mesh, grains.mesh, heap.mesh, cloud.points, wisp.points, screen.object);

    let t = 0;
    const drift = (dt: number, inside: number, past: number, still: boolean): void => {
      t += still ? 0 : dt;
      haze.material.opacity = 0.4 * Math.min(1, inside);
      haze.visible = inside > 0.01;
      const top = S.funnel.on.y;
      for (let i = 0; i < cloud.count; i++) {
        const f = (i / cloud.count + t * (0.09 + 0.03 * ((i * 7) % 5))) % 1;
        const y = S.dish.y + HEAP + 0.012 + f * (top - 0.03 - S.dish.y - HEAP);
        const wide = Math.min(0.13, Math.max(0, cone(Math.max(0.001, top - y)) - 0.03));
        const a = i * 2.4 + t * 0.6 + f * 2;
        cloud.set(i, S.dish.x + Math.cos(a) * wide * (0.3 + 0.65 * ((i * 13) % 10) / 10), y, Math.sin(a) * wide * 0.6, inside * 0.8 * Math.min(1, f * 7) * (1 - 0.45 * f));
      }
      cloud.done(inside > 0.01);
      for (let i = 0; i < wisp.count; i++) {
        const f = (i / wisp.count + t * 0.35) % 1;
        wisp.set(i, S.dish.x + Math.sin(i * 1.9 + t * 2) * 0.03 * (0.4 + f), top + STEM + 0.005 + f * 0.2, Math.cos(i * 2.3) * 0.02, past * 0.95 * (1 - f));
      }
      wisp.done(past > 0.01);
    };

    let was = [-1, -1, -1];
    const crystals = (a: number, b: number, c: number): void => {
      if (Math.abs(a - was[0]) > 0.004 || (a === 0 && was[0] !== 0)) grains.show(1, 1 - a);
      if (Math.abs(b - was[1]) > 0.004 || Math.abs(c - was[2]) > 0.004) {
        frost.show(b, c);
        heap.show(c * b);
      }
      if (Math.abs(a - was[0]) > 0.004 || Math.abs(b - was[1]) > 0.004 || Math.abs(c - was[2]) > 0.004) was = [a, b, c];
    };

    let shown = '';
    const draw = (v: PanelView): void => {
      const key = [v.phase, v.phase === 'heat' ? v.temp.toFixed(0) : '', v.molten, v.lost, v.say, v.phase === 'end' ? v.iodine.toFixed(2) : ''].join('|');
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      ink.clear(screen);
      const Q = S.panel;
      const [x0, y0] = [screen.col(Q.x0), screen.row(Q.y0)];
      const [w, h] = [screen.col(Q.x1) - x0, screen.row(Q.y1) - y0];
      if (v.phase === 'start') {
        ink.panel(screen, x0, y0, w, h, 'The mixture', v.lost ? '#b3261e' : undefined);
        const y = ink.lines(screen, v.lost ? 'Too much vapour got out.' : `iodine ${F.iodine.toFixed(2)} g`, x0 + 20, y0 + 80, w - 34, 28, { bold: true, colour: '#6a2fb0' });
        const z = v.lost ? y : ink.lines(screen, `sand ${F.sand.toFixed(2)} g`, x0 + 20, y, w - 34, 28, { bold: true });
        ink.lines(screen, v.say, x0 + 20, z + 8, w - 34, 24);
      } else if (v.phase === 'heat') {
        ink.panel(screen, x0, y0, w, h, 'In the dish', v.molten || v.lost ? '#b3261e' : undefined);
        ink.lines(screen, `${v.temp.toFixed(0)} °C`, x0 + 20, y0 + 84, w - 30, 44, { bold: true });
        const col = (c: number) => x0 + 20 + ((w - 40) * (clamp(c, 20, 170) - 20)) / 150;
        const by = y0 + 124;
        g.fillStyle = '#dfe6ec';
        g.fillRect(col(20), by, col(170) - col(20), 24);
        g.fillStyle = '#8bc34a';
        g.fillRect(col(F.gentle[0]), by, col(F.gentle[1]) - col(F.gentle[0]), 24);
        g.fillStyle = '#e57368';
        g.fillRect(col(F.gentle[1]), by, col(170) - col(F.gentle[1]), 24);
        g.fillStyle = '#14213a';
        g.beginPath();
        g.moveTo(col(v.temp), by + 4);
        g.lineTo(col(v.temp) - 10, by - 13);
        g.lineTo(col(v.temp) + 10, by - 13);
        g.fill();
        g.fillRect(col(v.temp) - 2, by, 4, 24);
        ink.lines(screen, 'gentle', col(F.gentle[0]) - 6, by + 42, 90, 22, { bold: true, colour: '#3e7a10' });
        ink.lines(screen, 'melts', col(F.gentle[1]) + 22, by + 42, 140, 22, { bold: true, colour: '#b3261e' });
        ink.lines(screen, v.say, x0 + 20, by + 80, w - 34, 24);
      } else {
        ink.panel(screen, x0, y0, w, h, 'Separated');
        let y = ink.lines(screen, `iodine ${v.iodine.toFixed(2)} g`, x0 + 20, y0 + 82, w - 34, 30, { bold: true, colour: '#6a2fb0' });
        y = ink.lines(screen, `sand ${F.sand.toFixed(2)} g`, x0 + 20, y, w - 34, 30, { bold: true });
        ink.lines(screen, v.say, x0 + 20, y + 8, w - 34, 24);
      }
      screen.refresh();
    };

    const set: SublimationSet = { funnel, wool, burner: flameBurner, lever, spatula: blade, hose, flame, screen, mist: drift, crystals, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        haze.geometry.dispose();
        haze.material.dispose();
        for (const x of [sand, hose, flame, grains, frost, heap, cloud, wisp, screen]) x.dispose();
      },
    };
    return set;
  };

  const end = () => {
    if (!live) return;
    live.free();
    live.group.removeFromParent();
    live = null;
    ware.free();
    idle.visible = true;
  };

  return {
    object,
    rig: { root: object, begin, end },
    shot: { position: [0, 1.68, 3.0], target: [0, 1.385, 0], fov: 34 },
    dispose() {
      end();
      ware.dispose(idle);
    },
  };
}
