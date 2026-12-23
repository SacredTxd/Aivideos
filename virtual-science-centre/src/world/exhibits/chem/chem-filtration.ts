// The filtration bench: a retort stand with its ring, a board to fold the filter paper on, the mixture of sand and
// salt solution, a wash bottle, and an evaporating dish on a tripod over a burner. It stands on an island bench of
// the laboratory, at a little over twice life size. While nobody works at it, the set stands ready as two meshes;
// the parts the student handles are made when the experiment starts and freed when it stops.
import * as THREE from 'three';
import { merge, place, tint } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import {
  BEAKER,
  BENCH,
  BURNER,
  BenchScreen,
  Card,
  DISH,
  FUNNEL,
  Fill,
  Flame,
  type Shape,
  Specks,
  Stream,
  TAP_PIN,
  type Vessel,
  Vapour,
  CONICAL,
  Ware,
  beaker,
  burner,
  clampArm,
  conicalFlask,
  evaporatingDish,
  filterFunnel,
  gasLever,
  gasTap,
  glassy,
  ink,
  intoBatch,
  joined,
  lathe,
  moved,
  pipe,
  poured,
  retortStand,
  rod,
  tripod,
} from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** the cone of paper: its rim's radius and height, in the same proportions as the model's */
const PAPER = { r: 0.095, h: 0.095 * Math.sqrt(3), slant: 0.19, up: 0.006 } as const;
export const paperCone: Vessel = { floor: 0.002, rim: PAPER.h, radius: (y) => Math.max(0.0005, (y / PAPER.h) * PAPER.r - 0.002) };

const X = -0.1;
const FRONT = 0.05;
const BASE = BENCH + 0.018;
const APEX = BASE + 0.24 + FUNNEL.stem;

/** Where things stand, in the exhibit's own space. */
export const SET = {
  paper: PAPER,
  board: { at: V(-0.86, BENCH + 0.235, -0.1), lean: 0.6 },
  flask: { home: V(0.15, BENCH, 0.08), base: V(X, BASE, FRONT), dish: V(0.6, BENCH + 0.44, FRONT) },
  funnel: { home: V(0.41, BENCH + FUNNEL.h + 0.012, 0.05), ring: V(X, APEX, FRONT) },
  rod: { home: V(-0.44, BENCH + 0.015, FRONT), ring: V(X + 0.025, APEX + 0.07, FRONT), leanHome: 0.24, lean: 0.23, length: 0.44 },
  beaker: { home: V(-0.48, BENCH, FRONT), lip: V(0.09, BEAKER.height - 0.004, 0), high: V(X - 0.09, APEX + 0.43, FRONT), low: V(X - 0.035, APEX + 0.31, FRONT) },
  wash: { home: V(1.0, BENCH, 0.02), over: V(X + 0.17, APEX + 0.13, FRONT), tip: V(-0.105, 0.262, 0) },
  labels: { residue: { home: V(0.1, BENCH + 0.05, 0.12), at: V(X - 0.2, APEX + 0.06, FRONT + 0.02) }, filtrate: { home: V(0.33, BENCH + 0.05, 0.12), at: V(X - 0.19, BASE + 0.09, FRONT + 0.02) } },
  dish: V(0.74, BENCH + 0.24, 0),
  gas: V(0.5, BENCH + TAP_PIN, 0.1),
  copper: { crystals: V(0.1, BENCH, 0.08), powder: V(0.32, BENCH, 0.08) },
} as const;

export interface FiltrationView {
  phase: 'filter' | 'evaporate' | 'done';
  /** has all of the mixture been poured? */
  through: boolean;
  /** share of the paper's height the liquid reaches, share of the sand on the paper */
  level: number;
  sand: number;
  spilled: boolean;
  pouring: boolean;
  /** cm³ of water in the dish, where it is saturated and what it started at */
  dish: number;
  saturated: number;
  start: number;
  salt: string;
}

