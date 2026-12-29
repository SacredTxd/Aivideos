// The popcorn stand in front of the dome: a machine full of popcorn, and a bench on which a sheet of card becomes a box, twice
// as large as it says, so that it is easy to see. Its corners are cut out, its sides are folded up and it is filled. The screen plots what every box held.
import * as THREE from 'three';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { HOLDS, type Order, ORDERS, size, value } from '../../../stations/sims/dome/dome-popcorn.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
/** the middle of the box on the bench */
export const PLACE = { x: -0.33, z: 0.02 } as const;
/** metres on the bench for each centimetre of the card */
export const SCALE = 0.02;
const KERNELS = 130;
const RED = 0xc23a3a;
const CREAM = 0xfaf1dc;

export interface BoxView {
  order: Order;
  x: number;
  /** 0 flat to 1 folded */
  fold: number;
  /** 0 empty to 1 full */
  full: number;
  made: { x: number; v: number }[];
  /** the curve is shown once the best has been found */
  done: boolean;
}

export const paintPlot = (s: BoxView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const o = s.order;
  const most = o.card ? value(o, o.best) * 1.18 : 2000;
  const least = o.card ? 0 : 1000;
  const [x0, x1, y0, y1] = [w * 0.42, w * 0.96, h * 0.83, h * 0.16];
  const X = (x: number): number => x0 + ((x - (o.card ? 0 : o.min)) / (o.max - (o.card ? 0 : o.min))) * (x1 - x0);
  const Y = (v: number): number => y0 - ((Math.min(most, v) - least) / (most - least)) * (y0 - y1);
  write(c, o.card ? 'Volume of the box, in cm³' : 'Card needed, in cm²', (x0 + x1) / 2, h * 0.075, h * 0.085, { align: 'center' });
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(x0, y1);
  c.lineTo(x0, y0);
  c.lineTo(x1, y0);
  c.stroke();
  for (let v = least; v <= most; v += o.card ? (most > 3000 ? 1000 : 500) : 250) write(c, String(v), x0 - 7, Y(v), h * 0.065, { align: 'right' });
  for (let x = o.card ? 0 : 10; x <= o.max; x += o.card ? 2 : 5) {
    c.fillStyle = INK;
    c.fillRect(X(x) - 1, y0, 2, 5);
    write(c, String(x), X(x), y0 + h * 0.055, h * 0.062, { align: 'center' });
  }
  write(c, o.card ? 'x, the side of the squares cut out, in cm' : 'x, the side of the base, in cm', (x0 + x1) / 2, h * 0.955, h * 0.068, { align: 'center', bold: false });
  if (s.done) {
    c.strokeStyle = '#7aa7e0';
    c.lineWidth = 3;
    c.beginPath();
    for (let x = o.min; x <= o.max + 1e-6; x += o.step / 4) c.lineTo(X(x), Y(value(o, x)));
    c.stroke();
    // the tangent at the best place is level
    c.strokeStyle = '#1c8a5a';
    c.beginPath();
    c.moveTo(X(o.best) - w * 0.07, Y(value(o, o.best)));
    c.lineTo(X(o.best) + w * 0.07, Y(value(o, o.best)));
    c.stroke();
    write(c, 'dV/dx = 0'.replace('V', o.card ? 'V' : 'A'), X(o.best) + w * 0.075, Y(value(o, o.best)) + (o.card ? -1 : 1) * h * 0.045, h * 0.07, { colour: '#1c8a5a' });
  }
  for (const m of s.made) ball(c, X(m.x), Y(m.v), h * 0.024, m.x === o.best ? '#1c8a5a' : '#2f7fd8');
  /* the plan of the card */
  const card = o.card;
  const [a, b] = card ?? [s.x + 2 * (HOLDS / (s.x * s.x)), s.x + 2 * (HOLDS / (s.x * s.x))];
  const cut = card ? s.x : HOLDS / (s.x * s.x);
  const k = Math.min((w * 0.28) / a, (h * 0.66) / b);
  const [cx, cy] = [w * 0.17, h * 0.52];
  write(c, card ? `${a} cm by ${b} cm` : `holds ${HOLDS} cm³`, cx, h * 0.075, h * 0.078, { align: 'center' });
  c.fillStyle = '#f6dada';
  const [l, t] = [cx - (a * k) / 2, cy - (b * k) / 2];
  c.fillRect(l + cut * k, t, (a - 2 * cut) * k, b * k);
  c.fillRect(l, t + cut * k, a * k, (b - 2 * cut) * k);
  c.strokeStyle = '#c23a3a';
  c.lineWidth = 2.5;
  c.beginPath();
  const p = [[cut, 0], [a - cut, 0], [a - cut, cut], [a, cut], [a, b - cut], [a - cut, b - cut], [a - cut, b], [cut, b], [cut, b - cut], [0, b - cut], [0, cut], [cut, cut]];
  p.forEach(([u, v], i) => (i ? c.lineTo(l + u * k, t + v * k) : c.moveTo(l + u * k, t + v * k)));
  c.closePath();
  c.stroke();
  c.setLineDash([5, 4]);
  c.lineWidth = 1.5;
  c.strokeRect(l + cut * k, t + cut * k, (a - 2 * cut) * k, (b - 2 * cut) * k);
  c.setLineDash([]);
  write(c, `x = ${s.x}`, cx, h * 0.94, h * 0.08, { align: 'center', colour: '#a52c2c' });
};

