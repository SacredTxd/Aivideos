// A bottle of cola with a pressure gauge on its cap, and three things to drop into it: a smooth marble, ice and salt.
// The screen shows how much gas is still dissolved, and the balance between the gas in the drink and the gas over it.
import * as THREE from 'three';
import { roundedBox } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { CO2, holds, sealedPressure, TEMP, type Thing, THINGS, WATCH } from '../../../stations/sims/fair/fair-fizz.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
export const BOTTLE = { x: -0.08, z: -0.02, r: 0.13, body: 0.36, neck: 0.075, high: 0.47, level: 0.36 } as const;
export const WHEEL = { x: -0.56, y: 1.03, z: 0.24, r: 0.085 } as const;
export const CAP = { rest: [BOTTLE.x, TOP + BOTTLE.high + 0.02, BOTTLE.z], goal: [-0.47, TOP + 0.56, -0.12] } as const;
const above: [number, number, number] = [BOTTLE.x, TOP + BOTTLE.high + 0.1, BOTTLE.z];
export const DROPS = {
  marble: { rest: [0.26, TOP + 0.055, 0.16] as [number, number, number], goal: above },
  ice: { rest: [0.44, TOP + 0.065, 0.16] as [number, number, number], goal: above },
  salt: { rest: [0.63, TOP + 0.05, 0.16] as [number, number, number], goal: above },
} as const;
export type Dropped = keyof typeof DROPS;
export const CURVE: Record<Thing, string> = { none: '#6b7280', marble: '#2f7fd8', ice: '#12a3a8', salt: '#d9482f' };
const CALLED: Record<Thing, string> = { none: 'only opened', marble: 'marble', ice: 'ice', salt: 'salt' };

export interface FizzView {
  opened: boolean;
  thing: Thing;
  clock: number;
  dissolved: number;
  t: number;
  pressure: number;
  limit: number;
  rate: number;
  curves: Partial<Record<Thing, number[]>>;
  time: number;
}
export const SEALED: FizzView = { opened: false, thing: 'none', clock: 0, dissolved: CO2.start, t: TEMP.room, pressure: sealedPressure(TEMP.room), limit: holds(TEMP.room), rate: 0, curves: {}, time: 0 };

const NOTCH = [[0, 0.62], [0.08, 0.6], [0.14, 0.66], [0.2, 0.58], [0.26, 0.6], [0.31, 0.78], [0.35, 0.8], [0.4, 0.59], [0.5, 0.63], [0.58, 0.6], [0.62, 0.74], [0.655, 0.76], [0.7, 0.6], [0.8, 0.64], [0.88, 0.57], [1, 0.62]] as const;