/** The parts of a running experiment. */
export interface FiltrationSet {
  paper: THREE.Mesh;
  /** fold the paper: how far each fold has gone, in radians */
  fold(first: number, second: number): void;
  cone: THREE.Mesh;
  flask: THREE.Group;
  funnel: THREE.Group;
  rod: THREE.Group;
  beaker: THREE.Group;
  wash: THREE.Group;
  lever: THREE.Group;
  cards: { residue: THREE.Object3D; filtrate: THREE.Object3D };
  copper: THREE.Group;
  dishGrip: THREE.Object3D;
  fills: { mixture: Fill; bed: Fill; paper: Fill; sand: Fill; flask: Fill; grit: Fill; dish: Fill };
  stream: Stream;
  drip: Stream;
  squirt: Stream;
  salt: Specks;
  steam: Vapour;
  flame: Flame;
  screen: BenchScreen;
  draw(v: FiltrationView): void;
}

export interface FiltrationRig {
  root: THREE.Object3D;
  begin(): FiltrationSet;
  end(): void;
}

const SAND = 0x94682f;
const WATER = 0x5aa6c8;

const washBottle = (): Shape => ({
  solid: [
    tint(lathe([[0, 0], [0.05, 0], [0.052, 0.01], [0.052, 0.14], [0.026, 0.178], [0.026, 0.19]], 18), 0xe9f0f3),
    tint(place(new THREE.CylinderGeometry(0.0535, 0.0535, 0.05, 18, 1, true), 0, 0.07, 0), 0x3b7fc4),
    tint(place(new THREE.CylinderGeometry(0.029, 0.029, 0.03, 16), 0, 0.2, 0), 0x2e6fb8),
    pipe([[0, 0.21, 0], [0, 0.262, 0], [-0.045, 0.285, 0], [-0.105, 0.262, 0]], 0.006, 0xe9f0f3),
  ],
});
const glassRod = (): Shape => ({ clear: [glassy(rod([0, 0, 0], [0, SET.rod.length, 0], 0.0075, 8), 0xbfd6e2, 0.45)] });
const coneOf = (alpha: number): THREE.BufferGeometry => glassy(lathe([[0.001, 0], [PAPER.r, PAPER.h]], 30), 0xfbf8ee, alpha);

