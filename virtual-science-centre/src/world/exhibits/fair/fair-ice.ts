// A flask of water with a thin tube, in which the smallest change of volume can be seen, a wheel that cools and warms it,
// and a glass of cola with an ice cube. The screen shows the molecules and how much room a kilogram of water takes.
import * as THREE from 'three';
import { roundedBox } from '../../../core/geo';
import { rng } from '../../../core/math';
import type { Exhibit } from '../../../core/types';
import { DENSEST, DENSITY, isIce, TEMP, under, volume } from '../../../stations/sims/fair/fair-ice.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
export const FLASK = { x: -0.5, z: 0.0, r: 0.12, tube: TOP + 0.27, high: 0.36 } as const;
export const WHEEL = { x: -0.08, y: 1.03, z: 0.27, r: 0.085 } as const;
export const GLASS = { x: 0.3, z: 0.02, r: 0.115, high: 0.34, level: 0.27 } as const;
export const CUBE = { size: 0.105, rest: [0.64, TOP + 0.075, 0.1], goal: [GLASS.x, TOP + GLASS.level + 0.1, GLASS.z] } as const;
/** metres of thread for each cm³ that a kilogram of water takes more than at 4 °C */
const SCALE = 0.62;

/* ---- the molecules: a flat drawing of ice, and the same ones closer together as a liquid ---- */
interface Molecule {
  ice: [number, number];
  water: [number, number];
  /** which way its hydrogen atoms point in the ice; the second one of every other molecule points at the visitor */
  turn: number;
  second: boolean;
  spin: number;
}
const ROWS = 4;
const ACROSS = 6;
const LONG = Math.sqrt(3);
/** the drawing's size, in lengths of one hydrogen bond */
const WIDE = LONG * (ACROSS + 0.5) + 0.2;
const TALL = 1.5 * (ROWS - 1) + 1.9;
const MOLECULES: Molecule[] = (() => {
  const r = rng(41);
  const list: Molecule[] = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < ACROSS; i++)
      for (const b of [0, 1]) {
        const x = LONG * (i + (j % 2) / 2) + 0.9;
        const y = 1.5 * j + b + 0.45;
        list.push({ ice: [x, y], water: [x + (r() - 0.5) * 0.9, y * 0.9 + 0.55 + (r() - 0.5) * 0.9], turn: b ? Math.PI / 2 : -Math.PI / 2, second: !b, spin: r() * 6.28 });
      }
  // the liquid ones are pushed apart until none lies on another
  for (let n = 0; n < 160; n++)
    for (const a of list)
      for (const b of list) {
        if (a === b) continue;
        const [dx, dy] = [b.water[0] - a.water[0], b.water[1] - a.water[1]];
        const d = Math.hypot(dx, dy) || 0.01;
        if (d > 0.84) continue;
        const push = (0.84 - d) * 0.25;
        for (const [m, s] of [[a, -1], [b, 1]] as const) {
          m.water[0] = Math.min(WIDE - 0.35, Math.max(0.35, m.water[0] + (s * push * dx) / d));
          m.water[1] = Math.min(TALL - 0.35, Math.max(TALL * 0.085 + 0.35, m.water[1] + (s * push * dy) / d));
        }
      }
  return list;
})();

export interface IceView {
  t: number;
  /** 0 liquid to 1 ice, for the change over */
  solid: number;
  dropped: boolean;
  time: number;
}

