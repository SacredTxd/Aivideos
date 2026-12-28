// Three giant back teeth in their gum, with the plaque on them dyed pink as dentists do it, a toothbrush, a length of floss
// on a holder, and a calendar. The screen on the board opens out the middle tooth into its five surfaces.
import * as THREE from 'three';
import { roundedBox } from '../../../core/geo';
import type { Exhibit } from '../../../core/types';
import type { Face } from '../../../stations/sims/body/body-floss.model';
import { type BenchRig, buildBench, INK, type Paint, sheet, write } from '../../bench';
import { egg, limb } from '../../body/mesher';
import type { Piece } from '../../body/puppet';
import type { ExhibitKit } from '../../hall';

const TOP = 0.92;
/** the row: x of each tooth, the height of the necks, and half of a tooth's width, depth and height */
export const ROW = { x: [-0.32, 0, 0.32], neck: TOP + 0.24, a: 0.148, d: 0.13, h: 0.24, z: 0.0 } as const;
export const GAPS = [-0.16, 0.16] as const;
export const CALENDAR = { x: 0.64, y: 1.19, z: 0.12 } as const;
export const TOOLS = {
  brush: { rest: [-0.62, TOP + 0.04, 0.26], goal: [-0.2, ROW.neck + 0.12, 0.24] },
  floss: { rest: [0.02, TOP + 0.05, 0.29] },
} as const;
const PINK = 0xd8408a;

function crown(): Piece[] {
  const { a, d, h } = ROW;
  const list: Piece[] = [[roundedBox(a * 2, h, d * 2, 0.075, 6).translate(0, h / 2 - 0.02, 0), 0xf7f1e2]];
  for (const x of [-1, 1]) for (const z of [-1, 1]) list.push([egg(x * a * 0.48, h - 0.035, z * d * 0.46, 0.066, 0.04, 0.06, { across: 14, up: 9 }), 0xf7f1e2]);
  return list;
}
/** a patch of plaque: a low, lumpy cushion over a rectangle in the plane x, y, looking along +z */
function patch(w: number, h: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 12, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / (w / 2), p.getY(i) / (h / 2)];
    const edge = Math.max(0, 1 - Math.max(Math.abs(u), Math.abs(v)) ** 4);
    p.setZ(i, 0.012 * edge * (0.75 + 0.5 * Math.sin(p.getX(i) * 90 + seed) * Math.sin(p.getY(i) * 70 + seed * 2)));
    p.setX(i, p.getX(i) * (1 - 0.12 * Math.abs(v) ** 3));
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  return g;
}

/** the middle tooth opened out: the top in the middle, the other four surfaces round it */
export const paintFaces = (clean: Record<Face, boolean>, percent: number, week: number, gum: number): Paint => (c, w, h) => {
  sheet(c, w, h);
  const s = h * 0.27;
  const [x, y] = [w * 0.31, h * 0.54];
  const at: Record<Face, [number, number, string]> = { top: [0, 0, 'top'], outer: [0, 1, 'outer'], inner: [0, -1, 'inner'], left: [-1.25, 0, 'gap side'], right: [1.25, 0, 'gap side'] };
  for (const [face, [i, j, name]] of Object.entries(at) as [Face, [number, number, string]][]) {
    const wide = face === 'left' || face === 'right' ? s * 1.35 : s * 1.0;
    c.fillStyle = clean[face] ? '#fffdf4' : '#f0a5c9';
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(x + i * s - wide / 2, y + j * s * 1.04 - s / 2, wide, s, s * 0.16);
    c.fill();
    c.stroke();
    write(c, name, x + i * s, y + j * s * 1.04 - (clean[face] ? s * 0.14 : 0), h * 0.07, { align: 'center', max: wide * 0.92 });
    if (clean[face]) write(c, 'clean', x + i * s, y + j * s * 1.04 + s * 0.2, h * 0.07, { align: 'center', colour: '#16713f', max: wide * 0.92 });
  }
  write(c, 'The middle tooth, opened out', w * 0.31, h * 0.075, h * 0.075, { align: 'center', max: w * 0.58 });
  const X = w * 0.8;
  write(c, `${Math.round(percent)}%`, X, h * 0.3, h * 0.26, { align: 'center' });
  write(c, 'of its surfaces are clean', X, h * 0.48, h * 0.075, { align: 'center', max: w * 0.36 });
  write(c, week === 0 ? 'Today' : `Week ${week}`, X, h * 0.68, h * 0.1, { align: 'center' });
  write(c, gum > 0.5 ? 'Gum: red and swollen' : gum > 0.05 ? 'Gum: changing' : 'Gum: healthy', X, h * 0.83, h * 0.08, { align: 'center', colour: gum > 0.5 ? '#a8231a' : INK, max: w * 0.36 });
};

