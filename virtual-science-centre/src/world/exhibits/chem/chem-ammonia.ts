// Chemistry works, station 18: the control desk of the ammonia plant. A small converter of glass stands on the desk with a
// basket of iron beside it, a wheel for the pressure and one for the temperature. The screen over it shows the ammonia in
// the gas against time, the molecules in the converter, and the yield at equilibrium against the pressure.
import * as THREE from 'three';
import type { Exhibit } from '../../../core/types';
import { HEAT, PRESSURE, type Run, RUN, shareAt } from '../../../stations/sims/chem/chem-ammonia.model';
import { equilibrium } from '../../../stations/sims/chem/haber';
import { ball, type BenchRig, buildBench, INK, type Paint, type Piece, plate, sheet, write } from '../../bench';
import type { ExhibitKit } from '../../hall';

const TOP = 0.86;
type C2 = CanvasRenderingContext2D;
export const COLOURS = ['#7a8699', '#1d5fa8', '#c2452a'];
export const WHEELS = { r: 0.14, y: TOP + 0.2, z: 0.12, pressure: -0.6, heat: 0.6 } as const;
export const GLASS_TUBE = { x: 0, z: -0.02, r: 0.12, h: 0.36 } as const;
export const BASKET = { rest: [0.27, TOP + 0.05, 0.1] as [number, number, number], goal: [GLASS_TUBE.x, TOP + 0.13, GLASS_TUBE.z] as [number, number, number] } as const;
const HOT = new THREE.Color(0xff5a1e);
const COOL = new THREE.Color(0x8f9aa5);

/** one molecule in the window: its place from 0 to 1, and what it is now */
export interface Dot {
  x: number;
  y: number;
  a: number;
  kind: 'n2' | 'h2' | 'nh3' | 'gone';
  /** 1 just after it reacted, falling to 0 */
  flash: number;
}
export interface DeskView {
  atm: number;
  celsius: number;
  iron: boolean;
  /** the runs on the graph, the newest last, each with its name; until: how many seconds of it have been drawn */
  runs: { run: Run; name: string; until: number }[];
  dots: readonly Run[];
  molecules: readonly Dot[];
}

const line = (c: C2, colour: string, width: number, pts: [number, number][], dash: number[] = []): void => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.setLineDash(dash);
  c.beginPath();
  for (const p of pts) c.lineTo(...p);
  c.stroke();
  c.setLineDash([]);
};
const TOPMOST = 0.7;