export const paintWater = (s: IceView): Paint => (c, w, h) => {
  sheet(c, w, h);
  /* the molecules */
  const k = Math.min((w * 0.585) / WIDE, (h * 0.8) / TALL);
  const [x0, y0] = [w * 0.012, h * 0.15];
  c.fillStyle = '#e6f1f8';
  c.fillRect(x0, y0 + TALL * k * 0.085 * (1 - s.solid), WIDE * k, TALL * k * (1 - 0.085 * (1 - s.solid)));
  const wob = 0.05 + 0.012 * Math.max(0, s.t);
  const at = MOLECULES.map((m, i): [number, number] => {
    const u = s.solid;
    const j = (1 - u) * wob + 0.012;
    return [
      x0 + k * (m.ice[0] * u + m.water[0] * (1 - u) + j * Math.sin(s.time * 2.1 + i * 1.7)),
      y0 + k * (m.ice[1] * u + m.water[1] * (1 - u) + j * Math.cos(s.time * 1.8 + i * 2.3)),
    ];
  });
  c.strokeStyle = '#2f7fd8';
  c.lineWidth = Math.max(1.5, k * 0.055);
  c.setLineDash([k * 0.11, k * 0.09]);
  c.beginPath();
  for (let i = 0; i < at.length; i++)
    for (let j = i + 1; j < at.length; j++) {
      const d = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) / k;
      // in the liquid some of the bonds are always broken, and which ones they are keeps changing
      if (d > 1.12 || (s.solid < 0.5 && Math.sin(s.time * 0.9 + i * 3.1 + j * 1.3) > 0.45)) continue;
      c.moveTo(...at[i]);
      c.lineTo(...at[j]);
    }
  c.stroke();
  c.setLineDash([]);
  MOLECULES.forEach((m, i) => {
    const [x, y] = at[i];
    const free = m.spin + 0.5 * Math.sin(s.time * 1.1 + i);
    for (const e of [0, 1]) {
      // ice: along the bonds to the neighbours; water: anyhow, but always 104.5° apart
      const inIce = m.second ? (e ? Math.PI / 6 : (5 * Math.PI) / 6) + Math.PI : m.turn + Math.PI;
      const a = s.solid > 0.5 ? inIce : free + e * 1.824;
      const reach = s.solid > 0.5 && !m.second && e ? 0.06 : 0.34;
      if (reach > 0.1) ball(c, x + Math.cos(a) * k * reach, y + Math.sin(a) * k * reach, k * 0.165, '#ffffff', INK);
    }
    ball(c, x, y, k * 0.24, '#d9482f');
    if (s.solid > 0.5 && !m.second) ball(c, x, y, k * 0.12, '#ffffff');
  });
  const ice = isIce(s.t);
  write(c, ice ? 'Ice: held apart by hydrogen bonds' : 'Water: closer together', x0 + 4, h * 0.08, h * 0.085, { max: w * 0.57 });

  /* the volume of a kilogram against temperature */
  const [gx0, gx1, gy0, gy1] = [w * 0.68, w * 0.955, h * 0.2, h * 0.83];
  const X = (t: number): number => gx0 + ((t - TEMP.cold) / (TEMP.warm - TEMP.cold)) * (gx1 - gx0);
  const Y = (t: number): number => (isIce(t) ? gy0 + h * 0.03 : gy1 - h * 0.03 - ((volume(t) - volume(DENSEST)) / 0.5) * (gy1 - gy0) * 0.6);
  write(c, 'Room taken by 1 kg', (gx0 + gx1) / 2, h * 0.08, h * 0.08, { align: 'center', max: w * 0.36 });
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(gx0, gy0 - h * 0.03);
  c.lineTo(gx0, gy1);
  c.lineTo(gx1, gy1);
  c.stroke();
  for (const t of [-4, 0, 4, 8, 12]) {
    write(c, `${t}${t === 12 ? ' °C' : ''}`.replace('-', '−'), X(t), gy1 + h * 0.055, h * 0.062, { align: 'center' });
    c.fillRect(X(t) - 1, gy1 - 4, 2, 8);
  }
  c.strokeStyle = '#2f7fd8';
  c.lineWidth = 4;
  c.beginPath();
  for (let t = 0; t <= TEMP.warm + 1e-6; t += 0.5) c.lineTo(X(t), Y(t));
  c.moveTo(X(TEMP.cold), Y(TEMP.cold));
  c.lineTo(X(0), Y(-0.01));
  c.stroke();
  c.setLineDash([5, 6]);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(X(0), Y(-0.01));
  c.lineTo(X(0), Y(0));
  c.stroke();
  c.setLineDash([]);
  write(c, 'ice: 9% more', X(0.6), Y(-1), h * 0.062, { colour: '#1d5fa8', max: gx1 - X(0.6) });
  ball(c, X(s.t), Y(s.t), h * 0.028, '#d9482f');
  write(c, `1 g takes ${(volume(s.t) / 1000).toFixed(4)} cm³`, (gx0 + gx1) / 2, h * 0.955, h * 0.07, { align: 'center', max: w * 0.34 });
};

