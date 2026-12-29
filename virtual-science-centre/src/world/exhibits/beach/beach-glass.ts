// The singing glass: a loudspeaker and a wine glass behind a clear guard, and a screen that shows the rim from above and
// how far it shakes at every frequency. The game Shatter the glass is played here too, with a second glass beside the first.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { FREQ, LIMIT, type Curve } from '../../../stations/sims/beach/beach-glass.model';
import { ball, type BenchRig, buildBench, INK, type Paint, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
const FOOT = TOP + 0.05;
/** where a glass stands: alone, or two side by side */
export const PLACE = { one: 0.2, left: 0.02, right: 0.4, z: 0.02 } as const;
export const RIM = FOOT + 0.335;
const RADIUS = 0.082;
const SHARDS = 30;
const COLOURS: Record<Curve, string> = { free: '#1d5fd0', cloth: '#c2571a', water: '#14808f', both: '#7a4bb0' };

export interface GlassState {
  /** where along the bench; null for no glass */
  x: number | null;
  /** how far the rim shakes, against the most it can bend */
  shake: number;
  broken: boolean;
  water: boolean;
  cloth: boolean;
}
export interface GlassView {
  glasses: [GlassState, GlassState?];
  time: number;
  /** how far the cone moves, 0 to 1 */
  cone: number;
}
export interface GraphView {
  marks: Record<Curve, (number | null)[]>;
  f: number;
  /** now, in millimetres, and null while the speaker is off */
  amp: number | null;
  shake: number;
  time: number;
  loud: number;
}

/** how the shaking is seen: slowed down, as under a flashing lamp */
const beat = (time: number): number => Math.sin(time * 9);

function rim(c: CanvasRenderingContext2D, x: number, y: number, r: number, shake: number, time: number): void {
  const e = Math.min(1.1, shake) * 0.22 * beat(time);
  c.setLineDash([5, 5]);
  c.lineWidth = 2;
  c.strokeStyle = '#8a93a3';
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 5;
  c.strokeStyle = '#2f8fc0';
  c.beginPath();
  c.ellipse(x, y, r * (1 + e), r * (1 - e), 0, 0, 7);
  c.stroke();
}

export const paintGraph = (v: GraphView): Paint => (c, w, h) => {
  sheet(c, w, h);
  write(c, 'The rim from above', w * 0.145, h * 0.08, h * 0.082, { align: 'center', max: w * 0.27 });
  rim(c, w * 0.145, h * 0.5, h * 0.27, v.shake, v.time);
  write(c, 'drawn 8 times too large', w * 0.145, h * 0.93, h * 0.066, { align: 'center', bold: false, max: w * 0.27 });
  const [x0, x1, y0, y1] = [w * 0.37, w * 0.97, h * 0.86, h * 0.16];
  const most = 1.1;
  const X = (f: number): number => x0 + ((f - FREQ.min) / (FREQ.max - FREQ.min)) * (x1 - x0);
  const Y = (a: number): number => y0 - (Math.min(most, a) / most) * (y0 - y1);
  write(c, 'How far the rim shakes, in mm', (x0 + x1) / 2, h * 0.08, h * 0.082, { align: 'center', max: x1 - x0 });
  c.strokeStyle = '#c62f2f';
  c.lineWidth = 2;
  c.setLineDash([7, 5]);
  c.beginPath();
  c.moveTo(x0, Y(LIMIT));
  c.lineTo(x1, Y(LIMIT));
  c.stroke();
  c.setLineDash([]);
  write(c, 'it breaks', x0 + 8, Y(LIMIT) + h * 0.05, h * 0.066, { colour: '#c62f2f' });
  c.strokeStyle = INK;
  c.beginPath();
  c.moveTo(x0, y1 - h * 0.02);
  c.lineTo(x0, y0);
  c.lineTo(x1, y0);
  c.stroke();
  for (const a of [0, 0.5, 1]) write(c, a.toFixed(1), x0 - 6, Y(a), h * 0.066, { align: 'right' });
  for (let f: number = FREQ.min; f <= FREQ.max; f += 40) write(c, `${f}${f === FREQ.max ? ' Hz' : ''}`, X(f) - (f === FREQ.max ? w * 0.035 : 0), h * 0.935, h * 0.062, { align: 'center' });
  // the curves are what was measured at 90 dB, drawn as loud as the speaker is now
  const k = 10 ** ((v.loud - 90) / 20);
  for (const id of Object.keys(v.marks) as Curve[]) {
    const list = v.marks[id];
    c.strokeStyle = c.fillStyle = COLOURS[id];
    c.lineWidth = 3;
    c.beginPath();
    let pen = false;
    list.forEach((a, i) => {
      if (a === null) return void (pen = false);
      const [x, y] = [X(FREQ.min + i * FREQ.step), Y(a * k)];
      if (pen) c.lineTo(x, y);
      else c.moveTo(x, y);
      pen = true;
    });
    c.stroke();
    list.forEach((a, i) => a !== null && c.fillRect(X(FREQ.min + i * FREQ.step) - 2.5, Y(a * k) - 2.5, 5, 5));
  }
  if (v.amp !== null) ball(c, X(v.f), Y(v.amp), h * 0.03, '#ffc21a');
};
/** what the screen shows in the game: the rims of the glasses */
export const paintRims = (v: GlassView, names: string[]): Paint => (c, w, h) => {
  sheet(c, w, h);
  const list = v.glasses.filter((g): g is GlassState => !!g && g.x !== null);
  list.forEach((g, i) => {
    const x = (w * (i + 1)) / (list.length + 1);
    if (g.broken) write(c, 'broken', x, h * 0.5, h * 0.14, { align: 'center', colour: '#c62f2f' });
    else rim(c, x, h * 0.52, h * 0.27, g.shake, v.time);
    write(c, names[i] ?? '', x, h * 0.09, h * 0.1, { align: 'center' });
  });
};

export type GlassRig = BenchRig & {
  pose(v: GlassView): void;
  /** the glass at x flies apart; step() moves the pieces */
  smash(x: number, water: boolean): void;
  sweep(): void;
  step(dt: number): void;
  /** the top of a glass, in the world */
  above(x: number): THREE.Vector3;
};

const lathe = (points: [number, number][]): THREE.BufferGeometry => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 36);
/** the bowl's outside from the stem up: radius and height over the glass's foot */
const BOWL: [number, number][] = [[0.008, 0.15], [0.035, 0.158], [0.062, 0.178], [0.08, 0.21], [0.086, 0.245], [0.085, 0.285], [RADIUS, 0.335]];

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const wall = (): Piece[] => [[lathe(BOWL), 0xd6ecf6], [lathe(BOWL.map(([r, y]): [number, number] => [Math.max(0.004, r - 0.003), y + 0.002])), 0xeaf6fb]];
  const stem = (): Piece[] => [[lathe([[0.052, 0], [0.052, 0.004], [0.014, 0.012], [0.007, 0.03], [0.007, 0.13], [0.012, 0.152]]), 0xc8e2ee]];
  const water = (): Piece[] => [[lathe([[0.004, 0.156], [0.031, 0.163], [0.058, 0.182], [0.075, 0.212], [0.081, 0.245], [0.001, 0.245]]), 0x4aa3d8]];
  const R = rng(77);
  const shards: Record<string, Piece[]> = {};
  for (let i = 0; i < SHARDS; i++) {
    const g = new THREE.BufferGeometry();
    const s = 0.016 + R() * 0.02;
    const p = [0, s, 0, -s * (0.5 + R() * 0.5), -s * R(), 0.003, s * (0.4 + R() * 0.6), -s * (0.3 + R() * 0.7), 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    shards[`s${i}`] = [[g, i % 3 ? 0xc4e4f2 : 0xffffff]];
  }
  const idle: GraphView = { marks: { free: [], cloth: [], water: [], both: [] }, f: FREQ.from, amp: null, shake: 0, time: 0, loud: 90 };
  const b = buildBench(kit, {
    name: 'beach-glass',
    width: 1.5,
    depth: 0.66,
    top: TOP,
    colour: 0x2f8fc0,
    board: { high: 2.36, colour: 0x1d3d5c, title: 'The singing glass' },
    parts: {
      stand0: [[new THREE.CylinderGeometry(0.07, 0.075, 0.028, 24).translate(0, -0.014, 0), 0x9aa3aa]],
      stand1: [[new THREE.CylinderGeometry(0.07, 0.075, 0.028, 24).translate(0, -0.014, 0), 0x9aa3aa]],
      cone: [[lathe([[0.004, 0], [0.03, 0.004], [0.034, 0.002], [0.085, 0.045], [0.098, 0.043]]).rotateZ(-Math.PI / 2), 0x3a4048]],
      cloth0: [[new THREE.BoxGeometry(0.05, 0.07, 0.008).translate(0, -0.024, 0.0), 0xc2571a], [new THREE.BoxGeometry(0.05, 0.008, 0.03).translate(0, 0.012, -0.011), 0xc2571a]],
      ...shards,
    },
    glass: { stem0: stem(), bowl0: wall(), stem1: stem(), bowl1: wall(), water0: water(), water1: water() },
    screen: { x: 0, y: 1.98, w: 1.4, h: 0.54, idle: paintGraph(idle) },
    shot: { position: [0, 1.72, 2.85], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the loudspeaker, which faces the glass, the tray for the pieces, and the clear guard
  const sx = -0.52;
  kit.paint.box(0.2, 0.34, 0.26, sx, TOP + 0.17, PLACE.z, 0x2b2f36);
  kit.paint.add(new THREE.TorusGeometry(0.1, 0.008, 8, 28).rotateY(Math.PI / 2).translate(sx + 0.101, TOP + 0.18, PLACE.z), 0xb9c0c8);
  kit.paint.box(0.86, 0.022, 0.46, 0.21, TOP + 0.011, 0.02, 0x3d4a57);
  for (const x of [-0.2, 0.62]) for (const z of [-0.19, 0.23]) kit.steel.cyl(0.008, 0.008, 0.56, x, TOP + 0.02, z, 0xc2c9cf, 8);
  for (const z of [-0.19, 0.23]) kit.steel.box(0.83, 0.012, 0.012, 0.21, TOP + 0.58, z, 0xc2c9cf);
  // boards to stand on, so that the bench does not sink into the sand
  for (let i = 0; i < 9; i++) kit.timber.box(1.9, 0.05, 0.235, 0, -0.005, -0.42 + i * 0.245, new THREE.Color(0xb08a60).multiplyScalar(0.86 + R() * 0.26));

  const rig = b.rig as GlassRig;
  const g = rig.glass!;
  const fly = Array.from({ length: SHARDS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3(), w: new THREE.Vector3(), on: false }));
  let falling = false;
  rig.pose = (v) => {
    for (const i of [0, 1] as const) {
      const s = v.glasses[i];
      const [stemId, bowlId, waterId] = [`stem${i}`, `bowl${i}`, `water${i}`];
      const x = s?.x ?? null;
      if (!s || x === null) {
        for (const id of [stemId, bowlId, waterId]) g.hide(id);
        rig.works.hide(`stand${i}`);
        if (!i) rig.works.hide('cloth0');
        continue;
      }
      g.at(stemId, x, FOOT, PLACE.z);
      rig.works.at(`stand${i}`, x, FOOT, PLACE.z);
      if (s.broken) {
        g.hide(bowlId);
        g.hide(waterId);
      } else {
        // the wall goes out along x while it comes in along z, most of all at the rim
        const e = Math.min(1.1, s.shake) * 0.16 * beat(v.time);
        const bend = (p: THREE.Vector3): void => {
          const k = e * Math.min(1, Math.max(0, (p.y - 0.15) / 0.185)) ** 1.5;
          p.set(p.x * (1 + k) + x, p.y + FOOT, p.z * (1 - k) + PLACE.z);
        };
        g.bend(bowlId, bend);
        if (s.water) g.bend(waterId, bend);
        else g.hide(waterId);
      }
      if (!i) {
        if (s.cloth && !s.broken) rig.works.at('cloth0', x, RIM, PLACE.z + RADIUS + 0.004);
        else rig.works.hide('cloth0');
      }
    }
    rig.works.at('cone', sx + 0.104 + 0.008 * v.cone * beat(v.time), TOP + 0.18, PLACE.z);
  };
  rig.smash = (x, wet) => {
    fly.forEach((s, i) => {
      const a = (i / SHARDS) * Math.PI * 2 * 3.1;
      const y = 0.16 + ((i * 7) % SHARDS) / SHARDS * 0.17;
      s.p.set(x + Math.cos(a) * RADIUS * 0.9, FOOT + y, PLACE.z + Math.sin(a) * RADIUS * 0.9);
      s.v.set(Math.cos(a) * (0.35 + 0.35 * R()), 0.5 + R() * 0.8, Math.sin(a) * (0.3 + 0.3 * R()));
      s.a.set(R() * 6, R() * 6, R() * 6);
      s.w.set(R() * 14 - 7, R() * 14 - 7, R() * 14 - 7);
      s.on = true;
      rig.works.tint(`s${i}`, wet && i % 2 ? 0x7cc0ea : 0xffffff);
    });
    falling = true;
  };
  rig.sweep = () => {
    falling = false;
    fly.forEach((s, i) => {
      s.on = false;
      rig.works.hide(`s${i}`);
    });
  };
  rig.step = (dt) => {
    if (!falling) return;
    let moving = false;
    fly.forEach((s, i) => {
      const floor = TOP + 0.026 + (i % 5) * 0.003;
      if (s.p.y > floor || s.v.y > 0) {
        s.v.y -= 9.8 * dt;
        s.p.addScaledVector(s.v, dt);
        s.a.addScaledVector(s.w, dt);
        // the guard keeps the pieces in
        for (const [k, lo, hi] of [['x', -0.17, 0.59], ['z', -0.16, 0.2]] as const)
          if (s.p[k] < lo || s.p[k] > hi) {
            s.p[k] = Math.min(hi, Math.max(lo, s.p[k]));
            s.v[k] *= -0.3;
          }
        if (s.p.y <= floor && s.v.y < 0) {
          s.p.y = floor;
          s.v.set(0, 0, 0);
          s.a.set(-Math.PI / 2 + 0.1, 0, s.a.z);
        }
        moving = true;
      }
      rig.works.at(`s${i}`, s.p.x, s.p.y, s.p.z, s.a.x, s.a.y, s.a.z);
    });
    if (!moving) falling = false;
  };
  rig.above = (x) => rig.toWorld(new THREE.Vector3(x, RIM + 0.06, PLACE.z));
  rig.sweep();
  rig.pose({ glasses: [{ x: PLACE.one, shake: 0, broken: false, water: false, cloth: false }], time: 0, cone: 0 });
  return b.exhibit();
}
