// The separating funnel's bench: a retort stand with its ring, a stoppered separating funnel of oil and water in a
// wooden rest, and two beakers. It stands on an island bench of the laboratory, at a little over twice life size.
// While nobody works at it, the set stands ready as two meshes; the parts the student handles are made when the
// experiment starts and freed when it stops.
import * as THREE from 'three';
import { place } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import {
  BEAKER,
  BENCH,
  BenchScreen,
  Fill,
  SEPARATOR,
  Specks,
  Stream,
  type Shape,
  Ware,
  beaker,
  clampArm,
  glassStopper,
  glassy,
  ink,
  intoBatch,
  joined,
  lathe,
  levelOf,
  moved,
  poured,
  retortStand,
  separatingFunnel,
  tapKey,
} from '../../chem/glassware';
import type { ExhibitKit } from '../../hall';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = -0.18;
const TAP = BENCH + 0.35;
/** how high 100 cm³ stands in the funnel, above the tap */
export const FULL = 0.3;
/** height of the liquid for a volume in cm³ */
export const heightOf = (cm: number): number => levelOf(SEPARATOR, cm / 100, FULL);

/** Where things stand, in the exhibit's own space. */
export const SET = {
  funnel: { home: V(-0.78, BENCH + 0.2, 0), ring: V(X, TAP, 0), pour: V(0.13, BENCH + 0.46, 0) },
  rim: SEPARATOR.top,
  stopper: { off: V(0.12, BENCH + 0.036, 0.16) },
  first: { home: V(0.2, BENCH, 0.06), under: V(X, BENCH, 0), done: V(X - 0.2, BENCH, 0.14) },
  second: V(0.6, BENCH, 0),
  /** the panel on the screen: left, top, right and bottom, in metres */
  panel: { x0: 0.18, y0: BENCH + 0.905, x1: 1.05, y1: BENCH + 0.45 },
} as const;

export interface FunnelView {
  water: number;
  oil: number;
  tap: number;
  settled: boolean;
  step: 'wait' | 'run' | 'near' | 'oil' | 'shut' | 'done';
}

export interface FunnelSet {
  funnel: THREE.Group;
  key: THREE.Group;
  stopper: THREE.Group;
  first: THREE.Group;
  second: THREE.Group;
  fills: { water: Fill; oil: Fill; firstWater: Fill; firstOil: Fill; second: Fill };
  /** drops of oil and of water while the mixture settles */
  drops: Specks;
  stream: Stream;
  pouring: Stream;
  screen: BenchScreen;
  draw(v: FunnelView): void;
}

export interface FunnelRig {
  root: THREE.Object3D;
  begin(): FunnelSet;
  end(): void;
}

export const WATER = 0x5aa6c8;
export const OIL = 0xd99a14;