export const paintFizz = (s: FizzView): Paint => (c, w, h) => {
  sheet(c, w, h);
  /* how much is still dissolved */
  const [x0, x1, y0, y1] = [w * 0.05, w * 0.53, h * 0.17, h * 0.86];
  const X = (t: number): number => x0 + (t / WATCH) * (x1 - x0) * 0.8;
  const Y = (g: number): number => y1 - (g / 7) * (y1 - y0);
  write(c, 'CO₂ dissolved, in g for each litre', x0 - w * 0.035, h * 0.075, h * 0.078, { max: w * 0.52 });
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x0, y1);
  c.lineTo(x1, y1);
  c.stroke();
  for (const g of [0, 2, 4, 6]) write(c, `${g}`, x0 - w * 0.008, Y(g), h * 0.062, { align: 'right' });
  write(c, 'time', X(WATCH), y1 + h * 0.06, h * 0.062, { align: 'right' });
  const line = Y(s.limit);
  c.fillStyle = 'rgba(95,174,74,0.2)';
  c.fillRect(x0, line, x1 - x0, y1 - line);
  c.strokeStyle = '#3d8a2b';
  c.setLineDash([9, 7]);
  c.beginPath();
  c.moveTo(x0, line);
  c.lineTo(x1, line);
  c.stroke();
  c.setLineDash([]);
  write(c, `can stay at ${Math.round(s.t)} °C: ${s.limit.toFixed(1)}`, x0 + w * 0.012, line + h * 0.05, h * 0.062, { colour: '#2c6a1e', max: w * 0.4 });
  for (const k of THINGS) {
    const list = s.curves[k];
    if (!list) continue;
    c.strokeStyle = CURVE[k];
    c.lineWidth = k === s.thing ? 5 : 3;
    c.beginPath();
    list.forEach((g, i) => c.lineTo(X(i / 10), Y(g)));
    c.stroke();
  }
  // the names stand at the ends of the curves, clear of each other
  const ends = THINGS.filter((k) => (s.curves[k]?.length ?? 0) > 1).map((k) => ({ k, y: Y(s.curves[k]!.at(-1)!), x: X((s.curves[k]!.length - 1) / 10) })).sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => {
    if (i) e.y = Math.max(e.y, ends[i - 1].y + h * 0.068);
    write(c, CALLED[e.k], e.x + w * 0.008, e.y, h * 0.062, { colour: CURVE[e.k], max: w * 0.12 });
  });
  if (s.opened) ball(c, X(Math.min(s.clock, WATCH)), Y(s.dissolved), h * 0.026, CURVE[s.thing]);

  /* the balance */
  const m = w * 0.775;
  write(c, 'CO₂(aq)', m - w * 0.115, h * 0.095, h * 0.092, { align: 'center' });
  write(c, 'CO₂(g)', m + w * 0.13, h * 0.095, h * 0.092, { align: 'center' });
  const arrow = (y: number, dir: 1 | -1, size: number, colour: string): void => {
    const half = w * 0.047;
    c.strokeStyle = c.fillStyle = colour;
    c.lineWidth = Math.max(2, h * 0.03 * size);
    c.beginPath();
    c.moveTo(m - dir * half, y);
    c.lineTo(m + dir * half * 0.6, y);
    c.stroke();
    const head = h * (0.022 + 0.026 * size);
    c.beginPath();
    c.moveTo(m + dir * half, y);
    c.lineTo(m + dir * (half * 0.6 - 2), y - head);
    c.lineTo(m + dir * (half * 0.6 - 2), y + head);
    c.fill();
  };
  const out = Math.min(1, s.dissolved / CO2.start);
  const back = Math.min(1, (s.limit * s.pressure) / CO2.start);
  arrow(h * 0.066, 1, out, '#d9482f');
  arrow(h * 0.128, -1, back, '#2f7fd8');
  const even = s.dissolved - s.limit * s.pressure < 0.3;
  write(c, !s.opened ? 'Balanced: as much goes back as gets out' : even ? 'Balanced again, with less gas in the drink' : 'Cap off: less goes back, so gas gets out', m, h * 0.225, h * 0.066, { align: 'center', max: w * 0.42, colour: !s.opened || even ? '#2c6a1e' : '#a8231a' });

  /* where bubbles begin: a surface in the drink, far enlarged */
  const [bx, by, bw, bh] = [w * 0.57, h * 0.3, w * 0.41, h * 0.67];
  c.save();
  c.beginPath();
  c.rect(bx, by, bw, bh);
  c.clip();
  c.fillStyle = '#e9d3bd';
  c.fillRect(bx, by, bw, bh);
  const rough = s.thing === 'ice' || s.thing === 'salt';
  const solid = s.thing !== 'none';
  if (solid) {
    c.fillStyle = s.thing === 'marble' ? '#8fb7e6' : s.thing === 'ice' ? '#d8f0f7' : '#f7f7f4';
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(bx - 4, by + bh + 4);
    if (rough) for (const [u, v] of NOTCH) c.lineTo(bx + u * bw, by + v * bh);
    else for (let i = 0; i <= 12; i++) c.lineTo(bx + (i / 12) * bw, by + bh * (0.62 + 0.12 * (i / 6 - 1) ** 2));
    c.lineTo(bx + bw + 4, by + bh + 4);
    c.closePath();
    c.fill();
    c.stroke();
  }
  const r = rng(5);
  const spots = rough ? [0.33, 0.64] : [];
  // dissolved molecules: as many as there are grams
  const n = Math.round(s.dissolved * 5);
  for (let i = 0; i < 32; i++) {
    const [u, v] = [r(), r()];
    if (i >= n) continue;
    ball(c, bx + (u * 0.96 + 0.02) * bw + 5 * Math.sin(s.time * 1.3 + i), by + (0.17 + v * (solid ? 0.36 : 0.76)) * bh + 5 * Math.cos(s.time * 1.1 + i * 2), h * 0.013, '#6b4a2c');
  }
  const lively = Math.min(1, s.rate / 0.7);
  spots.forEach((u, k) => {
    const y = by + bh * 0.72;
    for (let i = 0; i < 4; i++) {
      const q = (s.time * (0.25 + 0.75 * lively) + i / 4 + k * 0.13) % 1;
      if (lively < 0.03 && i) continue;
      const size = lively < 0.03 ? 0.03 : 0.025 + 0.075 * q;
      ball(c, bx + u * bw + 4 * Math.sin(q * 9 + k), y - (lively < 0.03 ? 0 : q ** 1.4 * bh * 0.75), size * h, 'rgba(255,255,255,0.85)');
    }
  });
  const say = s.thing === 'none' ? (s.opened ? 'Calm drink: hardly a place to begin' : 'Sealed: no bubbles') : s.thing === 'marble' ? 'Smooth glass: hardly a place to begin' : 'Rough surface: bubbles begin in the cracks';
  c.fillStyle = '#e9d3bd';
  c.fillRect(bx, by, bw, bh * 0.16);
  write(c, say, bx + bw / 2, by + bh * 0.085, h * 0.066, { align: 'center', max: bw * 0.96 });
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(bx, by, bw, bh);
};

