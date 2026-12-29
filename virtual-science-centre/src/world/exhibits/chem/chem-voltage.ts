// The voltage lock: six beakers, each with a strip of metal in a solution of its own ions, two leads and a salt bridge that go
// to any two of them, and a safe whose four bolts each open for one cell. The screen shows the electrode potentials.
import * as THREE from 'three';
import type { Exhibit } from '../../../core/types';
import { CELLS, cell, type Metal, oxidised, reduced, signed, volts } from '../../../stations/sims/chem/chem-voltage.model';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
const R = 0.078;
const HIGH = 0.17;
export const beakerX = (i: number): number => -0.78 + i * 0.215;
const Z = 0.08;
const METER = { x: -0.24, y: TOP + 0.44, z: -0.27 } as const;
const SAFE = { x: 0.7, y: TOP, z: -0.02, w: 0.4, h: 0.46, d: 0.42 } as const;
const STEPS = 12;

export interface LockView {
  black: Metal | null;
  red: Metal | null;
  bolts: number;
  /** the voltage, once the switch was closed */
  v: number | null;
  /** 0 shut to 1 wide open */
  door: number;
  time: number;
}

export const paintScale = (s: LockView): Paint => (c, w, h) => {
  sheet(c, w, h);
  write(c, 'Standard electrode potentials, in volts', w / 2, h * 0.09, h * 0.085, { align: 'center' });
  const [x0, x1, y] = [w * 0.05, w * 0.95, h * 0.55];
  const X = (e: number): number => x0 + ((e + 2.6) / 3.7) * (x1 - x0);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x1, y);
  c.stroke();
  c.fillStyle = INK;
  for (let e = -2.5; e <= 1.001; e += 0.5) c.fillRect(X(e) - 1, y - 5, 2, 10);
  for (const m of CELLS) {
    const [mine, colour] = s.black === m.id ? [true, '#14213a'] : s.red === m.id ? [true, '#c62f2f'] : [false, '#2f7fd8'];
    ball(c, X(m.e), y, h * (mine ? 0.042 : 0.03), colour);
    write(c, m.id, X(m.e), y - h * 0.24, h * 0.1, { align: 'center', colour: mine ? colour : INK });
    write(c, signed(m.e), X(m.e), y - h * 0.125, h * 0.075, { align: 'center', bold: mine, colour: mine ? colour : INK });
  }
  if (!s.black || !s.red) return write(c, 'Put the two leads on two beakers', w / 2, h * 0.82, h * 0.09, { align: 'center', bold: false });
  const [a, b] = [X(cell(s.black).e), X(cell(s.red).e)];
  c.strokeStyle = '#c2571a';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(a, y + h * 0.07);
  c.lineTo(a, y + h * 0.13);
  c.lineTo(b, y + h * 0.13);
  c.lineTo(b, y + h * 0.07);
  c.stroke();
  const mid = Math.min(w * 0.88, Math.max(w * 0.12, (a + b) / 2));
  write(c, s.v === null ? '? V' : volts(s.v), mid, y + h * 0.21, h * 0.1, { align: 'center', colour: '#a5430f' });
  if (s.v === null) return write(c, 'red lead minus black lead', w / 2, h * 0.92, h * 0.075, { align: 'center', bold: false });
  const [giver, taker] = s.v > 0 ? [s.black, s.red] : [s.red, s.black];
  write(c, `${oxidised(giver)}    electrons go through the wire    ${reduced(taker)}`, w / 2, h * 0.92, h * 0.075, { align: 'center', max: w * 0.95 });
};