export function build(kit: ExhibitKit): Exhibit<FunnelRig> {
  const object = new THREE.Group();
  const ware = new Ware();
  const S = SET;

  /* ---- what never moves goes into the laboratory's batches ---- */
  const poleX = X + 0.2;
  intoBatch(kit.paint, moved(retortStand(0.72, 0.3, 0.2), poleX - 0.06, BENCH, -0.12));
  intoBatch(kit.steel, clampArm([poleX - 0.06, TAP + 0.15, -0.12], [X, TAP + 0.15, 0], 0.074));
  // the wooden rest the funnel waits in: two sides and a top with a hole for the stem
  const r = S.funnel.home;
  for (const s of [-1, 1]) kit.timber.add(place(new THREE.BoxGeometry(0.02, 0.24, 0.16), r.x + s * 0.09, BENCH + 0.12, r.z), 0x8a5f36);
  kit.timber.add(place(new THREE.BoxGeometry(0.24, 0.02, 0.16), r.x, BENCH + 0.25, r.z - 0.05), 0xa9794a);

  /* ---- the set as it stands ready: two meshes ---- */
  const layer = (from: number, to: number, colour: number, alpha: number): Shape => {
    const pts: [number, number][] = [[0, from]];
    for (let i = 0; i <= 8; i++) {
      const y = from + ((to - from) * i) / 8;
      pts.push([SEPARATOR.radius(y), y]);
    }
    pts.push([0, to]);
    return { clear: [glassy(lathe(pts, 22), colour, alpha)] };
  };
  const idle = ware.idle([
    moved(joined(separatingFunnel(), tapKey(), layer(SEPARATOR.floor, heightOf(60), WATER, 0.55), layer(heightOf(60), FULL, OIL, 0.72), moved(glassStopper(), 0, SEPARATOR.top, 0)), S.funnel.ring.x, S.funnel.ring.y, S.funnel.ring.z),
    moved(beaker(), S.first.under.x, S.first.under.y, S.first.under.z),
    moved(joined(beaker(), poured(BEAKER, 0.05, OIL, 0.6)), S.second.x, S.second.y, S.second.z),
  ]);
  object.add(idle);

  /* ---- an experiment ---- */
  let live: { group: THREE.Group; set: FunnelSet; free: () => void } | null = null;

  const begin = (): FunnelSet => {
    end();
    const group = new THREE.Group();
    const part = (w: Shape, to: THREE.Object3D = group): THREE.Group => {
      const g = ware.part(w);
      to.add(g);
      return g;
    };
    const funnel = part(separatingFunnel());
    const key = part(tapKey(), funnel);
    const bung = part(glassStopper());
    const first = part(beaker());
    const second = part(beaker());
    const fills = {
      water: new Fill(SEPARATOR, WATER, 0.6),
      oil: new Fill(SEPARATOR, OIL, 0.78),
      firstWater: new Fill(BEAKER, WATER, 0.6),
      firstOil: new Fill(BEAKER, OIL, 0.8),
      second: new Fill(BEAKER, OIL, 0.78),
    };
    const drops = new Specks(70, 0xffffff, 0.95);
    funnel.add(fills.water.mesh, fills.oil.mesh, drops.mesh);
    first.add(fills.firstWater.mesh, fills.firstOil.mesh);
    second.add(fills.second.mesh);
    const stream = new Stream(WATER, 0.85);
    const pouring = new Stream(OIL, 0.9);
    const screen = new BenchScreen();
    group.add(stream.mesh, pouring.mesh, screen.object);

    let shown = '';
    const draw = (v: FunnelView): void => {
      const edge = heightOf(v.water);
      const top = heightOf(v.water + v.oil);
      const text = `${v.step} ${v.settled} ${v.tap.toFixed(2)} ${edge.toFixed(4)} ${top.toFixed(3)}`;
      if (text === shown) return;
      shown = text;
      const g = screen.g;
      ink.clear(screen);
      const P = S.panel;
      const [x0, y0] = [screen.col(P.x0), screen.row(P.y0)];
      const [w, h] = [screen.col(P.x1) - x0, screen.row(P.y1) - y0];
      if (v.step === 'done') {
        ink.panel(screen, x0, y0, w, h, 'Two liquids, apart');
        let y = ink.lines(screen, 'Water: 1.00 g/cm³', x0 + 20, y0 + 76, w - 40, 27, { bold: true, colour: '#1f56a8' });
        y = ink.lines(screen, 'denser, so it was the lower layer', x0 + 20, y, w - 40, 25);
        y = ink.lines(screen, 'Oil: 0.92 g/cm³', x0 + 20, y + 12, w - 40, 27, { bold: true, colour: '#8a5a00' });
        ink.lines(screen, 'less dense, so it floated on top', x0 + 20, y, w - 40, 25);
        screen.refresh();
        return;
      }
      ink.panel(screen, x0, y0, w, h, 'Close-up of the tap', v.step === 'oil' ? '#b3261e' : undefined);
      /* the bottom of the funnel, half as large again as it stands there */
      const cx = x0 + 128;
      const tapY = y0 + h - 58;
      const k = 900;
      const Y = (m: number) => tapY - m * k;
      const roof = (tapY - y0 - 50) / k;
      g.save();
      g.beginPath();
      g.rect(x0 + 8, y0 + 46, 240, h - 54);
      g.clip();
      const shape = (a: number, b: number) => {
        g.beginPath();
        for (let i = 0; i <= 16; i++) {
          const m = a + ((b - a) * i) / 16;
          g.lineTo(cx - SEPARATOR.radius(m) * k, Y(m));
        }
        for (let i = 16; i >= 0; i--) {
          const m = a + ((b - a) * i) / 16;
          g.lineTo(cx + SEPARATOR.radius(m) * k, Y(m));
        }
        g.closePath();
      };
      const low = SEPARATOR.floor;
      if (!v.settled) {
        shape(low, Math.min(roof, top));
        g.fillStyle = '#d8c98f';
        g.fill();
      } else {
        if (v.oil > 0) {
          shape(Math.min(roof, Math.max(low, edge)), Math.min(roof, top));
          g.fillStyle = '#e2ad3c';
          g.fill();
        }
        if (edge > low) {
          shape(low, Math.min(roof, edge));
          g.fillStyle = '#8cc6df';
          g.fill();
        }
      }
      // the passage through the tap, and the stem
      const through = v.tap > 0;
      const wet = v.settled && v.water <= 0 && v.oil > 0 && v.step === 'oil' ? '#e2ad3c' : '#8cc6df';
      if (through) {
        g.fillStyle = wet;
        g.fillRect(cx - 5, tapY - low * k - 1, 10, h);
      }
      g.strokeStyle = '#14213a';
      g.lineWidth = 4;
      g.beginPath();
      for (const s of [-1, 1]) {
        for (let i = 0; i <= 16; i++) {
          const m = low + ((roof - low) * i) / 16;
          g[i ? 'lineTo' : 'moveTo'](cx + s * (SEPARATOR.radius(m) * k + 2), Y(m));
        }
        g.moveTo(cx + s * 13, tapY + low * k);
        g.lineTo(cx + s * 13, tapY + 80);
      }
      g.stroke();
      g.fillStyle = '#e9eef1';
      g.beginPath();
      g.arc(cx, tapY, low * k, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.save();
      g.translate(cx, tapY);
      g.rotate(-(v.tap * Math.PI) / 2);
      g.fillStyle = through ? wet : '#9aa7b3';
      g.fillRect(-low * k + 2, -5, low * k * 2 - 4, 10);
      g.restore();
      g.restore();
      if (v.settled && edge < roof && edge > low) {
        g.strokeStyle = '#b3261e';
        g.lineWidth = 3;
        g.setLineDash([8, 6]);
        g.beginPath();
        g.moveTo(cx - 80, Y(edge));
        g.lineTo(cx + 112, Y(edge));
        g.stroke();
        g.setLineDash([]);
      }
      const tx = x0 + 252;
      const tw = w - 266;
      const say = {
        wait: 'Oil and water are still mixed. Oil drops rise and water drops sink.',
        run: 'Water runs out first. The boundary comes down.',
        near: 'The boundary is close. Turn the tap down.',
        oil: v.tap > 0 ? 'Oil is running into the water.' : 'Oil has run into the water.',
        shut: 'Shut. Only a little water is left under the oil.',
      }[v.step];
      const y = ink.lines(screen, !v.settled ? 'one cloudy mixture' : v.water <= 0 ? 'no water left' : `water: ${v.water.toFixed(v.water < 9.95 ? 1 : 0)} cm³`, tx, y0 + 74, tw, 25, { bold: true, colour: '#b3261e' });
      ink.lines(screen, say, tx, y + 10, tw, 25);
      screen.refresh();
    };

    const set: FunnelSet = { funnel, key, stopper: bung, first, second, fills, drops, stream, pouring, screen, draw };
    idle.visible = false;
    object.add(group);
    live = {
      group,
      set,
      free() {
        for (const x of [...Object.values(fills), drops, stream, pouring, screen]) x.dispose();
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
