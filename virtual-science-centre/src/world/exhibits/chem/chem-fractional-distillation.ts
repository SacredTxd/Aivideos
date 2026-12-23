// The fractional distillation bench: a round flask of ethanol and water over a burner whose gas tap and air hole are
// turned by hand, a column packed with glass beads, a thermometer, a condenser with its water running, and two
// conical flasks. It stands on an island bench of the laboratory, at a little over twice life size. While nobody
// works at it, the set stands ready as two meshes; the parts the student handles are made when the experiment starts
// and freed when it stops.
import * as THREE from 'three';
import { place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import {
  BENCH,
  BURNER,
  BenchScreen,
  COLUMN,
  CONICAL,
  Fill,
  Flame,
  Hose,
  Jacket,
  type Shape,
  Specks,
  Stream,
  TAP_PIN,
  Vapour,
  Ware,
  airCollar,
  burner,
  clampArm,
  column,
  condenser,
  conicalFlask,
  gasLever,
  gasTap,
  hung,
  ink,
  intoBatch,
  joined,
  moved,
  pipe,
  poured,
  retortStand,
  roundFlask,
  roundVessel,
  stopper,
  thermometer,
  tripod,
} from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const X = -0.72;
const FLOOR = BENCH + 0.24;
const RIM = 0.27;
const JOINT = FLOOR + RIM;
const C = hung(COLUMN.slope);
const OUT = V(X + COLUMN.out[0], JOINT + COLUMN.out[1], 0);
const from = (p: readonly [number, number]) => V(OUT.x + p[0], OUT.y + p[1], 0);
const TIP = from(C.tip);
const SHELF = TIP.y - 0.205;

/** Where things stand, in the exhibit's own space. */
export const SET = {
  slope: C.slope,
  flask: V(X, FLOOR, 0),
  column: { home: V(-0.32, BENCH + 0.05, 0.26), at: V(X, JOINT, 0) },
  /** the bulb is level with the side arm; the thermometer is a short one */
  thermometer: { home: V(-1.0, BENCH + 0.035, 0.02), at: V(X, JOINT + COLUMN.arm, 0), size: 0.65, stopper: 0.17 },
  head: V(X, JOINT + COLUMN.rim, 0),
  condenser: { home: V(0.3, BENCH + 0.085, 0.26), at: OUT },
  first: { at: V(TIP.x, SHELF, 0), done: V(0.36, BENCH, 0.12) },
  second: { home: V(0.62, BENCH, 0.0), at: V(TIP.x, SHELF, 0) },
  tip: TIP,
  low: from(C.low),
  high: from(C.high),
  tap: V(0.3, BENCH + 0.2, -0.3),
  sink: V(-0.06, BENCH + 0.02, -0.34),
  gas: V(-0.42, BENCH + TAP_PIN, 0.12),
  burner: V(X, BENCH, 0),
  /** the panel on the screen: left, top, right and bottom, in metres */
  panel: { x0: 0.14, y0: BENCH + 0.99, x1: 1.06, y1: BENCH + 0.52 },
} as const;

export interface FractionsView {
  reading: number;
  readings: readonly number[];
  every: number;
  /** null while it runs; what the two flasks hold once it is done */
  done: Record<'first' | 'second', { volume: number; ethanol: number; water: number }> | null;
}

export interface FractionsSet {
  column: THREE.Group;
  thermometer: THREE.Group;
  stopper: THREE.Group;
  thread: Stream;
  condenser: THREE.Group;
  flasks: [THREE.Group, THREE.Group];
  hoses: { tap: Hose; drain: Hose };
  lever: THREE.Group;
  collar: THREE.Group;
  jacket: Jacket;
  flow: Specks;
  bubbles: Specks;
  /** drops that run back down the column, drops in the condenser and below it */
  reflux: Specks;
  drops: Specks;
  vapour: Vapour;
  mixture: Fill;
  fills: [Fill, Fill];
  flame: Flame;
  screen: BenchScreen;
  draw(v: FractionsView): void;
}

export interface FractionsRig {
  root: THREE.Object3D;
  begin(): FractionsSet;
  end(): void;
}

const LIQUID = 0x5aa6c8;
const TAP_HOSE = 0x2e6fd0;
const DRAIN_HOSE = 0x8b98a5;

const small = (): Shape => {
  const t = thermometer();
  for (const g of [...(t.solid ?? []), ...(t.clear ?? [])]) g.scale(1.1, SET.thermometer.size, 1.1);
  return t;
};
const lines = {
  tap: [SET.tap, V(0.12, BENCH + 0.12, -0.24), V(SET.low.x + 0.03, SET.low.y - 0.22, -0.06), SET.low],
  drain: [SET.sink, V(SET.sink.x - 0.02, SET.sink.y + 0.5, -0.4), V(SET.high.x + 0.16, SET.high.y + 0.2, -0.22), SET.high],
};

export function build(kit: ExhibitKit): Exhibit<FractionsRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;

  /* ---- what never moves goes into the laboratory's batches ---- */
  intoBatch(kit.paint, moved(retortStand(0.84), X - 0.17, BENCH, -0.12));
  intoBatch(kit.steel, clampArm([X - 0.17, JOINT - 0.012, -0.12], [X, JOINT - 0.012, 0], 0.036, true));
  intoBatch(kit.steel, clampArm([X - 0.17, JOINT + 0.255, -0.12], [X, JOINT + 0.255, 0], 0.049, true));
  const mid = 0.35;
  const [mx, my] = [OUT.x + mid * Math.cos(C.slope), OUT.y - mid * Math.sin(C.slope)];
  intoBatch(kit.paint, moved(retortStand(0.74), mx, BENCH, -0.2));
  intoBatch(kit.steel, { solid: [tint(place(new THREE.BoxGeometry(0.03, 0.034, 0.03), mx, my - 0.02, -0.2), 0x5b636d), pipe([[mx, my - 0.02, -0.2], [mx, my - 0.02, -0.05]], 0.0065, 0x8d959e), tint(place(new THREE.BoxGeometry(0.05, 0.012, 0.075), mx - 0.012, my - 0.043, -0.01, 0, 0, -C.slope), 0x5b636d), tint(place(new THREE.BoxGeometry(0.05, 0.05, 0.012), mx, my - 0.02, -0.05, 0, 0, -C.slope), 0x5b636d)] });
  intoBatch(kit.paint, moved(tripod(0.24, 0.12), X, BENCH, 0));
  intoBatch(kit.steel, moved(burner(), X, BENCH, 0));
  intoBatch(kit.steel, moved(gasTap(), S.gas.x, BENCH, S.gas.z));
  intoBatch(kit.paint, { solid: [pipe([[S.gas.x - 0.06, S.gas.y, S.gas.z], [S.gas.x - 0.1, BENCH + 0.045, S.gas.z], [X + 0.1, BENCH + 0.012, 0.1], [X - 0.02, BENCH + 0.012, 0.09], [X - 0.07, BENCH + 0.034, 0.02]], 0.011, 0xc9622e, 7)] });
  // the wooden block under the receiver, and the one the thermometer waits in
  kit.timber.add(place(new THREE.BoxGeometry(0.24, SHELF - BENCH, 0.24), TIP.x, (SHELF + BENCH) / 2, 0), 0x9a6d3f);
  kit.timber.add(place(new THREE.BoxGeometry(0.1, 0.07, 0.08), S.thermometer.home.x, BENCH + 0.035, S.thermometer.home.z), 0x9a6d3f);
  // the water tap and the little sink at the back
  const t = S.tap;
  intoBatch(kit.steel, { solid: [pipe([[t.x + 0.1, BENCH, t.z], [t.x + 0.1, BENCH + 0.2, t.z], [t.x + 0.05, BENCH + 0.235, t.z], [t.x, t.y, t.z]], 0.013, 0xb9c1c8, 9), tint(place(new THREE.CylinderGeometry(0.03, 0.036, 0.016, 16), t.x + 0.1, BENCH + 0.008, t.z), 0xaab2ba)] });
  intoBatch(kit.paint, { solid: [tint(place(new THREE.BoxGeometry(0.014, 0.014, 0.09), t.x + 0.1, BENCH + 0.226, t.z), TAP_HOSE)] });
  const ring = new THREE.TorusGeometry(0.075, 0.01, 6, 24);
  ring.rotateX(Math.PI / 2);
  kit.paint.add(place(ring, S.sink.x, BENCH + 0.006, S.sink.z), 0xe9edf0);
  kit.paint.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.004, 24), S.sink.x, BENCH + 0.003, S.sink.z), 0x59636d);

  /* ---- the set as it stands ready: two meshes ---- */
  const idleHose = (l: THREE.Vector3[], colour: number): Shape => ({ solid: [tint(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(l[0], l[1], l[2], l[3]), 18, 0.012, 7, false), colour)] });
  const idle = ware.idle([
    moved(joined(roundFlask(RIM), poured(roundVessel, 0.102, LIQUID, 0.5)), X, FLOOR, 0),
    moved(column(), X, JOINT, 0),
    moved(small(), X, S.thermometer.at.y, 0),
    moved(stopper(COLUMN.neck), X, S.head.y, 0),
    moved(condenser(), OUT.x, OUT.y, OUT.z, -C.slope),
    moved(joined(conicalFlask(), poured(CONICAL, 0.05, LIQUID, 0.5)), S.first.at.x, S.first.at.y, S.first.at.z),
    moved(conicalFlask(), S.second.home.x, S.second.home.y, S.second.home.z),
    idleHose(lines.tap, TAP_HOSE),
    idleHose(lines.drain, DRAIN_HOSE),
    moved(gasLever(), S.gas.x, S.gas.y, S.gas.z),
    moved(airCollar(), X, BENCH, 0),
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: FractionsSet; free: () => void } | null = null;

  const begin = (): FractionsSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape): THREE.Group => {
      const g = ware.part(w);
      group.add(g);
      return g;
    };
    const flask = part(roundFlask(RIM));
    flask.position.copy(S.flask);
    const tower = part(column());
    const thermo = part(small());
    const bung = part(stopper(COLUMN.neck));
    const cooler = part(condenser());
    const flasks: [THREE.Group, THREE.Group] = [part(conicalFlask()), part(conicalFlask())];
    const lever = part(gasLever());
    lever.position.copy(S.gas);
    const collar = part(airCollar());
    collar.position.copy(S.burner);
    const hoses = { tap: new Hose(0.012, TAP_HOSE), drain: new Hose(0.012, DRAIN_HOSE) };
    hoses.tap.set(lines.tap[0], lines.tap[1], lines.tap[2], lines.tap[3]);
    hoses.drain.set(lines.drain[0], lines.drain[1], lines.drain[2], lines.drain[3]);
    const thread = new Stream(0xc4202c, 1);
    thermo.add(thread.mesh);
    const jacket = new Jacket(0x4f9fd0);
    const flow = new Specks(18, 0xd9f1ff, 0.9);
    cooler.add(jacket.mesh, flow.mesh);
    const mixture = new Fill(roundVessel, LIQUID, 0.55);
    const bubbles = new Specks(36, 0xf4fbff, 0.75);
    flask.add(mixture.mesh, bubbles.mesh);
    const fills: [Fill, Fill] = [new Fill(CONICAL, LIQUID, 0.55), new Fill(CONICAL, LIQUID, 0.55)];
    flasks.forEach((f, i) => f.add(fills[i].mesh));
    const reflux = new Specks(26, 0x3f93bb, 0.95);
    const drops = new Specks(14, 0x4d9dbf, 0.95);
    const vapour = new Vapour(60, 0.09);
    const flame = new Flame();
    flame.object.position.set(X, BENCH + BURNER.mouth, 0);
    const screen = new BenchScreen(2.16, 1.16);
    group.add(hoses.tap.mesh, hoses.drain.mesh, reflux.mesh, drops.mesh, vapour.points, flame.object, screen.object);

    let shown = '';
    const draw = (v: FractionsView): void => {
      const key = v.done ? 'done' : `${v.reading.toFixed(1)} ${v.readings.length}`;
      if (key === shown) return;
      shown = key;
      ink.clear(screen);
      const P = S.panel;
      const [x0, y0] = [screen.col(P.x0), screen.row(P.y0)];
      const [w, h] = [screen.col(P.x1) - x0, screen.row(P.y1) - y0];
      ink.sheet(screen, x0, y0, w, h);
      if (v.done) {
        ink.graph(screen, x0 + 60, y0 + 18, 196, h - 58, v.readings, v.every, 40, [78, 100]);
        let y = ink.lines(screen, '78 °C: ethanol', x0 + 274, y0 + 40, w - 284, 27, { bold: true, colour: '#b3261e' });
        y = ink.lines(screen, `First flask: ${v.done.first.volume.toFixed(0)} cm³, ${v.done.first.ethanol.toFixed(0)}% ethanol`, x0 + 274, y + 2, w - 284, 24);
        y = ink.lines(screen, '100 °C: water', x0 + 274, y + 14, w - 284, 27, { bold: true, colour: '#1f56a8' });
        ink.lines(screen, `Second flask: ${v.done.second.volume.toFixed(0)} cm³, ${v.done.second.water.toFixed(0)}% water`, x0 + 274, y + 2, w - 284, 24);
      } else {
        ink.scale(screen, x0 + 10, y0 + 10, 172, h - 20, v.reading);
        ink.graph(screen, x0 + 242, y0 + 18, w - 260, h - 58, v.readings, v.every, 40, [78, 100]);
      }
      screen.refresh();
    };

    const set: FractionsSet = { column: tower, thermometer: thermo, stopper: bung, thread, condenser: cooler, flasks, hoses, lever, collar, jacket, flow, bubbles, reflux, drops, vapour, mixture, fills, flame, screen, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [hoses.tap, hoses.drain, thread, jacket, flow, mixture, bubbles, ...fills, reflux, drops, vapour, flame, screen]) x.dispose();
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
    shot: { position: [0, 1.74, 3.05], target: [0, 1.45, 0], fov: 38 },
    dispose() {
      end();
      ware.dispose(idle);
    },
  };
}