export type IceRig = BenchRig & { pose(s: IceView, cube: THREE.Vector3): void };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const idle: IceView = { t: TEMP.warm, solid: 0, dropped: false, time: 0 };
  const b = buildBench(kit, {
    name: 'fair-ice',
    width: 1.6,
    depth: 0.7,
    top: TOP,
    colour: 0x2f7fd8,
    board: { high: 2.36, colour: 0x1b3f66, title: 'Why ice floats' },
    parts: {
      thread: [[new THREE.CylinderGeometry(0.011, 0.011, 1, 12).translate(0, 0.5, 0), 0xd9482f]],
      ice: [[new THREE.SphereGeometry(FLASK.r - 0.012, 20, 14), 0xeaf6fc]],
      wheel: [
        [new THREE.TorusGeometry(WHEEL.r, 0.014, 10, 32), 0x2f7fd8],
        ...[0, 1, 2].map((i): Piece => [new THREE.BoxGeometry(WHEEL.r * 2, 0.014, 0.014).rotateZ((i * Math.PI) / 3), 0x2f7fd8]),
        [new THREE.SphereGeometry(0.02, 12, 8).translate(0, WHEEL.r, 0.012), 0xfff4d8],
      ],
      cube: [[roundedBox(CUBE.size, CUBE.size, CUBE.size, 0.016, 2), 0xe3f4fb]],
    },
    glass: {
      // (two layers of brown, so that the cube shows through as a pale shape)
      cola: [0.004, 0.02].map((d): Piece => [new THREE.CylinderGeometry(GLASS.r - d, GLASS.r - 0.014 - d, GLASS.level, 32).translate(0, GLASS.level / 2, 0), 0x5a230f]),
      glass: [[new THREE.CylinderGeometry(GLASS.r + 0.003, GLASS.r, GLASS.high - GLASS.level, 32, 1, true).translate(0, (GLASS.high + GLASS.level) / 2, 0), 0xe6f4f8]],
      flask: [
        [new THREE.SphereGeometry(FLASK.r, 24, 16), 0xbfe0f2],
        [new THREE.CylinderGeometry(0.02, 0.02, FLASK.high + 0.06, 16, 1, true).translate(0, FLASK.tube - TOP - FLASK.r + FLASK.high / 2 - 0.02, 0), 0xe6f4f8],
      ],
    },
    grips: { wheel: [0.24, 0.24, 0.1], cube: [0.18, 0.18, 0.16] },
    screen: { x: 0, y: 1.98, w: 1.5, h: 0.54, idle: paintWater(idle) },
    shot: { position: [0, 1.75, 2.95], target: [0, 1.6, -0.1], fov: 38 },
  });
  // the flask's foot, a scale behind its tube, the wheel's column and the dish of the ice cube
  kit.steel.cyl(0.07, 0.085, 0.03, FLASK.x, TOP, FLASK.z, 0x9aa3aa, 20);
  kit.steel.cyl(0.016, 0.02, 0.11, WHEEL.x, TOP, WHEEL.z - 0.02, 0x8c949e, 10);
  kit.paint.cyl(0.1, 0.075, 0.022, CUBE.rest[0], TOP, CUBE.rest[2], 0xf3f5f4, 24);
  kit.paint.box(0.15, FLASK.high + 0.03, 0.012, FLASK.x, FLASK.tube + FLASK.high / 2, FLASK.z - 0.045, 0xf6f7f4);
  kit.plates.add(0.14, FLASK.high, [FLASK.x, FLASK.tube + FLASK.high / 2, FLASK.z - 0.037], (c, W, H) => {
    c.fillStyle = '#f6f7f4';
    c.fillRect(0, 0, W, H);
    c.fillStyle = INK;
    for (let i = 0; i <= 18; i++) c.fillRect(0, H * (0.02 + i / 18.8), W * (i % 3 ? 0.14 : 0.24), 2);
    c.save();
    c.translate(W * 0.86, H / 2);
    c.rotate(-Math.PI / 2);
    write(c, 'more room', 0, 0, W * 0.17, { align: 'center' });
    c.restore();
  }, { px: 520 });
  plate(kit, 'Colder and warmer', WHEEL.x, TOP - 0.115, 0.7 / 2 - 0.02, 0.4, 0.07);
  const rig = b.rig as IceRig;
  const floats = TOP + GLASS.level + CUBE.size * (0.5 - under(DENSITY.ice, DENSITY.cola));
  rig.pose = (s, cube) => {
    const rise = s.solid > 0.02 ? FLASK.high : Math.min(FLASK.high, 0.03 + (volume(Math.max(0, s.t)) - volume(DENSEST)) * SCALE);
    rig.works.at('thread', FLASK.x, FLASK.tube - 0.05, FLASK.z, 0, 0, 0, 1, rise + 0.05, 1);
    if (s.solid > 0.02) rig.works.at('ice', FLASK.x, TOP + 0.02 + FLASK.r, FLASK.z, 0, 0, 0, s.solid);
    else rig.works.hide('ice');
    rig.glass!.at('flask', FLASK.x, TOP + 0.02 + FLASK.r, FLASK.z);
    rig.glass!.at('glass', GLASS.x, TOP, GLASS.z);
    rig.glass!.at('cola', GLASS.x, TOP + 0.006, GLASS.z);
    rig.works.at('wheel', WHEEL.x, WHEEL.y, WHEEL.z, 0, 0, ((s.t - TEMP.warm) / 12) * Math.PI * 2);
    rig.grip('wheel', WHEEL.x, WHEEL.y, WHEEL.z);
    if (s.dropped) rig.works.at('cube', GLASS.x, floats + 0.004 * Math.sin(s.time * 2), GLASS.z, 0.04 * Math.sin(s.time * 1.3), 0.4, 0.05 * Math.sin(s.time * 1.7));
    else rig.works.at('cube', cube.x, cube.y, cube.z, 0, 0.4, 0);
    rig.draw(paintWater(s));
  };
  rig.pose(idle, new THREE.Vector3(...CUBE.rest));
  rig.grip('cube', CUBE.rest[0], CUBE.rest[1], CUBE.rest[2]);
  return b.exhibit();
}