export type LockRig = BenchRig & { pose(s: LockView): void };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const link = (r: number, colour: number): Record<string, Piece[]> => Object.fromEntries(Array.from({ length: STEPS }, (_, i) => [i, [[new THREE.CylinderGeometry(r, r, 1, 7), colour] as Piece]]));
  const named = (id: string, list: Record<string, Piece[]>): Record<string, Piece[]> => Object.fromEntries(Object.entries(list).map(([k, v]) => [id + k, v]));
  const idle: LockView = { black: null, red: null, bolts: 0, v: null, door: 0, time: 0 };
  const b = buildBench(kit, {
    name: 'chem-voltage',
    width: 2,
    depth: 0.72,
    top: TOP,
    colour: 0xc2571a,
    board: { high: 2.36, colour: 0x22394d, title: 'The voltage lock' },
    parts: {
      ...named('black', link(0.008, 0x1a1c20)),
      ...named('red', link(0.008, 0xc62f2f)),
      ...named('salt', link(0.011, 0xf4efe0)),
      clip0: [[new THREE.BoxGeometry(0.024, 0.05, 0.024), 0x1a1c20]],
      clip1: [[new THREE.BoxGeometry(0.024, 0.05, 0.024), 0xc62f2f]],
      door: [
        [new THREE.BoxGeometry(SAFE.w - 0.05, SAFE.h - 0.12, 0.03).translate((SAFE.w - 0.05) / 2, 0, 0), 0x6d7a88],
        [new THREE.TorusGeometry(0.06, 0.011, 8, 24).translate(SAFE.w / 2 - 0.02, 0, 0.04), 0xd6dbe0],
        [new THREE.BoxGeometry(0.12, 0.014, 0.014).translate(SAFE.w / 2 - 0.02, 0, 0.04), 0xd6dbe0],
        [new THREE.BoxGeometry(0.014, 0.12, 0.014).translate(SAFE.w / 2 - 0.02, 0, 0.04), 0xd6dbe0],
      ],
      ...Object.fromEntries([0, 1, 2, 3].map((i) => [`bolt${i}`, [[new THREE.SphereGeometry(0.02, 14, 10), 0xffffff] as Piece]])),
    },
    glass: {
      ...Object.fromEntries(
        CELLS.map((m, i): [string, Piece[]] => [
          `beaker${i}`,
          [
            [new THREE.CylinderGeometry(R, R, HIGH, 26, 1, true).translate(0, HIGH / 2, 0), 0xe6f4f8],
            [new THREE.CylinderGeometry(R - 0.004, R - 0.004, HIGH * 0.72, 26).translate(0, HIGH * 0.36 + 0.003, 0), m.solution],
          ],
        ]),
      ),
    },
    grips: Object.fromEntries(CELLS.map((_, i) => [`b${i}`, [0.2, 0.34, 0.2] as [number, number, number]])),
    screen: { x: 0, y: 1.98, w: 1.86, h: 0.54, idle: paintScale(idle), px: 500 },
    shot: { position: [0, 1.76, 3.3], target: [0, 1.58, -0.1], fov: 38 },
  });
  CELLS.forEach((m, i) => {
    const x = beakerX(i);
    kit.paint.box(0.045, 0.2, 0.006, x, TOP + 0.13, Z, m.metal);
    plate(kit, m.id, x, TOP + 0.022, Z + 0.17, 0.12, 0.05, '#14213a', { px: 640, ground: '#fbfaf5' });
    kit.paint.box(0.13, 0.05, 0.02, x, TOP + 0.022, Z + 0.163, 0xfbfaf5);
  });
  // the meter that the leads come from, and the safe
  kit.paint.box(0.3, 0.13, 0.08, METER.x, METER.y, METER.z, 0xf0c23a);
  kit.steel.cyl(0.02, 0.02, METER.y - TOP - 0.06, METER.x, TOP, METER.z, 0x8c949e, 10);
  kit.paint.cyl(0.013, 0.013, 0.02, METER.x - 0.09, METER.y - 0.085, METER.z, 0x1a1c20, 10);
  kit.paint.cyl(0.013, 0.013, 0.02, METER.x + 0.09, METER.y - 0.085, METER.z, 0xc62f2f, 10);
  plate(kit, 'VOLTMETER', METER.x, METER.y, METER.z + 0.04, 0.26, 0.06, '#14213a', { px: 560 });
  const { x: sx, w, h, d, z: sz } = SAFE;
  const steel = 0x46525f;
  kit.paint.box(w, 0.03, d, sx, TOP + 0.015, sz, steel);
  kit.paint.box(w, 0.09, d, sx, TOP + h - 0.045, sz, steel);
  for (const s of [-1, 1]) kit.paint.box(0.025, h, d, sx + s * (w / 2 - 0.0125), TOP + h / 2, sz, steel);
  kit.paint.box(w, h, 0.02, sx, TOP + h / 2, sz - d / 2 + 0.01, 0x323b45);
  // what is in it: a cup of gold, as gold is the metal that gives up its electrons least readily
  kit.steel.cyl(0.045, 0.06, 0.02, sx, TOP + 0.03, sz, 0xe2b04a, 18);
  kit.steel.cyl(0.01, 0.01, 0.07, sx, TOP + 0.05, sz, 0xe2b04a, 10);
  kit.steel.add(new THREE.LatheGeometry([[0.01, 0], [0.045, 0.025], [0.065, 0.07], [0.07, 0.13], [0.064, 0.13], [0.058, 0.07], [0.01, 0.035]].map(([r, y]) => new THREE.Vector2(r, y)), 24).translate(sx, TOP + 0.115, sz), 0xe2b04a);
  for (const s of [-1, 1]) kit.steel.add(new THREE.TorusGeometry(0.03, 0.007, 8, 16).translate(sx + s * 0.08, TOP + 0.2, sz), 0xe2b04a);

  const rig = b.rig as LockRig;
  const [from, to, dir, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  const [q, m, size] = [new THREE.Quaternion(), new THREE.Matrix4(), new THREE.Vector3()];
  /** a wire along a curve through three points */
  const wire = (id: string, p: THREE.Vector3[] | null): void => {
    const curve = p && new THREE.CatmullRomCurve3(p);
    for (let i = 0; i < STEPS; i++) {
      if (!curve) {
        rig.works.hide(id + i);
        continue;
      }
      curve.getPoint(i / STEPS, from);
      curve.getPoint((i + 1) / STEPS, to);
      dir.subVectors(to, from);
      const long = dir.length();
      q.setFromUnitVectors(up, dir.normalize());
      rig.works.place(id + i, m.compose(from.add(to).multiplyScalar(0.5), q, size.set(1, long * 1.06, 1)));
    }
  };
  const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const at = (id: Metal | null): number | null => (id ? beakerX(CELLS.findIndex((c) => c.id === id)) : null);
  rig.pose = (s) => {
    CELLS.forEach((_, i) => rig.glass!.at(`beaker${i}`, beakerX(i), TOP, Z));
    const [xb, xr] = [at(s.black), at(s.red)];
    const strip = TOP + 0.23;
    for (const [id, clip, x, side] of [['black', 'clip0', xb, -1], ['red', 'clip1', xr, 1]] as const) {
      const root = v(METER.x + side * 0.09, METER.y - 0.09, METER.z);
      if (x === null) {
        // a lead that is not in use hangs beside the meter
        wire(id, [root, v(root.x + side * 0.05, TOP + 0.2, METER.z + 0.05), v(root.x + side * 0.12, TOP + 0.03, METER.z + 0.1)]);
        rig.works.at(clip, root.x + side * 0.12, TOP + 0.02, METER.z + 0.1, Math.PI / 2, 0, 0);
      } else {
        wire(id, [root, v((root.x + x) / 2, TOP + 0.27 + 0.05 * Math.abs(x - root.x), (METER.z + Z) / 2 - 0.04), v(x, strip + 0.02, Z)]);
        rig.works.at(clip, x, strip, Z);
      }
    }
    if (xb !== null && xr !== null) {
      const over = TOP + 0.24 + 0.05 * Math.abs(xb - xr);
      const zb = Z + 0.045;
      wire('salt', [v(xb, TOP + 0.05, zb), v(xb + (xr - xb) * 0.06, TOP + 0.19, zb), v((xb + xr) / 2, over, zb), v(xr - (xr - xb) * 0.06, TOP + 0.19, zb), v(xr, TOP + 0.05, zb)]);
    } else wire('salt', null);
    rig.works.at('door', sx - w / 2 + 0.025, TOP + (h - 0.06) / 2, sz + d / 2 - 0.02, 0, -1.9 * s.door, 0);
    for (let i = 0; i < 4; i++) {
      rig.works.at(`bolt${i}`, sx + (i - 1.5) * 0.08, TOP + h - 0.045, sz + d / 2 + 0.005);
      rig.works.tint(`bolt${i}`, i < s.bolts ? 0x35d07f : 0xb0322a);
    }
    rig.draw(paintScale(s));
  };
  CELLS.forEach((_, i) => rig.grip(`b${i}`, beakerX(i), TOP + 0.15, Z));
  rig.pose(idle);
  return b.exhibit();
}