export function build(kit: ExhibitKit): Exhibit<FiltrationRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;

  /* ---- what never moves goes into the laboratory's batches ---- */
  const standX = X + 0.17;
  intoBatch(kit.paint, moved(retortStand(0.78), standX - 0.1, BENCH, FRONT - 0.1));
  intoBatch(kit.steel, clampArm([standX - 0.1, APEX + 0.14, FRONT - 0.1], [X, APEX + 0.14, FRONT], 0.092));
  intoBatch(kit.paint, moved(tripod(0.24, 0.12), S.dish.x, BENCH, 0));
  intoBatch(kit.steel, moved(burner(), S.dish.x, BENCH, 0));
  intoBatch(kit.paint, moved(evaporatingDish(), S.dish.x, S.dish.y, 0));
  intoBatch(kit.steel, moved(gasTap(), S.gas.x, BENCH, S.gas.z));
  // the hose from the gas tap to the burner
  intoBatch(kit.paint, { solid: [pipe([[S.gas.x - 0.06, S.gas.y, S.gas.z], [S.gas.x - 0.09, BENCH + 0.05, S.gas.z], [S.gas.x + 0.02, BENCH + 0.012, 0.0], [S.dish.x - 0.07, BENCH + 0.034, 0.02]], 0.011, 0xc9622e, 7)] });
  // the folding board, leaning back on its rest
  kit.timber.add(place(new THREE.BoxGeometry(0.43, 0.44, 0.014), S.board.at.x, S.board.at.y, S.board.at.z, -S.board.lean), 0xa9794a);
  kit.timber.add(place(new THREE.BoxGeometry(0.43, 0.02, 0.05), S.board.at.x, BENCH + 0.045, S.board.at.z + 0.14, -S.board.lean), 0x8a5f36);
  kit.timber.add(place(new THREE.BoxGeometry(0.3, 0.3, 0.014), S.board.at.x, BENCH + 0.14, S.board.at.z - 0.13, 0.35), 0x8a5f36);

  /* ---- the set as it stands ready: two meshes ---- */
  const atRest = joined(
    moved(joined(conicalFlask(), poured(CONICAL, 0.07, WATER, 0.5)), S.flask.base.x, S.flask.base.y, S.flask.base.z),
    moved(joined(filterFunnel(), moved({ clear: [coneOf(0.92)] }, 0, PAPER.up, 0)), S.funnel.ring.x, S.funnel.ring.y, S.funnel.ring.z),
    moved(moved(glassRod(), 0, 0, 0, S.rod.lean), S.rod.ring.x, S.rod.ring.y, S.rod.ring.z),
    moved(joined(beaker(), poured(BEAKER, 0.09, 0xa98b52, 0.6), { solid: [tint(place(new THREE.CylinderGeometry(0.07, 0.07, 0.022, 20), 0, 0.02, 0), SAND)] }), S.beaker.home.x, S.beaker.home.y, S.beaker.home.z, 0, Math.PI),
    moved(washBottle(), S.wash.home.x, S.wash.home.y, S.wash.home.z),
    moved(gasLever(), S.gas.x, S.gas.y, S.gas.z),
  );
  const idle = ware.idle([atRest]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: FiltrationSet; free: () => void } | null = null;

  const begin = (): FiltrationSet => {
    end();
    const group = new THREE.Group();
    const add = <T extends THREE.Object3D>(o: T, to: THREE.Object3D = group): T => {
      to.add(o);
      return o;
    };
    const part = (w: Shape): THREE.Group => add(ware.part(w));

    /* the paper: a disc whose upper half folds down, then whose right half folds over */
    const RINGS = 5;
    const SEG = 48;
    const flat = new THREE.RingGeometry(0.0001, PAPER.slant, SEG, RINGS);
    const rest = Float32Array.from(flat.attributes.position.array);
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xfbf8ee, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
    const paper = add(new THREE.Mesh(flat, paperMat));
    const fold = (a: number, b: number) => {
      const p = flat.attributes.position;
      const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      for (let i = 0; i < p.count; i++) {
        let x = rest[i * 3];
        let y = rest[i * 3 + 1];
        let z = 0;
        if (y > 1e-5) {
          z = y * sa + 0.0022 * (a / Math.PI);
          y *= ca;
        }
        if (x > 1e-5) {
          const x1 = x * cb - z * sb;
          z = x * sb + z * cb + 0.007 * (b / Math.PI);
          x = x1;
        }
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
      flat.computeVertexNormals();
    };

    const flask = part(conicalFlask());
    const funnel = part(filterFunnel());
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xfbf8ee, roughness: 0.9, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false });
    const cone = add(new THREE.Mesh(lathe([[0.001, 0], [PAPER.r, PAPER.h]], 30), coneMat), funnel);
    cone.position.y = PAPER.up;
    cone.renderOrder = 3;
    cone.visible = false;
    const stick = part(glassRod());
    const cup = part(moved(beaker(), 0, 0, 0, 0, Math.PI));
    const wash = part(washBottle());
    const lever = part(gasLever());
    lever.position.copy(S.gas);

    const fills = {
      mixture: new Fill(BEAKER, 0xa98b52, 0.72),
      bed: new Fill(BEAKER, SAND, 1, { rough: 0.95, order: 1 }),
      paper: new Fill(paperCone, WATER, 0.75),
      sand: new Fill(paperCone, SAND, 1, { rough: 0.95, order: 1 }),
      flask: new Fill(CONICAL, WATER, 0.55),
      grit: new Fill(CONICAL, SAND, 1, { rough: 0.95, order: 1 }),
      dish: new Fill(DISH, WATER, 0.6),
    };
    cup.add(fills.mixture.mesh, fills.bed.mesh);
    cone.add(fills.paper.mesh, fills.sand.mesh);
    flask.add(fills.flask.mesh, fills.grit.mesh);
    fills.dish.mesh.position.copy(S.dish);
    group.add(fills.dish.mesh);

    const stream = new Stream(0xa98b52, 0.85);
    const drip = new Stream(0x6fb4d2, 0.85);
    const squirt = new Stream(0x7fc0dc, 0.85);
    const salt = new Specks(90, 0xffffff, 1, { geometry: new THREE.BoxGeometry(1, 1, 1) });
    const steam = new Vapour(30, 0.2);
    const flame = new Flame();
    flame.object.position.set(S.dish.x, BENCH + BURNER.mouth, 0);
    group.add(stream.mesh, drip.mesh, squirt.mesh, salt.mesh, steam.points, flame.object);

    /* two name cards, and the two dishes of copper(II) sulfate that show why it is crystallised */
    const names = { residue: new Card(['residue'], 0.17, 0.062), filtrate: new Card(['filtrate'], 0.17, 0.062) };
    group.add(names.residue.mesh, names.filtrate.mesh);
    const glassDish = (x: number): Shape => moved({ clear: [glassy(lathe([[0, 0.004], [0.04, 0.007], [0.082, 0.026]], 22))] }, x, 0, 0);
    const heap: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const r = 0.05 * Math.sqrt((i + 0.5) / 26);
      heap.push(tint(place(new THREE.OctahedronGeometry(0.012, 0), Math.cos(a) * r, 0.016 + (i % 3) * 0.006, Math.sin(a) * r, i, i * 1.7, 0, [1.2, 0.8, 0.8]), i % 2 ? 0x1b5fd6 : 0x2f78ea));
    }
    const dx = S.copper.powder.x - S.copper.crystals.x;
    const powder = tint(place(lathe([[0.056, 0.006], [0.04, 0.02], [0.015, 0.031], [0, 0.033]], 18), dx, 0, 0), 0xf3f5f6);
    const copper = part(joined(glassDish(0), glassDish(dx), { solid: [merge(heap), powder] }));
    copper.position.copy(S.copper.crystals);
    copper.visible = false;

    const gripMat = new THREE.MeshBasicMaterial({ visible: false });
    const dishGrip = add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.2), gripMat));
    dishGrip.position.copy(S.dish).y += 0.04;

    const screen = new BenchScreen();
    group.add(screen.object);

    /* what the screen shows: the inside of the funnel while filtering, then the dish */
    let shown = '';
    const draw = (v: FiltrationView) => {
      const key = [v.phase, v.through, v.level.toFixed(3), v.sand.toFixed(2), v.spilled, v.pouring, v.dish.toFixed(1)].join('|');
      if (key === shown) return;
      shown = key;
      const g = screen.g;
      ink.clear(screen);
      const x0 = screen.col(0.16);
      const y0 = screen.row(BENCH + 0.905);
      const w = screen.col(1.05) - x0;
      const h = screen.row(BENCH + 0.385) - y0;
      if (v.phase === 'filter') {
        ink.panel(screen, x0, y0, w, h, v.spilled ? 'Over the edge of the paper' : 'Inside the funnel', v.spilled ? '#b3261e' : undefined);
        const cx = x0 + 128;
        const foot = y0 + h - 30;
        const tall = h - 116;
        const wide = tall / Math.sqrt(3);
        const cone2 = (f: number): [number, number] => [wide * f, foot - tall * f];
        // the glass, then the paper with what is in it
        g.strokeStyle = '#6d8b9c';
        g.lineWidth = 5;
        g.beginPath();
        const over = 1.22;
        g.moveTo(cx - wide * over - 7, foot - tall * over);
        g.lineTo(cx - 9, foot + 4);
        g.lineTo(cx - 9, foot + 26);
        g.moveTo(cx + wide * over + 7, foot - tall * over);
        g.lineTo(cx + 9, foot + 4);
        g.lineTo(cx + 9, foot + 26);
        g.stroke();
        const wedge = (f: number, colour: string) => {
          const [dx2, y] = cone2(f);
          g.fillStyle = colour;
          g.beginPath();
          g.moveTo(cx, foot);
          g.lineTo(cx - dx2, y);
          g.lineTo(cx + dx2, y);
          g.closePath();
          g.fill();
        };
        if (v.level > 0) wedge(Math.min(1.02, v.level), v.pouring ? '#c9c19c' : '#9fcfe4');
        if (v.sand > 0) wedge(0.56 * Math.cbrt(v.sand), '#c39a58');
        g.strokeStyle = '#e2d7b4';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(cx - wide, foot - tall);
        g.lineTo(cx, foot);
        g.lineTo(cx + wide, foot - tall);
        g.stroke();
        g.strokeStyle = '#b3261e';
        g.lineWidth = 4;
        g.setLineDash([12, 8]);
        g.beginPath();
        g.moveTo(cx - wide - 14, foot - tall);
        g.lineTo(cx + wide + 26, foot - tall);
        g.stroke();
        g.setLineDash([]);
        const tx = cx + wide + 36;
        const tw = x0 + w - tx - 14;
        const y = ink.lines(screen, 'edge of the paper', tx, foot - tall, tw, 25, { bold: true, colour: '#b3261e' }) + 16;
        ink.lines(screen, v.spilled ? 'Sand has run down between the paper and the glass, into the flask.' : v.through ? 'The sand is too big for the holes in the paper. The solution goes through.' : 'Keep the liquid below this line while you pour.', tx, y, tw, 25);
      } else if (v.phase === 'evaporate') {
        ink.panel(screen, x0, y0, w, h, 'In the evaporating dish');
        const bx = x0 + 22;
        const bw = w - 44;
        const by = y0 + 92;
        const X2 = (cm: number) => bx + (bw * cm) / v.start;
        g.fillStyle = '#dfe7ec';
        g.fillRect(bx, by, bw, 40);
        g.fillStyle = v.dish <= v.saturated ? '#7fb4cc' : '#a9d3e6';
        g.fillRect(bx, by, X2(v.dish) - bx, 40);
        g.fillStyle = '#b3261e';
        g.fillRect(X2(v.saturated) - 2, by - 12, 4, 64);
        ink.lines(screen, `water left: ${v.dish.toFixed(0)} cm³`, bx, by - 24, bw, 25, { bold: true });
        const y = ink.lines(screen, `saturated at about ${v.saturated.toFixed(0)} cm³`, bx, by + 74, bw, 25, { bold: true, colour: '#b3261e' });
        ink.lines(screen, v.dish <= v.saturated ? 'The water cannot hold all the salt any more. Crystals form as more water leaves.' : 'Water leaves as steam. The salt stays, in less and less water.', bx, y + 4, bw, 25);
      } else {
        ink.panel(screen, x0, y0, w, h, 'Two ways to get a solute back');
        const y = ink.lines(screen, `Salt: evaporated to dryness. All ${v.salt} g of it is back.`, x0 + 20, y0 + 74, w - 40, 25, { bold: true });
        ink.lines(screen, 'Copper(II) sulfate: crystallised instead, to keep its blue crystals. Heated to dryness it turns to a white powder.', x0 + 20, y + 8, w - 40, 25);
      }
      screen.refresh();
    };

    const set: FiltrationSet = {
      paper,
      fold,
      cone,
      flask,
      funnel,
      rod: stick,
      beaker: cup,
      wash,
      lever,
      cards: { residue: names.residue.mesh, filtrate: names.filtrate.mesh },
      copper,
      dishGrip,
      fills,
      stream,
      drip,
      squirt,
      salt,
      steam,
      flame,
      screen,
      draw,
    };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        flat.dispose();
        paperMat.dispose();
        cone.geometry.dispose();
        coneMat.dispose();
        dishGrip.geometry.dispose();
        gripMat.dispose();
        for (const f of Object.values(fills)) f.dispose();
        for (const x of [stream, drip, squirt, salt, steam, flame, names.residue, names.filtrate, screen]) x.dispose();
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
