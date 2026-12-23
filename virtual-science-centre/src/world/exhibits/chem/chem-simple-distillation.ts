// The simple distillation bench: a round flask of salt water on a tripod over a burner, a thermometer in a stopper, a
// condenser that slopes down to a conical flask, a water tap and a sink with their two hoses. It stands on an island
// bench of the laboratory, at a little over twice life size. While nobody works at it, the set stands ready as two
// meshes; the parts the student handles are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import {
  BENCH,
  BURNER,
  BenchScreen,
  CONICAL,
  Fill,
  Flame,
  Hose,
  Jacket,
  ROUND,
  type Shape,
  Specks,
  Stream,
  TAP_PIN,
  Vapour,
  Ware,
  burner,
  clampArm,
  condenser,
  conicalFlask,
  gasLever,
  gasTap,
  glassy,
  hung,
  ink,
  intoBatch,
  joined,
  lathe,
  moved,
  pipe,
  poured,
  retortStand,
  roundFlask,
  roundVessel,
  sideArm,
  stopper,
  thermometer,
  tripod,
} from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const X = -0.62;
const FLOOR = BENCH + 0.24;
/** the side arm meets the neck this far above the bottom of the flask */
const ARM = 0.31;
const TOP: V3 = [X + 0.18, FLOOR + ARM - 0.044, 0];
type V3 = [number, number, number];
const C = hung((16 * Math.PI) / 180);

/** Where things stand, in the exhibit's own space. */
export const SET = {
  slope: C.slope,
  flask: V(X, FLOOR, 0),
  arm: ARM,
  rim: ROUND.top,
  chips: { home: V(-1.0, BENCH, 0.12), over: V(X - 0.02, FLOOR + ROUND.top + 0.05, 0) },
  thermometer: { home: V(-0.86, BENCH + 0.045, -0.02), stopper: 0.3 },
  condenser: { home: V(0.02, BENCH + 0.085, 0.24), at: V(...TOP) },
  receiver: { home: V(-0.12, BENCH, 0.12), at: V(TOP[0] + C.tip[0], BENCH, 0) },
  low: V(TOP[0] + C.low[0], TOP[1] + C.low[1], 0),
  high: V(TOP[0] + C.high[0], TOP[1] + C.high[1], 0),
  tip: V(TOP[0] + C.tip[0], TOP[1] + C.tip[1], 0),
  tap: { from: V(0.79, BENCH + 0.2, -0.24), home: V(0.86, BENCH + 0.02, 0.2) },
  drain: { from: V(1.0, BENCH + 0.03, -0.22), home: V(1.02, BENCH + 0.02, 0.2) },
  gas: V(-0.34, BENCH + TAP_PIN, 0.12),
  /** the panel on the screen: left, top, right and bottom, in metres */
  panel: { x0: 0.0, y0: BENCH + 0.905, x1: 1.05, y1: BENCH + 0.555 },
} as const;

/** The four points of a hose's curve: from its fixed end to where its free end is, for each way it can lie. */
export function hoseLine(which: 'tap' | 'drain', end: THREE.Vector3, on: 'low' | 'high' | null, out: THREE.Vector3[]): THREE.Vector3[] {
  const from = SET[which].from;
  out[0].copy(from);
  if (which === 'tap') out[1].set(from.x - 0.16, from.y - 0.04, from.z + 0.06);
  else out[1].set(from.x - 0.02, from.y + (on === 'high' ? 0.3 : 0.16), from.z + 0.02);
  if (on === 'high') {
    out[1].x -= which === 'tap' ? 0 : 0.36;
    if (which === 'tap') out[1].y += 0.22;
    out[2].set(end.x + 0.13, end.y + 0.15, end.z - 0.02);
  } else if (on === 'low') out[2].set(end.x + 0.03, end.y - 0.2, end.z - 0.03);
  else out[2].set(end.x - 0.02, end.y + 0.03, end.z - 0.16);
  out[3].copy(end);
  return out;
}

export interface DistillationView {
  reading: number;
  readings: readonly number[];
  every: number;
  lit: boolean;
  solved: boolean;
  salt: number;
  water: number;
  distilled: number;
}

export interface DistillationSet {
  chipDish: THREE.Group;
  chips: Specks;
  thermometer: THREE.Group;
  stopper: THREE.Group;
  thread: Stream;
  condenser: THREE.Group;
  receiver: THREE.Group;
  ends: { tap: THREE.Group; drain: THREE.Group };
  hoses: { tap: Hose; drain: Hose };
  lever: THREE.Group;
  jacket: Jacket;
  /** water moving through the jacket, bubbles in the flask, drops in the condenser and below it */
  flow: Specks;
  bubbles: Specks;
  drops: Specks;
  steam: Vapour;
  solution: Fill;
  distillate: Fill;
  flame: Flame;
  screen: BenchScreen;
  draw(v: DistillationView): void;
}