export type FizzRig = BenchRig & { pose(s: FizzView, cap: THREE.Vector3, at: Record<Dropped, THREE.Vector3>, tip: number): void };

const GROUPS = 5;
export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const r = rng(12);
  const grains = (n: number, w: number, h: number, size: number): Piece[] => Array.from({ length: n }, (): Piece => [new THREE.BoxGeometry(size, size, size).rotateY(r() * 3).translate((r() - 0.5) * w, (r() - 0.5) * h, (r() - 0.5) * w), 0xffffff]);
  const B = BOTTLE;
  const b = buildBench(kit, {
    name: 'fair-fizz',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0xd9482f,
    board: { high: 2.36, colour: 0x4a1f1a, title: 'Fizz: how much, and how fast' },
    parts: {
      cap: [
        [new THREE.CylinderGeometry(B.neck + 0.014, B.neck + 0.014, 0.05, 24), 0xc8372d],
        [new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10).translate(0, 0.045, 0), 0x8c949e],
        [new THREE.CylinderGeometry(0.06, 0.06, 0.03, 28).rotateX(Math.PI / 2).translate(0, 0.12, 0), 0x8c949e],
        [new THREE.CylinderGeometry(0.052, 0.052, 0.004, 28).rotateX(Math.PI / 2).translate(0, 0.12, 0.016), 0xfdfcf6],
        ...[0, 1, 2, 3, 4, 5].map((i): Piece => [new THREE.BoxGeometry(0.004, 0.012, 0.002).translate(0, 0.043, 0).rotateZ(2.2 - i * 0.88).translate(0, 0.12, 0.019), 0x14213a]),
      ],
      needle: [[new THREE.BoxGeometry(0.006, 0.044, 0.003).translate(0, 0.018, 0), 0xd9482f], [new THREE.CylinderGeometry(0.007, 0.007, 0.005, 12).rotateX(Math.PI / 2), 0x14213a]],
      wheel: [
        [new THREE.TorusGeometry(WHEEL.r, 0.014, 10, 32), 0xd9482f],
        ...[0, 1, 2].map((i): Piece => [new THREE.BoxGeometry(WHEEL.r * 2, 0.014, 0.014).rotateZ((i * Math.PI) / 3), 0xd9482f]),
        [new THREE.SphereGeometry(0.02, 12, 8).translate(0, WHEEL.r, 0.012), 0xfff4d8],
      ],
      marble: [[new THREE.SphereGeometry(0.036, 20, 14), 0x4f93dd]],
      ice: [[roundedBox(0.075, 0.075, 0.075, 0.012, 2), 0xe3f4fb]],
      spoon: [
        [new THREE.SphereGeometry(0.042, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), 0xb9c0c6],
        [new THREE.BoxGeometry(0.16, 0.008, 0.014).translate(0.115, 0.004, 0), 0xb9c0c6],
      ],
      heap: [[new THREE.SphereGeometry(0.036, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), 0xffffff]],
      sunk: [[new THREE.SphereGeometry(0.036, 20, 14), 0x4f93dd]],
      floating: [[roundedBox(0.075, 0.075, 0.075, 0.012, 2), 0xe3f4fb]],
      grains: grains(34, 0.09, 0.2, 0.007),
      foam: [[new THREE.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0), 0xf0dcc0]],
      ...Object.fromEntries(Array.from({ length: GROUPS }, (_, g) => [`bubbles${g}`, Array.from({ length: 9 }, (): Piece => {
        const a = r() * 6.28;
        const d = Math.sqrt(r()) * (B.r - 0.03);
        return [new THREE.SphereGeometry(0.006 + r() * 0.006, 8, 6).translate(Math.cos(a) * d, r() * 0.07, Math.sin(a) * d), 0xffffff];
      })])),
    },
    glass: {
      cola: [0.004, 0.018].map((d): Piece => [new THREE.CylinderGeometry(B.r - d, B.r - d, B.level, 32).translate(0, B.level / 2, 0), 0x6a2c14]),
      bottle: [
        [new THREE.CylinderGeometry(B.neck, B.r, B.high - B.body, 32, 1, true).translate(0, (B.high + B.body) / 2, 0), 0xe6f4f8],
      ],
    },
    grips: { cap: [0.22, 0.26, 0.16], wheel: [0.24, 0.24, 0.1], marble: [0.13, 0.14, 0.14], ice: [0.14, 0.15, 0.14], salt: [0.18, 0.13, 0.14] },
    screen: { x: 0, y: 1.98, w: 1.5, h: 0.54, idle: paintFizz(SEALED) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the hook for the cap, the column of the wheel, and dishes for the three things
  kit.steel.cyl(0.014, 0.018, CAP.goal[1] - TOP - 0.03, CAP.goal[0], TOP, CAP.goal[2], 0x8c949e, 10);
  kit.steel.cyl(0.05, 0.05, 0.008, CAP.goal[0], CAP.goal[1] - 0.035, CAP.goal[2], 0x8c949e, 18);
  kit.steel.cyl(0.016, 0.02, 0.11, WHEEL.x, TOP, WHEEL.z - 0.02, 0x8c949e, 10);
  for (const d of [DROPS.marble, DROPS.ice]) kit.paint.cyl(0.07, 0.05, 0.02, d.rest[0], TOP, d.rest[2], 0xf3f5f4, 22);
  kit.paint.cyl(0.07, 0.05, 0.02, DROPS.salt.rest[0], TOP, DROPS.salt.rest[2], 0xf3f5f4, 22);
  for (const [k, d] of Object.entries(DROPS)) plate(kit, { marble: 'Marble', ice: 'Ice', salt: 'Salt' }[k as Dropped], d.rest[0], TOP - 0.115, 0.7 / 2 - 0.02, 0.18, 0.066);
  plate(kit, 'Warmer', WHEEL.x, TOP - 0.115, 0.7 / 2 - 0.02, 0.24, 0.07);

  const rig = b.rig as FizzRig;
  rig.pose = (s, cap, at, tip) => {
    const N = { x: B.x, z: B.z };
    rig.works.at('cap', cap.x, cap.y, cap.z);
    rig.works.at('needle', cap.x, cap.y + 0.12, cap.z + 0.02, 0, 0, 2.2 - (s.opened ? 0 : s.pressure) * 0.88);
    rig.glass!.at('cola', N.x, TOP + 0.004, N.z);
    rig.glass!.at('bottle', N.x, TOP, N.z);
    rig.works.at('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, (-(s.t - TEMP.room) / 30) * Math.PI * 2);
    rig.grip('wheel', WHEEL.x, WHEEL.y, WHEEL.z);
    rig.works.at('marble', at.marble.x, at.marble.y, at.marble.z);
    rig.works.at('ice', at.ice.x, at.ice.y, at.ice.z, 0, 0.4, 0);
    rig.works.at('spoon', at.salt.x, at.salt.y, at.salt.z, 0, 0, tip);
    if (tip > -0.4) rig.works.at('heap', at.salt.x, at.salt.y, at.salt.z);
    else rig.works.hide('heap');
    const fall = Math.min(1, s.clock / 0.6);
    const on = s.opened && s.clock > 0;
    if (on && s.thing === 'marble') rig.works.at('sunk', N.x + 0.02, TOP + 0.045 + (1 - fall) * B.level, N.z + 0.02);
    else rig.works.hide('sunk');
    if (on && s.thing === 'ice') rig.works.at('floating', N.x, TOP + B.level - 0.028 + (1 - fall) * 0.12 + 0.003 * Math.sin(s.time * 2.2), N.z, 0.05 * Math.sin(s.time * 1.4), 0.5, 0.05);
    else rig.works.hide('floating');
    // the grains sink and dissolve
    if (on && s.thing === 'salt' && s.clock < 4) rig.works.at('grains', N.x, TOP + 0.12 + (1 - Math.min(1, s.clock / 1.4)) * 0.24, N.z, 0, 0, 0, 1 - s.clock / 4.4);
    else rig.works.hide('grains');
    const lively = s.opened ? Math.min(1, s.rate / 1.2) : 0;
    for (let g = 0; g < GROUPS; g++) {
      const u = (s.time * (0.25 + 0.5 * lively) + g / GROUPS) % 1;
      if (lively > 0.015 && g / GROUPS < 0.1 + lively) rig.works.at(`bubbles${g}`, N.x, TOP + 0.01 + u * (B.level - 0.08), N.z, 0, g * 1.3, 0, 1, 1, 1);
      else rig.works.hide(`bubbles${g}`);
    }
    const foam = lively * 0.075;
    if (foam > 0.004) rig.works.at('foam', N.x, TOP + B.level + 0.002, N.z, 0, 0, 0, B.r - 0.006 - foam * 0.42, foam, B.r - 0.006 - foam * 0.42);
    else rig.works.hide('foam');
    rig.draw(paintFizz(s));
  };
  const rest = Object.fromEntries(Object.entries(DROPS).map(([k, v]) => [k, new THREE.Vector3(...v.rest)])) as Record<Dropped, THREE.Vector3>;
  rig.pose(SEALED, new THREE.Vector3(...CAP.rest), rest, 0);
  for (const [k, v] of Object.entries(rest)) rig.grip(k, v.x, v.y, v.z);
  rig.grip('cap', CAP.rest[0], CAP.rest[1] + 0.06, CAP.rest[2]);
  return b.exhibit();
}