function paintTime(c: C2, w: number, h: number, s: DeskView): void {
  const t = w * 0.041;
  const [x0, x1, y0, y1] = [w * 0.115, w * 0.82, h * 0.17, h * 0.83];
  write(c, 'Ammonia in the gas', w * 0.03, h * 0.075, t * 1.1);
  const X = (v: number): number => x0 + (v / RUN.seconds) * (x1 - x0);
  const Y = (v: number): number => y1 - (v / TOPMOST) * (y1 - y0);
  for (const v of [0, 0.2, 0.4, 0.6]) {
    write(c, `${Math.round(v * 100)}%`, x0 - w * 0.012, Y(v), t * 0.85, { align: 'right' });
    line(c, 'rgba(20,33,58,0.13)', 2, [[x0, Y(v)], [x1, Y(v)]]);
  }
  for (const v of [0, 30, 60, 90, 120]) write(c, String(v), X(v), y1 + h * 0.055, t * 0.85, { align: 'center' });
  write(c, 'time / s', (x0 + x1) / 2, h * 0.955, t * 0.9, { align: 'center' });
  line(c, INK, 3, [[x0, y0], [x0, y1], [x1, y1]]);
  const n = s.runs.length;
  // names beside the ends of the lines, kept apart
  const ends = s.runs.map((r, i) => ({ y: Y(shareAt(r.run, RUN.seconds)), i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) ends[k].y = Math.max(ends[k].y, ends[k - 1].y + t * 1.15);
  s.runs.forEach((r, i) => {
    const colour = COLOURS[COLOURS.length - n + i] ?? COLOURS[0];
    const pts: [number, number][] = [];
    for (let v = 0; v <= r.until + 1e-6; v += 2) pts.push([X(v), Y(shareAt(r.run, v))]);
    if (r.run.iron) {
      const level = equilibrium(r.run.celsius, r.run.atm);
      line(c, colour, 2.5, [[x0, Y(level)], [x1, Y(level)]], [7, 7]);
    }
    if (pts.length > 1) line(c, colour, i === n - 1 ? 6 : 4, pts);
    if (r.until >= RUN.seconds - 1e-6 || i === n - 1) write(c, r.name, x1 + w * 0.015, ends.find((e) => e.i === i)!.y, t * 0.9, { colour, max: w * 0.155 });
  });
}

function paintYield(c: C2, x: number, w: number, h: number, s: DeskView): void {
  const t = w * 0.082;
  const [x0, x1, y0, y1] = [x + w * 0.19, x + w * 0.92, h * 0.2, h * 0.79];
  write(c, 'Yield at equilibrium', x + w * 0.02, h * 0.075, t, { max: w * 0.96 });
  const X = (v: number): number => x0 + (v / PRESSURE.max) * (x1 - x0);
  const Y = (v: number): number => y1 - (v / TOPMOST) * (y1 - y0);
  for (const v of [0, 0.2, 0.4, 0.6]) {
    write(c, `${Math.round(v * 100)}%`, x0 - w * 0.02, Y(v), t * 0.8, { align: 'right' });
    line(c, 'rgba(20,33,58,0.13)', 2, [[x0, Y(v)], [x1, Y(v)]]);
  }
  for (const v of [0, 200, 400]) write(c, String(v), X(v), y1 + h * 0.065, t * 0.8, { align: 'center' });
  write(c, 'pressure / atm', (x0 + x1) / 2, h * 0.94, t * 0.85, { align: 'center' });
  line(c, INK, 3, [[x0, y0], [x0, y1], [x1, y1]]);
  const curve = (celsius: number): [number, number][] => {
    const pts: [number, number][] = [[X(0), Y(0)]];
    for (let p = 4; p <= PRESSURE.max; p += 12) pts.push([X(p), Y(equilibrium(celsius, p))]);
    return pts;
  };
  for (const v of [350, 450, 550]) {
    const now = v === s.celsius;
    line(c, now ? '#c2452a' : '#a9b3c2', now ? 5 : 3, curve(v));
    write(c, `${v} °C`, X(PRESSURE.max * 0.98), Y(equilibrium(v, PRESSURE.max * 0.86)) - t * (v === 350 ? 0.55 : 0.85), t * 0.72, { align: 'right', colour: now ? '#c2452a' : '#5b6577' });
  }
  if (![350, 450, 550].includes(s.celsius)) {
    line(c, '#c2452a', 5, curve(s.celsius));
    write(c, `${s.celsius} °C`, X(PRESSURE.max * 0.3), Y(equilibrium(s.celsius, PRESSURE.max * 0.3)) - t * 0.75, t * 0.72, { align: 'right', colour: '#c2452a' });
  }
  for (const d of s.dots) ball(c, X(d.atm), Y(equilibrium(d.celsius, d.atm)), t * 0.24, '#1d5fa8');
  ball(c, X(s.atm), Y(equilibrium(s.celsius, s.atm)), t * 0.34, '#c2452a');
}

/** the window: a cylinder with a piston on it. Twice the pressure, half the room. */
function paintMolecules(c: C2, w: number, h: number, s: DeskView): void {
  const t = w * 0.09;
  write(c, 'In the converter', w * 0.05, h * 0.075, t, { max: w * 0.9 });
  const [x0, x1, y0, y1] = [w * 0.08, w * 0.92, h * 0.16, h * 0.8];
  // 50 atm would need eight times the room of 400: the window's least pressure fills it, and the highest a quarter
  const room = Math.min(1, 100 / s.atm);
  const lid = y1 - (y1 - y0) * (0.12 + 0.88 * room);
  c.fillStyle = '#e4eef5';
  c.fillRect(x0, lid, x1 - x0, y1 - lid);
  c.fillStyle = '#8c98a6';
  c.fillRect(x0, lid - h * 0.035, x1 - x0, h * 0.035);
  c.fillRect((x0 + x1) / 2 - w * 0.03, h * 0.115, w * 0.06, lid - h * 0.13);
  line(c, INK, 4, [[x0, y0 - h * 0.02], [x0, y1], [x1, y1], [x1, y0 - h * 0.02]]);
  const r = w * 0.026;
  for (const m of s.molecules) {
    if (m.kind === 'gone') continue;
    const x = x0 + r * 2.4 + m.x * (x1 - x0 - r * 4.8);
    const y = lid + r * 2.2 + m.y * (y1 - lid - r * 4.4);
    const [dx, dy] = [Math.cos(m.a), Math.sin(m.a)];
    if (m.flash > 0) {
      c.fillStyle = `rgba(255,170,40,${0.55 * m.flash})`;
      c.beginPath();
      c.arc(x, y, r * (2 + 2.5 * (1 - m.flash)), 0, Math.PI * 2);
      c.fill();
    }
    if (m.kind === 'h2') for (const k of [-1, 1]) ball(c, x + dx * r * 0.55 * k, y + dy * r * 0.55 * k, r * 0.66, '#ffffff');
    if (m.kind === 'n2') for (const k of [-1, 1]) ball(c, x + dx * r * 0.75 * k, y + dy * r * 0.75 * k, r, '#2f6fd8');
    if (m.kind === 'nh3') {
      for (let k = 0; k < 3; k++) ball(c, x + Math.cos(m.a + (k * Math.PI * 2) / 3) * r * 1.15, y + Math.sin(m.a + (k * Math.PI * 2) / 3) * r * 1.15, r * 0.66, '#ffffff');
      ball(c, x, y, r, '#2f6fd8');
    }
  }
  // the key
  const y = h * 0.9;
  for (const k of [-1, 1]) ball(c, w * 0.09 + k * r * 0.75, y, r, '#2f6fd8');
  write(c, 'N₂', w * 0.155, y, t * 0.8);
  for (const k of [-1, 1]) ball(c, w * 0.385 + k * r * 0.55, y, r * 0.66, '#ffffff');
  write(c, 'H₂', w * 0.435, y, t * 0.8);
  for (let k = 0; k < 3; k++) ball(c, w * 0.67 + Math.cos(0.5 + (k * Math.PI * 2) / 3) * r * 1.15, y + Math.sin(0.5 + (k * Math.PI * 2) / 3) * r * 1.15, r * 0.66, '#ffffff');
  ball(c, w * 0.67, y, r, '#2f6fd8');
  write(c, 'NH₃', w * 0.74, y, t * 0.8);
}

export const paintDesk = (s: DeskView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const half = h * 0.5;
  paintTime(c, w, half, s);
  c.fillStyle = 'rgba(20,33,58,0.25)';
  c.fillRect(0, half - 1, w, 3);
  c.fillRect(w * 0.42, half, 3, half);
  c.save();
  c.translate(0, half);
  paintMolecules(c, w * 0.42, half, s);
  paintYield(c, w * 0.43, w * 0.57, half, s);
  c.restore();
};

export type DeskRig = BenchRig & { pose(s: { atm: number; celsius: number; iron: THREE.Vector3; press: number; heat: number; go: number }): void };

const hand = (r: number, colour: number): Piece[] => [
  [new THREE.TorusGeometry(r, 0.016, 10, 32), colour],
  ...[0, 1, 2].map((i): Piece => [new THREE.BoxGeometry(r * 2, 0.018, 0.014).rotateZ((i * Math.PI) / 3), colour]),
  [new THREE.SphereGeometry(0.026, 12, 8).translate(0, r, 0.012), 0xfff4d8],
];
const needle: Piece[] = [[new THREE.BoxGeometry(0.01, 0.075, 0.006).translate(0, 0.03, 0), 0xc2452a]];
const at = (v: number, r: { min: number; max: number }): number => ((v - r.min) / (r.max - r.min) - 0.5) * -4.2;

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const idle: DeskView = { atm: 200, celsius: 450, iron: true, runs: [{ run: { atm: 200, celsius: 450, iron: true }, name: '200 atm', until: RUN.seconds }], dots: [], molecules: [] };
  const G = GLASS_TUBE;
  const b = buildBench(kit, {
    name: 'chem-ammonia',
    width: 1.8,
    depth: 0.7,
    top: TOP,
    colour: 0x7b4bb3,
    board: { high: 3.14, colour: 0x3c2560, title: 'The ammonia plant: control desk' },
    parts: {
      pressure: hand(WHEELS.r, 0x2f6fd8),
      heat: hand(WHEELS.r, 0xd9482f),
      n1: needle,
      n2: needle,
      basket: [
        [new THREE.CylinderGeometry(0.075, 0.075, 0.1, 18, 1, true), 0x9aa3aa],
        [new THREE.CylinderGeometry(0.07, 0.07, 0.085, 16), 0x4a4038],
        ...Array.from({ length: 14 }, (_, i): Piece => [new THREE.DodecahedronGeometry(0.02).translate(Math.cos(i * 2.4) * 0.016 * Math.sqrt(i), 0.05 + (i % 3) * 0.005, Math.sin(i * 2.4) * 0.016 * Math.sqrt(i)), i % 2 ? 0x5a4d42 : 0x3b332d]),
        [new THREE.TorusGeometry(0.06, 0.006, 6, 20, Math.PI).translate(0, 0.05, 0), 0xc9d0d6],
      ],
      go: [[new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24).rotateX(Math.PI / 2 - 0.5), 0x2aa765]],
      ring: [[new THREE.TorusGeometry(G.r + 0.012, 0.02, 10, 36).rotateX(Math.PI / 2), 0xffffff]],
    },
    glass: { tube: [[new THREE.CylinderGeometry(G.r, G.r, G.h, 32, 1, true).translate(0, G.h / 2, 0), 0xe0f1f7], [new THREE.SphereGeometry(G.r, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0, G.h, 0), 0xe0f1f7]] },
    grips: { pressure: [0.34, 0.34, 0.12], heat: [0.34, 0.34, 0.12], basket: [0.2, 0.2, 0.2], go: [0.14, 0.12, 0.12] },
    screen: { x: 0, y: 2.2, w: 1.7, h: 1.68, px: 460, idle: paintDesk(idle) },
    shot: { position: [0, 2.05, 4.25], target: [0, 1.93, -0.2], fov: 38 },
  });
  for (const x of [WHEELS.pressure, WHEELS.heat]) {
    kit.steel.cyl(0.022, 0.03, WHEELS.y - TOP, x, TOP, WHEELS.z - 0.03, 0x8c949e, 10);
    // the dial behind each wheel
    kit.paint.add(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 28).rotateX(Math.PI / 2).translate(x, TOP + 0.36, -0.12), 0x30363d);
    kit.paint.add(new THREE.CylinderGeometry(0.105, 0.105, 0.032, 28).rotateX(Math.PI / 2).translate(x, TOP + 0.36, -0.118), 0xf7f8f6);
    kit.steel.box(0.04, 0.26, 0.04, x, TOP + 0.13, -0.14, 0x8c949e);
  }
  plate(kit, 'Pressure', WHEELS.pressure, TOP - 0.115, 0.7 / 2 - 0.02, 0.36, 0.07);
  plate(kit, 'Temperature', WHEELS.heat, TOP - 0.115, 0.7 / 2 - 0.02, 0.4, 0.07);
  kit.paint.cyl(0.17, 0.19, 0.05, G.x, TOP, G.z, 0x4a515a, 28);
  kit.paint.box(0.24, 0.06, 0.12, -0.27, TOP + 0.03, 0.16, 0x4a515a);
  const rig = b.rig as DeskRig;
  const colour = new THREE.Color();
  rig.pose = (s) => {
    rig.works.at('pressure', WHEELS.pressure, WHEELS.y, WHEELS.z, 0, 0, -s.press);
    rig.works.at('heat', WHEELS.heat, WHEELS.y, WHEELS.z, 0, 0, -s.heat);
    rig.works.at('n1', WHEELS.pressure, TOP + 0.36, -0.095, 0, 0, at(s.atm, PRESSURE));
    rig.works.at('n2', WHEELS.heat, TOP + 0.36, -0.095, 0, 0, at(s.celsius, HEAT));
    rig.works.at('basket', s.iron.x, s.iron.y, s.iron.z);
    rig.works.at('go', -0.27, TOP + 0.085 - s.go * 0.012, 0.17);
    rig.works.at('ring', G.x, TOP + 0.07, G.z);
    colour.copy(COOL).lerp(HOT, (s.celsius - 300) / 270);
    rig.works.tint('ring', colour);
    rig.glass!.at('tube', G.x, TOP + 0.05, G.z);
  };
  rig.pose({ atm: 200, celsius: 450, iron: new THREE.Vector3(...BASKET.rest), press: 0, heat: 0, go: 0 });
  rig.grip('pressure', WHEELS.pressure, WHEELS.y, WHEELS.z);
  rig.grip('heat', WHEELS.heat, WHEELS.y, WHEELS.z);
  rig.grip('basket', ...BASKET.rest);
  rig.grip('go', -0.27, TOP + 0.08, 0.17);
  return b.exhibit();
}