export interface DistillationRig {
  root: THREE.Object3D;
  begin(): DistillationSet;
  end(): void;
}

const WATER = 0x5aa6c8;
const TAP_HOSE = 0x2e6fd0;
const DRAIN_HOSE = 0x8b98a5;

const flaskShape = (): Shape => joined(roundFlask(), sideArm([0.022, ARM + 0.003, 0], [TOP[0] - X + 0.012, ARM - 0.0475, 0]));
const collar = (colour: number): Shape => ({ solid: [tint(place(new THREE.CylinderGeometry(0.0165, 0.0165, 0.05, 12), 0, 0, 0), colour), tint(place(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 12), 0, 0.014, 0), 0xe8ecef)] });

export function build(kit: ExhibitKit): Exhibit<DistillationRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;

  /* ---- what never moves goes into the laboratory's batches ---- */
  intoBatch(kit.paint, moved(retortStand(0.66), X - 0.16, BENCH, -0.12));
  intoBatch(kit.steel, clampArm([X - 0.16, FLOOR + 0.262, -0.12], [X, FLOOR + 0.262, 0], 0.034, true));
  const mid = 0.36;
  const [mx, my] = [TOP[0] + mid * Math.cos(C.slope), TOP[1] - mid * Math.sin(C.slope)];
  intoBatch(kit.paint, moved(retortStand(0.56), mx, BENCH, -0.2));
  intoBatch(kit.steel, { solid: [tint(place(new THREE.BoxGeometry(0.03, 0.034, 0.03), mx, my - 0.02, -0.2), 0x5b636d), pipe([[mx, my - 0.02, -0.2], [mx, my - 0.02, -0.05]], 0.0065, 0x8d959e), tint(place(new THREE.BoxGeometry(0.05, 0.012, 0.075), mx, my - 0.043, -0.01, 0, 0, -C.slope), 0x5b636d), tint(place(new THREE.BoxGeometry(0.05, 0.05, 0.012), mx, my - 0.02, -0.05, 0, 0, -C.slope), 0x5b636d)] });
  intoBatch(kit.paint, moved(tripod(0.24, 0.12), X, BENCH, 0));
  intoBatch(kit.steel, moved(burner(), X, BENCH, 0));
  intoBatch(kit.steel, moved(gasTap(), S.gas.x, BENCH, S.gas.z));
  intoBatch(kit.paint, { solid: [pipe([[S.gas.x - 0.06, S.gas.y, S.gas.z], [S.gas.x - 0.1, BENCH + 0.045, S.gas.z], [X + 0.1, BENCH + 0.012, 0.09], [X + 0.02, BENCH + 0.02, 0.07], [X - 0.07, BENCH + 0.034, 0.02]], 0.011, 0xc9622e, 7)] });
  // the water tap and the little sink beside it
  const t = S.tap.from;
  intoBatch(kit.steel, { solid: [pipe([[t.x + 0.1, BENCH, t.z], [t.x + 0.1, BENCH + 0.2, t.z], [t.x + 0.05, BENCH + 0.235, t.z], [t.x, t.y, t.z]], 0.013, 0xb9c1c8, 9), tint(place(new THREE.CylinderGeometry(0.03, 0.036, 0.016, 16), t.x + 0.1, BENCH + 0.008, t.z), 0xaab2ba)] });
  intoBatch(kit.paint, { solid: [tint(place(new THREE.BoxGeometry(0.014, 0.014, 0.09), t.x + 0.1, BENCH + 0.226, t.z), TAP_HOSE)] });
  const ring = new THREE.TorusGeometry(0.075, 0.01, 6, 24);
  ring.rotateX(Math.PI / 2);
  kit.paint.add(place(ring, S.drain.from.x, BENCH + 0.006, S.drain.from.z), 0xe9edf0);
  kit.paint.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.004, 24), S.drain.from.x, BENCH + 0.003, S.drain.from.z), 0x59636d);
  // the block the thermometer waits in, and the two rests the condenser lies on
  kit.timber.add(place(new THREE.BoxGeometry(0.1, 0.09, 0.08), S.thermometer.home.x, BENCH + 0.045, S.thermometer.home.z), 0x9a6d3f);

  /* ---- the set as it stands ready: two meshes ---- */
  const idleHose = (which: 'tap' | 'drain', on: 'low' | 'high', colour: number): Shape => {
    const line = hoseLine(which, S[on], on, [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)]);
    return { solid: [tint(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(line[0], line[1], line[2], line[3]), 20, 0.012, 7, false), colour)] };
  };
  const idle = ware.idle([
    moved(joined(flaskShape(), poured(roundVessel, 0.102, WATER, 0.5), moved(stopper(ROUND.neck), 0, ROUND.top, 0), moved(thermometer(), 0, ARM, 0)), X, FLOOR, 0),
    moved(condenser(), TOP[0], TOP[1], TOP[2], -C.slope),
    moved(joined(conicalFlask(), poured(CONICAL, 0.06, WATER, 0.5)), S.receiver.at.x, S.receiver.at.y, S.receiver.at.z),
    idleHose('tap', 'low', TAP_HOSE),
    idleHose('drain', 'high', DRAIN_HOSE),
    moved(gasLever(), S.gas.x, S.gas.y, S.gas.z),
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: DistillationSet; free: () => void } | null = null;

  const begin = (): DistillationSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape, to: THREE.Object3D = group): THREE.Group => {
      const g = ware.part(w);
      to.add(g);
      return g;
    };
    const flask = part(flaskShape());
    flask.position.copy(S.flask);
    const chipDish = part({ clear: [glassy(lathe([[0, 0.004], [0.03, 0.006], [0.065, 0.024]], 20), 0x9cc0d0, 0.25)] });
    const thermo = part(thermometer());
    const bung = part(stopper(ROUND.neck));
    const cooler = part(condenser());
    const receiver = part(conicalFlask());
    const lever = part(gasLever());
    lever.position.copy(S.gas);
    const ends = { tap: part(collar(TAP_HOSE)), drain: part(collar(DRAIN_HOSE)) };
    const hoses = { tap: new Hose(0.012, TAP_HOSE), drain: new Hose(0.012, DRAIN_HOSE) };
    const thread = new Stream(0xc4202c, 1);
    thermo.add(thread.mesh);
    const jacket = new Jacket(0x4f9fd0);
    const flow = new Specks(18, 0xd9f1ff, 0.9);
    cooler.add(jacket.mesh, flow.mesh);
    const solution = new Fill(roundVessel, WATER, 0.55);
    const bubbles = new Specks(36, 0xf4fbff, 0.75);
    flask.add(solution.mesh, bubbles.mesh);
    const distillate = new Fill(CONICAL, WATER, 0.55);
    receiver.add(distillate.mesh);
    const chips = new Specks(10, 0xe8e2d2, 1, { geometry: new THREE.DodecahedronGeometry(1, 0) });
    const drops = new Specks(14, 0x4d9dbf, 0.95);
    const steam = new Vapour(34, 0.085);
    const flame = new Flame();
    flame.object.position.set(X, BENCH + BURNER.mouth, 0);
    const screen = new BenchScreen();
    group.add(hoses.tap.mesh, hoses.drain.mesh, chips.mesh, drops.mesh, steam.points, flame.object, screen.object);

    let shown = '';
    const draw = (v: DistillationView): void => {
      const key = v.solved ? 'done' : `${v.reading.toFixed(1)} ${v.readings.length}`;
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      ink.clear(screen);
      const P = S.panel;
      const [x0, y0] = [screen.col(P.x0), screen.row(P.y0)];
      const [w, h] = [screen.col(P.x1) - x0, screen.row(P.y1) - y0];
      if (v.solved) {
        ink.panel(screen, x0, y0, w, h, 'Where is the salt now?');
        const rows: [string, number, string][] = [
          [`flask: ${v.water.toFixed(0)} cm³ left`, 1, `${v.salt.toFixed(1)} g salt`],
          [`distillate: ${v.distilled.toFixed(0)} cm³`, 0, 'no salt'],
        ];
        rows.forEach(([name, share, text], i) => {
          const y = y0 + 78 + i * 62;
          ink.lines(screen, name, x0 + 18, y, 250, 25, { bold: true });
          g.fillStyle = '#dfe7ec';
          g.fillRect(x0 + 270, y - 17, 150, 32);
          g.fillStyle = '#8a7a4a';
          g.fillRect(x0 + 270, y - 17, 150 * share, 32);
          ink.lines(screen, text, x0 + 434, y, w - 440, 25, { bold: true });
        });
        screen.refresh();
        return;
      }
      ink.sheet(screen, x0, y0, w, h);
      ink.scale(screen, x0 + 10, y0 + 10, 182, h - 20, v.reading);
      ink.graph(screen, x0 + 258, y0 + 16, w - 276, h - 54, v.readings, v.every, 30, [50, 100]);
      screen.refresh();
    };

    const set: DistillationSet = { chipDish, chips, thermometer: thermo, stopper: bung, thread, condenser: cooler, receiver, ends, hoses, lever, jacket, flow, bubbles, drops, steam, solution, distillate, flame, screen, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [hoses.tap, hoses.drain, thread, jacket, flow, solution, bubbles, distillate, chips, drops, steam, flame, screen]) x.dispose();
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
