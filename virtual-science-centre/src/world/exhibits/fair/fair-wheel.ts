// Fun fair, station 9: a prize wheel that can be spun one time or a hundred. Over it a screen draws the share of wins after
// every spin, or how often a round of ten spins gave 0, 1, 2 … wins, beside what the binomial distribution says.
import { CHANCE, expected, MOST, ROUND, WHEEL } from '../../../stations/sims/fair/fair-wheel.model';
import type { Exhibit } from '../../../core/types';
import { ball, type BenchRig, buildBench, INK, type Paint, plate, sheet, write } from '../../bench';
import type { ExhibitKit } from '../../hall';
import { pointerPieces, wheelPieces } from '../../fair/prizewheel';

const TOP = 0.86;
export const DISC = { r: 0.52, x: 0, y: 1.47, z: -0.2 } as const;
const [GREEN, BLUE, RED] = ['#1f9a55', '#1d5fa8', '#d9412f'];

export interface WheelView {
  mode: 'spins' | 'rounds';
  spins: number;
  share: number | null;
  line: readonly { n: number; f: number }[];
  tally: readonly number[];
  rounds: number;
  last: number | null;
}

const axes = (c: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number): void => {
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x0, y1);
  c.lineTo(x1, y1);
  c.stroke();
};

export const paintWheel = (s: WheelView): Paint => (c, w, h) => {
  sheet(c, w, h);
  const t = h * 0.075;
  const [x0, x1, y0, y1] = [w * 0.13, w * 0.96, h * 0.21, h * 0.82];
  if (s.mode === 'spins') {
    write(c, 'Share of wins', w * 0.03, h * 0.09, t, { max: w * 0.6 });
    write(c, s.share === null ? 'no spins yet' : `${s.share.toFixed(3)} after ${s.spins}`, w * 0.97, h * 0.09, t, { align: 'right', colour: GREEN, max: w * 0.36 });
    // 1 to 2000 spins, each step of the scale ten times as many
    const X = (n: number): number => x0 + (Math.log10(n) / Math.log10(MOST.spins)) * (x1 - x0);
    const Y = (f: number): number => y1 - f * (y1 - y0);
    axes(c, x0, x1, y0, y1);
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      write(c, f === 0 || f === 1 ? String(f) : String(f), x0 - w * 0.012, Y(f), t * 0.8, { align: 'right' });
      c.fillStyle = 'rgba(20,33,58,0.12)';
      c.fillRect(x0, Y(f) - 1, x1 - x0, 2);
    }
    for (const n of [1, 10, 100, 1000]) {
      write(c, String(n), X(n), y1 + h * 0.055, t * 0.8, { align: 'center' });
      c.fillStyle = INK;
      c.fillRect(X(n) - 1, y1 - 5, 2, 10);
    }
    write(c, 'number of spins', (x0 + x1) / 2, h * 0.955, t * 0.8, { align: 'center' });
    c.setLineDash([12, 9]);
    c.strokeStyle = RED;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x0, Y(CHANCE));
    c.lineTo(x1, Y(CHANCE));
    c.stroke();
    c.setLineDash([]);
    write(c, 'probability ¼', x1, Y(CHANCE) + h * 0.055, t * 0.85, { align: 'right', colour: RED });
    if (s.line.length) {
      c.strokeStyle = GREEN;
      c.lineWidth = 5;
      c.lineJoin = 'round';
      c.beginPath();
      for (const p of s.line) c.lineTo(X(p.n), Y(p.f));
      c.stroke();
      const e = s.line[s.line.length - 1];
      ball(c, X(e.n), Y(e.f), h * 0.02, GREEN);
    }
    return;
  }
  write(c, 'Wins in a round of ten spins', w * 0.03, h * 0.09, t, { max: w * 0.62 });
  write(c, `${s.rounds} round${s.rounds === 1 ? '' : 's'}`, w * 0.97, h * 0.09, t, { align: 'right', colour: BLUE });
  const step = (x1 - x0) / (ROUND + 1);
  const Y = (f: number): number => y1 - (Math.min(f, 0.5) / 0.5) * (y1 - y0);
  for (const f of [0, 10, 20, 30, 40, 50]) {
    write(c, `${f}%`, x0 - w * 0.012, Y(f / 100), t * 0.72, { align: 'right' });
    c.fillStyle = 'rgba(20,33,58,0.12)';
    c.fillRect(x0, Y(f / 100) - 1, x1 - x0, 2);
  }
  for (let k = 0; k <= ROUND; k++) {
    const x = x0 + (k + 0.5) * step;
    write(c, String(k), x, y1 + h * 0.055, t * 0.8, { align: 'center' });
    const f = s.rounds ? s.tally[k] / s.rounds : 0;
    if (f > 0) {
      c.fillStyle = k === s.last ? '#4f97d8' : '#8fbfe8';
      c.fillRect(x - step * 0.38, Y(f), step * 0.76, y1 - Y(f));
      c.strokeStyle = BLUE;
      c.lineWidth = 2;
      c.strokeRect(x - step * 0.38, Y(f), step * 0.76, y1 - Y(f));
    }
  }
  for (let k = 0; k <= ROUND; k++) ball(c, x0 + (k + 0.5) * step, Y(expected(k)), h * 0.019, RED);
  axes(c, x0, x1, y0, y1);
  write(c, 'number of wins', (x0 + x1) / 2, h * 0.955, t * 0.8, { align: 'center' });
  ball(c, w * 0.6, h * 0.25, h * 0.019, RED);
  write(c, 'binomial, B(10, ¼)', w * 0.625, h * 0.25, t * 0.85, { colour: RED, max: w * 0.34 });
};

export type WheelRig = BenchRig & { pose(angle: number): void };

export function build(kit: ExhibitKit): Exhibit<BenchRig> {
  const idle: WheelView = { mode: 'spins', spins: 0, share: null, line: [], tally: [], rounds: 0, last: null };
  const b = buildBench(kit, {
    name: 'fair-wheel',
    width: 1.7,
    depth: 0.6,
    top: TOP,
    colour: 0x7a2a86,
    board: { high: 3.02, colour: 0x4b1d57, title: 'Is the prize wheel fair?' },
    parts: { wheel: wheelPieces(DISC.r, WHEEL.sectors, WHEEL.wins), pointer: pointerPieces() },
    grips: { wheel: [DISC.r * 2, DISC.r * 2, 0.16] },
    screen: { x: 0, y: 2.52, w: 1.6, h: 0.82, px: 480, idle: paintWheel(idle) },
    shot: { position: [0, 2.05, 3.55], target: [0, 1.9, -0.2], fov: 38 },
  });
  kit.paint.box(0.1, DISC.y - TOP, 0.08, DISC.x, TOP + (DISC.y - TOP) / 2, DISC.z - 0.06, 0x30333a);
  plate(kit, '3 of 12 sectors win', 0, TOP - 0.115, 0.6 / 2 - 0.02, 0.62, 0.07);
  const rig = b.rig as WheelRig;
  rig.pose = (angle) => {
    rig.works.at('wheel', DISC.x, DISC.y, DISC.z + 0.05, 0, 0, angle);
    rig.works.at('pointer', DISC.x, DISC.y + DISC.r * 0.9, DISC.z + 0.06, 0, 0, 0, 0.85);
  };
  rig.pose(0.2);
  rig.grip('wheel', DISC.x, DISC.y, DISC.z + 0.05);
  return b.exhibit();
}