export type PopcornRig = BenchRig & { pose(s: BoxView): void; above(high: number): THREE.Vector3 };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const R = rng(2027);
  const unit = (colour: number): Piece[] => [[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), colour]];
  const kernel = (i: number): Piece[] =>
    [0, 1, 2].map((k): Piece => [new THREE.IcosahedronGeometry(0.015 + R() * 0.007, 0).translate((R() - 0.5) * 0.024, (R() - 0.5) * 0.016, (R() - 0.5) * 0.024), k || i % 4 ? 0xfff6dc : 0xf2c14e]);
  const idle: BoxView = { order: ORDERS[0], x: ORDERS[0].from, fold: 0, full: 0, made: [], done: false };
  const b = buildBench(kit, {
    name: 'dome-popcorn',
    width: 1.7,
    depth: 0.76,
    top: TOP,
    colour: RED,
    board: { high: 2.36, colour: 0x5a1f28, title: 'The popcorn box' },
    parts: {
      base: unit(CREAM),
      // the four walls, each hinged at the edge of the base
      left: unit(RED),
      right: unit(RED),
      back: unit(CREAM),
      front: unit(CREAM),
      heap: [[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 0xf6e2ae]],
      ...Object.fromEntries(Array.from({ length: KERNELS }, (_, i) => [`k${i}`, kernel(i)])),
    },
    screen: { x: 0, y: 1.98, w: 1.6, h: 0.56, idle: paintPlot(idle) },
    shot: { position: [0, 1.86, 3.05], target: [0, 1.58, -0.1], fov: 38 },
  });
  // the popcorn machine: a glass case with a kettle over a heap, on the right of the bench
  const [mx, mz] = [0.6, -0.08];
  kit.paint.box(0.36, 0.05, 0.36, mx, TOP + 0.025, mz, RED);
  kit.paint.box(0.38, 0.07, 0.38, mx, TOP + 0.57, mz, RED);
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.steel.box(0.014, 0.49, 0.014, mx + x * 0.165, TOP + 0.295, mz + z * 0.165, 0xd2a245);
  kit.steel.cyl(0.065, 0.055, 0.08, mx, TOP + 0.36, mz, 0xb9c0c8, 18);
  kit.steel.cyl(0.006, 0.006, 0.1, mx, TOP + 0.44, mz, 0xb9c0c8, 6);
  for (let i = 0; i < 170; i++) {
    const [u, v] = [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3];
    const y = 0.06 + (0.15 - 2.6 * (u * u + v * v)) * (0.5 + 0.5 * R());
    kit.paint.add(new THREE.IcosahedronGeometry(0.017 + R() * 0.007, 0).translate(mx + u, TOP + Math.max(0.065, y), mz + v), i % 5 ? 0xfff6dc : 0xf2c14e);
  }
  plate(kit, 'POPCORN', mx, TOP + 0.57, mz + 0.19, 0.34, 0.06, '#fff4d8', { px: 640 });

  const rig = b.rig as PopcornRig;
  const spots = Array.from({ length: KERNELS }, () => [R() - 0.5, R(), R() - 0.5, R() * 6]);
  const TH = 0.002;
  rig.pose = (s) => {
    const [w, d, h] = size(s.order, s.x).map((v) => v * SCALE);
    const { x, z } = PLACE;
    const y = TOP + 0.002;
    // (the box of the last order is not cut from one card, so its walls stand from the start)
    const a = (Math.PI / 2) * (s.order.card ? s.fold : 1);
    rig.works.at('base', x, y, z, 0, 0, 0, w, TH, d);
    // a wall stands along y and is turned down flat round its lower edge when the box is not folded
    rig.works.at('left', x - w / 2, y, z, 0, 0, Math.PI / 2 - a, TH, h, d);
    rig.works.at('right', x + w / 2, y, z, 0, 0, a - Math.PI / 2, TH, h, d);
    rig.works.at('back', x, y, z - d / 2, a - Math.PI / 2, 0, 0, w, h, TH);
    rig.works.at('front', x, y, z + d / 2, Math.PI / 2 - a, 0, 0, w, h, TH);
    const level = h * 0.93 * s.full;
    if (s.full < 0.01) rig.works.hide('heap');
    else rig.works.at('heap', x, y + 0.002, z, 0, 0, 0, w * 0.985, level, d * 0.985);
    spots.forEach(([u, t, v, turn], i) => {
      if (s.full < 0.01) return rig.works.hide(`k${i}`);
      // while it fills, every third one is still on its way down
      const fall = s.full < 0.99 && i % 3 === 0 ? ((t + s.full * 5) % 1) * 0.45 : 0;
      rig.works.at(`k${i}`, x + u * Math.max(0.01, w - 0.06), y + level + 0.004 + t * 0.012 + fall, z + v * Math.max(0.01, d - 0.06), turn, turn * 2, 0);
    });
    rig.draw(paintPlot(s));
  };
  rig.above = (high) => rig.toWorld(new THREE.Vector3(PLACE.x, TOP + high + 0.09, PLACE.z));
  rig.pose(idle);
  return b.exhibit();
}