export interface FlossView {
  clean: Record<Face, boolean>;
  percent: number;
  week: number;
  gum: readonly [number, number];
  /** the brush and the floss: where they are, and the floss's bend (-1 round the left tooth, 1 round the right one) */
  brush: THREE.Vector3;
  brushTurn: number;
  floss: THREE.Vector3;
  bend: number;
  blood: readonly [number, number];
}
export type FlossRig = BenchRig & { pose(s: FlossView): void };
const NONE: Record<Face, boolean> = { outer: false, top: false, inner: false, left: false, right: false };
export const FRESH = (): FlossView => ({ clean: { ...NONE }, percent: 0, week: 0, gum: [0, 0], brush: new THREE.Vector3(...TOOLS.brush.rest), brushTurn: 0, floss: new THREE.Vector3(...TOOLS.floss.rest), bend: 0, blood: [0, 0] });

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const { a, d, h } = ROW;
  const three = (make: (x: number, i: number) => THREE.BufferGeometry): Piece[] => ROW.x.map((x, i): Piece => [make(x, i), PINK]);
  const gum: Piece[] = [[roundedBox(1.16, 0.26, 0.36, 0.09, 5).translate(0, -0.13, 0), 0xe08488]];
  const papilla = (): Piece[] => [[egg(0, 0, 0, 0.05, 0.075, 0.12, { across: 16, up: 10 }), 0xe08488], [egg(0, -0.03, 0.12, 0.075, 0.06, 0.055, { across: 14, up: 9 }), 0xe08488]];
  const bristles = Array.from({ length: 21 }, (_, i): Piece => [new THREE.CylinderGeometry(0.009, 0.01, 0.075, 6).rotateX(Math.PI / 2).translate(-0.075 + (i % 7) * 0.025, (Math.floor(i / 7) - 1) * 0.024, -0.05), i % 2 ? 0xffffff : 0x8fd3f0]);
  // the floss: a string between two finger rings, bent by the simulation
  const N = 24;
  const string = new THREE.CylinderGeometry(0.0055, 0.0055, 1, 6, N, true).rotateX(Math.PI / 2);
  const b = buildBench(kit, {
    name: 'body-floss',
    width: 1.6,
    depth: 0.78,
    top: TOP,
    colour: 0xb23a6b,
    board: { high: 2.36, colour: 0x4a2340, title: 'Between the teeth' },
    parts: {
      teeth: ROW.x.flatMap((x) => crown().map(([g, c]): Piece => [g.translate(x, 0, 0), c])),
      gum,
      papilla0: papilla(),
      papilla1: papilla(),
      outer: three((x, i) => patch(a * 1.6, h * 0.66, i).translate(x, h * 0.42, d - 0.003)),
      inner: three((x, i) => patch(a * 1.6, h * 0.66, i + 4).rotateY(Math.PI).translate(x, h * 0.42, -d + 0.003)),
      top: three((x, i) => patch(a * 1.5, d * 1.45, i + 8).rotateX(-Math.PI / 2).translate(x, h - 0.006, 0)),
      side0: [[patch(d * 1.5, h * 0.7, 2).rotateY(Math.PI / 2).translate(ROW.x[0] + a - 0.003, h * 0.4, 0), PINK], [patch(d * 1.5, h * 0.7, 3).rotateY(-Math.PI / 2).translate(ROW.x[1] - a + 0.003, h * 0.4, 0), PINK]],
      side1: [[patch(d * 1.5, h * 0.7, 5).rotateY(Math.PI / 2).translate(ROW.x[1] + a - 0.003, h * 0.4, 0), PINK], [patch(d * 1.5, h * 0.7, 6).rotateY(-Math.PI / 2).translate(ROW.x[2] - a + 0.003, h * 0.4, 0), PINK]],
      brush: [[limb([[-0.09, 0, 0, 0.022], [0.09, 0, 0, 0.022], [-0.26, 0.0, 0.02, 0.014]].slice(0, 2) as [number, number, number, number][], 6, 12), 0x1d8f97], [limb([[-0.08, 0, 0, 0.017], [-0.24, -0.02, 0.03, 0.017], [-0.5, -0.05, 0.05, 0.024]], 10, 10), 0x1d8f97], ...bristles],
      string: [[string, 0xf4fbff]],
      ring0: [[new THREE.TorusGeometry(0.036, 0.011, 8, 20), 0x2f7fd8]],
      ring1: [[new THREE.TorusGeometry(0.036, 0.011, 8, 20), 0x2f7fd8]],
      drop0: [[egg(0, 0, 0, 0.014, 0.02, 0.01, { across: 10, up: 7 }), 0xc01f1f]],
      drop1: [[egg(0, 0, 0, 0.014, 0.02, 0.01, { across: 10, up: 7 }), 0xc01f1f]],
      leaf: [[new THREE.BoxGeometry(0.2, 0.2, 0.008).translate(0, -0.1, 0), 0xfffdf4], [new THREE.BoxGeometry(0.2, 0.045, 0.01).translate(0, -0.02, 0), 0xd9482f]],
    },
    grips: { brush: [0.5, 0.12, 0.14], floss: [0.2, 0.12, 0.3], calendar: [0.26, 0.28, 0.1] },
    screen: { x: 0, y: 1.96, w: 1.5, h: 0.56, idle: paintFaces(NONE, 0, 0, 0) },
    shot: { position: [0, 1.95, 2.95], target: [0, 1.58, -0.1], fov: 38 },
  });
  // the calendar's stand
  kit.paint.box(0.24, 0.27, 0.03, CALENDAR.x, CALENDAR.y - 0.02, CALENDAR.z - 0.03, 0x4a2340);
  kit.paint.box(0.05, 0.16, 0.05, CALENDAR.x, TOP + 0.07, CALENDAR.z - 0.04, 0x4a2340);
  kit.plates.add(0.2, 0.2, [CALENDAR.x, CALENDAR.y, CALENDAR.z + 0.009], (c, W, H) => {
    c.fillStyle = '#fffdf4';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#d9482f';
    c.fillRect(0, 0, W, H * 0.24);
    write(c, '1 week', W / 2, H * 0.52, H * 0.22, { align: 'center' });
    write(c, 'later', W / 2, H * 0.78, H * 0.2, { align: 'center' });
  }, { px: 420 });

  const rig = b.rig as FlossRig;
  const tone = new THREE.Color();
  const [healthy, sore] = [new THREE.Color(0xffffff), new THREE.Color(0xf07c7c)];
  const Y = ROW.neck;
  rig.works.at('teeth', 0, Y, ROW.z);
  rig.works.at('gum', 0, Y + 0.02, ROW.z);
  rig.works.at('leaf', CALENDAR.x, CALENDAR.y + 0.1, CALENDAR.z);
  rig.grip('calendar', CALENDAR.x, CALENDAR.y, CALENDAR.z);
  rig.pose = (s) => {
    for (const face of ['outer', 'inner', 'top'] as const) {
      if (s.clean[face]) rig.works.hide(face);
      else rig.works.at(face, 0, Y, ROW.z);
    }
    for (const i of [0, 1] as const) {
      if (s.clean[i ? 'right' : 'left']) rig.works.hide(`side${i}`);
      else rig.works.at(`side${i}`, 0, Y, ROW.z);
      const g = s.gum[i];
      rig.works.at(`papilla${i}`, GAPS[i], Y + 0.015 + 0.025 * g, ROW.z, 0, 0, 0, 1 + 0.2 * g, 1 + 0.35 * g, 1 + 0.16 * g);
      rig.works.tint(`papilla${i}`, tone.copy(healthy).lerp(sore, g));
      const k = s.blood[i];
      if (k > 0) rig.works.at(`drop${i}`, GAPS[i], Y + 0.03 - 0.05 * (1 - k), ROW.z + 0.19, 0, 0, 0, Math.min(1, k * 2));
      else rig.works.hide(`drop${i}`);
    }
    rig.works.at('brush', s.brush.x, s.brush.y, s.brush.z, s.brushTurn, 0, 0);
    // the string runs from front to back through the gap, and hugs the tooth it is pressed against
    const { x, y, z } = s.floss;
    const half = 0.27;
    rig.works.bend('string', (p) => {
      const v = p.z * 2;
      p.set(x + p.x + s.bend * 0.026 * Math.cos((v * Math.PI) / 2) - s.bend * 0.03 * v * v, y + p.y + 0.1 * v * v, z + p.z * half * 2);
    });
    for (const i of [0, 1]) rig.works.at(`ring${i}`, x - s.bend * 0.03, y + 0.12, z + (i ? half + 0.03 : -half - 0.03), 0, 0, 0);
    rig.draw(paintFaces(s.clean, s.percent, s.week, Math.max(...s.gum)));
  };
  rig.pose(FRESH());
  rig.grip('brush', TOOLS.brush.rest[0] - 0.18, TOOLS.brush.rest[1], TOOLS.brush.rest[2]);
  rig.grip('floss', ...TOOLS.floss.rest);
  return b.exhibit();
}
