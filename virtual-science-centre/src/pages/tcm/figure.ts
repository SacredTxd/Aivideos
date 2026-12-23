// The figure of the acupuncture chart, drawn in code on a canvas: front and back, and close pictures of an arm and a
// foot. Everything is measured in cun, 75 to the figure's height, so the points and lines can be placed by the
// measures of the standard. The chart on the wall of the hall and the chart page share these drawings.
import { CHANNELS, POINTS, REGIONS, type ChannelId, type DrawingId, type RegionId } from './points';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
const TAU = Math.PI * 2;

export const INK = '#4a2f1d';
const SKIN = ['#f7dfbd', '#eec798', '#d9a672'] as const;

/** A smooth line through the points; closed shapes join up. */
function curve(c: C, pts: readonly P[], closed = false): void {
  const n = pts.length;
  const at = (i: number): P => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
  if (closed) c.closePath();
}
const mirror = (pts: readonly P[]): P[] => pts.map(([x, y]) => [-x, y] as const);

function line(c: C, pts: readonly P[], width: number, colour: string): void {
  c.strokeStyle = colour;
  c.lineWidth = width;
  curve(c, pts);
  c.stroke();
}
const both = (c: C, pts: readonly P[], width: number, colour: string): void => {
  line(c, pts, width, colour);
  line(c, mirror(pts), width, colour);
};

/** A soft shaded patch: darker for hollows, lighter for what stands out. */
function patch(c: C, x: number, y: number, rx: number, ry: number, colour: string, turn = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, colour);
  g.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)'));
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
const SHADE = 'rgba(140,82,38,0.34)';
const LIGHT = 'rgba(255,244,222,0.6)';
const DETAIL = 'rgba(98,56,28,0.55)';

/** Fills an outline as rounded flesh: a base colour, a darker rim laid on in thin coats, and an ink line. */
function flesh(c: C, trace: () => void, x0: number, x1: number, rim: number, ink: number): void {
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, SKIN[1]);
  g.addColorStop(0.4, SKIN[0]);
  g.addColorStop(1, SKIN[1]);
  trace();
  c.fillStyle = g;
  c.fill();
  c.save();
  trace();
  c.clip();
  for (let i = 0; i < 7; i++) {
    trace();
    c.strokeStyle = 'rgba(156,92,44,0.085)';
    c.lineWidth = rim * 2 * (1 - i / 7.5);
    c.stroke();
  }
  c.restore();
  trace();
  c.strokeStyle = INK;
  c.lineWidth = ink;
  c.stroke();
}

/* ------------------------------------------------------------------ the whole figure */

// the right-hand half of the outline, from the top of the head round the arm to the inside of the leg; the palms
// face forward, so the thumbs point away from the body
const HALF: readonly P[] = [
  [0, 0], [1.9, 0.35], [3.05, 1.6], [3.5, 3.4], [3.42, 4.9], [3.3, 6.5], [2.85, 8], [1.95, 9.3], [1.95, 10.6], [2.5, 11.5],
  [4.6, 12.3], [7.3, 12.95], [9.4, 13.9], [10.5, 15.8], [11.2, 18.8], [12.3, 22.6], [13.5, 25.4], [15.2, 28.4], [16.8, 32.6], [18.15, 36.9],
  [19.3, 38.4], [20.9, 40.2], [22.1, 42.3], [21.7, 43], [20.8, 42.2], [19.9, 41.2],
  [20.4, 43.2], [21, 45.4], [20.6, 46], [20.3, 46.7], [19.7, 46.9], [19.1, 46.9], [18.5, 46.6], [17.7, 45.4], [17.2, 43.8],
  [16.5, 41.2], [15.9, 38.1], [13.9, 33.2], [12.3, 29.2], [11.4, 26.4], [10, 22.4], [8.9, 19.4], [8.3, 18],
  [8.1, 19.6], [7.5, 23], [6.6, 26.6], [6.95, 30], [7.9, 33.6], [8.3, 37.5], [7.95, 43], [7, 49], [6.2, 53.4], [6.5, 56.8],
  [6.85, 60.6], [6.2, 65.8], [5.35, 70.4], [5.3, 72.3], [5.8, 74], [6.7, 75.9], [6.5, 76.9], [5.3, 77.2], [4, 77], [3.35, 75.6], [3.25, 72.6],
  [3.2, 70.2], [2.65, 65.6], [2.05, 60.8], [2.3, 57], [2.5, 53.6], [1.95, 48.6], [1.25, 43], [0.55, 38.6], [0, 36.6],
];
const OUTLINE: readonly P[] = [...HALF, ...mirror(HALF.slice(1, -1)).reverse()];

/** the size of the figure's drawing: from -HALF_WIDTH to HALF_WIDTH, and from 0 to HEIGHT */
export const HALF_WIDTH = 22.6;
export const HEIGHT = 77.6;

function body(c: C, back: boolean): void {
  // the ears stand behind the head
  for (const s of [-1, 1]) {
    c.fillStyle = SKIN[1];
    c.beginPath();
    c.ellipse(s * 3.55, 5.5, 0.5, 1.05, s * -0.12, 0, TAU);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.13;
    c.stroke();
  }
  flesh(c, () => curve(c, OUTLINE, true), -14, 14, 1.5, 0.17);
  c.save();
  curve(c, OUTLINE, true);
  c.clip();
  c.lineCap = 'round';
  // the parting of the fingers
  for (const [ax, ay, bx, by] of [[18.05, 42.6, 18.9, 46.6], [18.75, 42.4, 19.7, 46.8], [19.3, 42.1, 20.45, 46.2]] as const) both(c, [[ax, ay], [bx, by]], 0.1, DETAIL);
  if (back) rearDetail(c);
  else frontDetail(c);
  // shorts
  c.fillStyle = '#8ea3a6';
  c.beginPath();
  c.moveTo(-9, 31.6);
  c.quadraticCurveTo(0, back ? 30.7 : 32.9, 9, 31.6);
  c.lineTo(9.4, 42.8);
  c.quadraticCurveTo(5, 43.9, 0.95, 42.9);
  c.lineTo(0, 38.4);
  c.lineTo(-0.95, 42.9);
  c.quadraticCurveTo(-5, 43.9, -9.4, 42.8);
  c.closePath();
  c.fill();
  c.strokeStyle = '#55686c';
  c.lineWidth = 0.13;
  c.stroke();
  for (const s of [-1, 1]) {
    line(c, [[s * 5.6, 34], [s * 4.4, 38.5], [s * 4.6, 42.6]], 0.12, 'rgba(62,84,90,0.5)');
    patch(c, s * 7.8, 37.5, 1.6, 6, 'rgba(48,68,74,0.4)');
  }
  line(c, [[0, 33.2], [0, 38.4]], 0.13, 'rgba(62,84,90,0.65)');
  c.restore();
  curve(c, OUTLINE, true);
  c.strokeStyle = INK;
  c.lineWidth = 0.17;
  c.stroke();
}

function frontDetail(c: C): void {
  // hair: a short cap with the hairline 2.4 cun below the top
  c.fillStyle = '#3b2a20';
  c.beginPath();
  c.moveTo(-4, 5);
  c.lineTo(-4, -1);
  c.lineTo(4, -1);
  c.lineTo(4, 5);
  c.lineTo(3.18, 4.7);
  c.bezierCurveTo(3.1, 3.2, 2.5, 2.4, 0.6, 2.35);
  c.bezierCurveTo(-1.6, 2.2, -2.9, 2.9, -3.18, 4.7);
  c.closePath();
  c.fill();
  // the face
  patch(c, 0, 8.6, 1.7, 0.8, LIGHT);
  patch(c, 0, 4, 1.7, 0.9, LIGHT);
  for (const s of [-1, 1]) {
    line(c, [[s * 0.65, 4.62], [s * 1.4, 4.28], [s * 2.2, 4.62]], 0.2, '#4a3426');
    c.fillStyle = '#fffaf0';
    c.beginPath();
    c.moveTo(s * 0.72, 5.42);
    c.quadraticCurveTo(s * 1.35, 4.92, s * 2.08, 5.36);
    c.quadraticCurveTo(s * 1.4, 5.78, s * 0.72, 5.42);
    c.fill();
    c.fillStyle = '#2d1c14';
    c.beginPath();
    c.arc(s * 1.4, 5.34, 0.25, 0, TAU);
    c.fill();
    line(c, [[s * 0.7, 5.42], [s * 1.35, 4.98], [s * 2.12, 5.34]], 0.1, INK);
    patch(c, s * 1.9, 6.9, 0.9, 0.8, 'rgba(222,120,84,0.28)');
    line(c, [[s * 1.0, 6.3], [s * 1.3, 6.75], [s * 1.55, 7.3], [s * 1.65, 7.8]], 0.05, 'rgba(98,56,28,0.35)');
  }
  patch(c, 0.55, 6.1, 0.4, 0.9, 'rgba(140,82,38,0.26)');
  line(c, [[0.32, 5.4], [0.42, 6.3], [0.72, 6.75], [0.5, 7], [0.15, 6.95]], 0.09, DETAIL);
  line(c, [[-0.72, 6.75], [-0.5, 7], [-0.15, 6.95]], 0.09, DETAIL);
  for (const s of [-1, 1]) line(c, [[s * 0.13, 7.1], [s * 0.16, 7.55]], 0.05, 'rgba(98,56,28,0.4)');
  c.fillStyle = '#c9785e';
  c.beginPath();
  c.moveTo(-1.02, 8.02);
  c.quadraticCurveTo(-0.4, 7.62, 0, 7.76);
  c.quadraticCurveTo(0.4, 7.62, 1.02, 8.02);
  c.quadraticCurveTo(0, 8.62, -1.02, 8.02);
  c.fill();
  line(c, [[-1.02, 8.02], [0, 8.06], [1.02, 8.02]], 0.07, '#7c3a2a');
  // neck, collar bones, chest and belly
  patch(c, 0, 10.2, 2.4, 1, SHADE);
  both(c, [[0.55, 12.9], [3, 12.55], [6.6, 13.1]], 0.12, DETAIL);
  both(c, [[1.8, 10], [1.1, 11.7], [0.55, 12.7]], 0.09, 'rgba(98,56,28,0.35)');
  line(c, [[0, 13.4], [0, 21]], 0.09, 'rgba(98,56,28,0.35)');
  both(c, [[0.4, 21.1], [3.4, 21.3], [6.6, 19.6], [7.8, 17.8]], 0.1, 'rgba(98,56,28,0.42)');
  for (const s of [-1, 1]) {
    patch(c, s * 3.6, 17, 3.2, 3, LIGHT);
    patch(c, s * 4, 21.4, 3.4, 0.9, SHADE);
    c.fillStyle = 'rgba(176,96,66,0.55)';
    c.beginPath();
    c.arc(s * 4, 18.9, 0.34, 0, TAU);
    c.fill();
    patch(c, s * 4.4, 27, 1.1, 5, SHADE, s * 0.08);
  }
  both(c, [[0.7, 21.7], [2.6, 23.4], [4.2, 26]], 0.08, 'rgba(98,56,28,0.3)');
  line(c, [[0, 22], [0, 28.8]], 0.09, 'rgba(98,56,28,0.4)');
  c.fillStyle = 'rgba(92,48,22,0.75)';
  c.beginPath();
  c.ellipse(0, 29.6, 0.2, 0.32, 0, 0, TAU);
  c.fill();
  // arms: the elbow crease and the wrist crease
  both(c, [[11.7, 26.4], [12.7, 26.3], [13.6, 25.7]], 0.1, DETAIL);
  both(c, [[16.1, 38], [17.2, 37.7], [18.2, 37.2]], 0.1, DETAIL);
  both(c, [[18.4, 38.6], [18.2, 40.4], [19, 42]], 0.08, 'rgba(98,56,28,0.4)');
  // legs: thigh muscles, kneecap, shin
  for (const s of [-1, 1]) {
    patch(c, s * 4.8, 46.5, 1.8, 5, LIGHT);
    patch(c, s * 4.35, 52.9, 1.35, 1.6, LIGHT);
    patch(c, s * 5.3, 61.5, 1, 5, LIGHT);
    patch(c, s * 3.2, 62, 0.8, 5, SHADE);
  }
  both(c, [[3.2, 51.8], [4.35, 51], [5.5, 51.8]], 0.09, 'rgba(98,56,28,0.45)');
  both(c, [[3.4, 53.9], [4.35, 54.9], [5.3, 53.9]], 0.1, DETAIL);
  both(c, [[4.35, 55.6], [4.45, 62], [4.3, 69.5]], 0.08, 'rgba(98,56,28,0.4)');
  both(c, [[3.4, 71.6], [3.65, 72.3], [3.5, 72.9]], 0.09, DETAIL);
  both(c, [[5.15, 72], [4.95, 72.7], [5.15, 73.3]], 0.09, DETAIL);
  for (const x of [4.6, 5.15, 5.65, 6.1]) both(c, [[x - 0.05, 75.8], [x + 0.08, 77]], 0.08, DETAIL);
}

function rearDetail(c: C): void {
  c.fillStyle = '#3b2a20';
  c.beginPath();
  c.moveTo(-4.2, -1);
  c.lineTo(4.2, -1);
  c.lineTo(3.5, 5.2);
  c.bezierCurveTo(3.1, 7, 2.6, 8.2, 1.7, 8.75);
  c.quadraticCurveTo(0, 9.35, -1.7, 8.75);
  c.bezierCurveTo(-2.6, 8.2, -3.1, 7, -3.5, 5.2);
  c.closePath();
  c.fill();
  for (let i = -3; i <= 3; i++) line(c, [[i * 0.35, 0.6], [i * 0.85, 4.4], [i * 0.5, 8.6]], 0.06, 'rgba(150,120,96,0.3)');
  both(c, [[0.9, 9.2], [1.1, 11], [2.2, 12.6]], 0.09, 'rgba(98,56,28,0.35)');
  // the spine: the knob of the seventh neck bone, then a groove with a mark for each bone
  patch(c, 0, 12.3, 0.8, 0.6, LIGHT);
  c.strokeStyle = DETAIL;
  c.lineWidth = 0.1;
  c.beginPath();
  c.ellipse(0, 12.25, 0.42, 0.32, 0, 0, TAU);
  c.stroke();
  line(c, [[0, 13.2], [0, 31]], 0.12, 'rgba(98,56,28,0.45)');
  for (let i = 0; i < 17; i++) line(c, [[-0.32, 13.7 + i * 1.03], [0, 13.85 + i * 1.03], [0.32, 13.7 + i * 1.03]], 0.08, 'rgba(98,56,28,0.4)');
  // shoulder blades and the long muscles of the back
  for (const s of [-1, 1]) {
    patch(c, s * 4.3, 17, 2.4, 3, LIGHT);
    patch(c, s * 1.5, 25, 1, 6.5, LIGHT);
    patch(c, s * 3.2, 26, 1, 6, SHADE);
  }
  both(c, [[3.1, 14.6], [2.9, 18], [3.6, 21], [5, 21.2], [6.8, 18]], 0.1, 'rgba(98,56,28,0.45)');
  both(c, [[3.1, 14.6], [5.4, 14.4], [8.2, 14.6]], 0.09, 'rgba(98,56,28,0.4)');
  both(c, [[5.2, 23], [4, 27], [2.4, 30.8]], 0.08, 'rgba(98,56,28,0.32)');
  // elbows and wrists
  both(c, [[11.9, 25.2], [12.6, 25.9], [13.2, 25.2]], 0.1, DETAIL);
  both(c, [[16.1, 37.9], [17.2, 37.7], [18.2, 37.1]], 0.09, 'rgba(98,56,28,0.45)');
  for (const x of [17.6, 18.3, 18.95, 19.6]) both(c, [[x - 0.2, 42.1], [x, 41.8], [x + 0.22, 42]], 0.07, DETAIL);
  // the back of the knees, calves and heels
  for (const s of [-1, 1]) {
    patch(c, s * 4.8, 47, 1.8, 5, LIGHT);
    patch(c, s * 4.3, 54.2, 1.2, 1.1, SHADE);
    patch(c, s * 3.5, 59.5, 0.95, 4, LIGHT);
    patch(c, s * 5.5, 59.5, 0.95, 4, LIGHT);
  }
  both(c, [[2.9, 54.4], [4.3, 54.1], [5.7, 54.4]], 0.11, DETAIL);
  both(c, [[4.4, 56.5], [4.55, 61], [4.4, 64.5]], 0.09, 'rgba(98,56,28,0.42)');
  both(c, [[2.6, 63.6], [3.6, 65.4], [4.4, 64.5], [5.3, 65.2], [6.2, 63.2]], 0.08, 'rgba(98,56,28,0.35)');
  both(c, [[3.95, 67.5], [3.95, 71], [3.6, 74]], 0.08, 'rgba(98,56,28,0.45)');
  both(c, [[4.75, 67.5], [4.75, 71], [5.1, 74]], 0.08, 'rgba(98,56,28,0.45)');
  both(c, [[3.4, 75.9], [4.4, 76.5], [5.6, 75.9]], 0.09, DETAIL);
}

/* ------------------------------------------------------------------ the channels on the figure */

/** Simplified courses, on the right-hand half; the ones on the midline are not doubled. */
const COURSES: { on: 'front' | 'rear'; channel: ChannelId; pts: readonly P[]; single?: boolean }[] = [
  { on: 'front', channel: 'CV', single: true, pts: [[0, 36.4], [0, 29.6], [0, 18.9], [0, 12.6], [0, 8.9]] },
  { on: 'front', channel: 'KI', pts: [[2.9, 72], [2.75, 68], [2.3, 60], [2.55, 53.6], [1.7, 45], [0.9, 37]] },
  { on: 'front', channel: 'KI', pts: [[0.55, 35.6], [0.55, 29], [0.55, 22.4], [2, 20.4], [2, 13.6]] },
  { on: 'front', channel: 'ST', pts: [[1.35, 5.9], [1.5, 7.9], [2.3, 8.3], [1.5, 10.2], [1.5, 12.2], [4, 13], [4, 18.9], [3.9, 21], [2, 22.6], [2, 29.6], [2, 34.6], [3.4, 36], [5.6, 41], [5.2, 50.6], [5, 54.9], [5.25, 57.9], [4.95, 65], [4.3, 72.4], [4.9, 76.8]] },
  { on: 'front', channel: 'SP', pts: [[3.6, 76.6], [3.45, 72.4], [3.3, 69], [2.5, 60], [2.9, 54.6], [3, 46], [3.8, 36.6], [4, 33], [4, 24], [6, 20.6], [6, 15.2], [7, 19.6]] },
  { on: 'front', channel: 'LR', pts: [[4.1, 76.4], [3.95, 73.2], [3.6, 67], [2.8, 58], [2.7, 53], [2.4, 46], [2.6, 38], [5.2, 30], [6.9, 25.4], [4, 22.2]] },
  { on: 'front', channel: 'GB', pts: [[7.6, 20.4], [6.9, 24.6], [6.9, 29.6], [7.7, 35], [7.7, 43], [6.5, 51], [6.2, 56.6], [6.4, 61], [5.5, 69], [5.2, 72.6], [5.9, 76.6]] },
  { on: 'front', channel: 'LU', pts: [[6, 14.8], [8.6, 16.4], [10.6, 20.4], [12.9, 26], [15.8, 32], [17.7, 36.9], [21.6, 42.4]] },
  { on: 'front', channel: 'PC', pts: [[5, 18.9], [8.2, 17], [10.3, 21.4], [12.5, 26.4], [15.2, 32.6], [17.1, 37.6], [19.1, 46.4]] },
  { on: 'front', channel: 'HT', pts: [[8.6, 18.4], [10.2, 22], [11.9, 26.5], [14.3, 32.8], [16.3, 37.8], [17.7, 45]] },
  { on: 'front', channel: 'LI', pts: [[13.4, 25.6], [10.7, 18.8], [9.1, 14.6], [5, 13], [2.3, 12], [1.7, 10.4], [1.95, 8.9], [1.3, 6.75]] },
  { on: 'rear', channel: 'GV', single: true, pts: [[0, 36], [0, 27], [0, 12.9], [0, 8.9], [0, 4], [0, 0.35]] },
  { on: 'rear', channel: 'BL', pts: [[1.1, 0.8], [1.3, 5], [1.05, 9.2], [1.5, 13.6], [1.5, 27.6], [1.6, 33.4], [3.4, 40], [4.1, 48], [4.3, 54.2]] },
  { on: 'rear', channel: 'BL', pts: [[1.2, 11.2], [3, 14.4], [3, 27], [3.6, 34], [5, 44], [4.3, 54.2], [4.5, 60], [5.1, 66], [5.2, 72.4], [6.3, 76.4]] },
  { on: 'rear', channel: 'GB', pts: [[2.9, 5.6], [2.4, 7.8], [1.55, 8.9], [1.65, 10.8], [2.7, 12.1], [6, 13.3], [7.6, 18.8], [6.8, 25], [7.4, 32], [7.9, 38], [7.3, 47], [6, 54], [6.3, 60], [5.5, 69]] },
  { on: 'rear', channel: 'TE', pts: [[18.9, 46.4], [18.4, 41.8], [17.2, 37.4], [15.2, 32], [12.8, 25.4], [10.6, 18.4], [8.8, 14.5], [4.6, 13.1], [2.1, 11.9], [1.72, 10.2], [2.75, 7.4]] },
  { on: 'rear', channel: 'SI', pts: [[17.8, 45.2], [17, 41.4], [16.2, 37.9], [13.8, 32], [11.8, 26], [9.6, 19.4], [7.2, 16.2], [5.2, 17.6], [4.4, 14.6], [2, 12.3], [1.35, 10.4], [2.3, 8.2]] },
  { on: 'rear', channel: 'LI', pts: [[20.6, 45.8], [19.6, 41.4], [18, 36.8], [16, 31], [13.5, 25.4], [11, 18.6], [9.4, 14.2]] },
  { on: 'rear', channel: 'KI', pts: [[3.6, 74], [3.45, 71], [2.8, 64], [2.6, 56]] },
];

function channelLines(c: C, on: 'front' | 'rear', width: number): void {
  c.save();
  // the lines keep to the skin
  curve(c, OUTLINE, true);
  c.clip();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const s of COURSES) {
    if (s.on !== on) continue;
    line(c, s.pts, width, CHANNELS[s.channel].colour);
    if (!s.single) line(c, mirror(s.pts), width, CHANNELS[s.channel].colour);
  }
  c.restore();
}

/* ------------------------------------------------------------------ close pictures */

// an arm from the elbow to the fingertips, the thumb towards +x
const ARM: readonly P[] = [
  [2.5, -2.6], [2.6, -1], [2.9, 0.8], [3, 2.8], [2.7, 5.8], [2.15, 8.8], [1.8, 11], [1.85, 12.2],
  [2.45, 13.1], [3.35, 14.2], [4.1, 15.4], [4.6, 16.6], [4.35, 17.2], [3.8, 16.9], [3.1, 15.9], [2.45, 15.3],
  [2.3, 16.2], [2.32, 17.4], [2.22, 18.7], [1.95, 19.35], [1.55, 19.35], [1.3, 18.8], [1.22, 17.4], [1.12, 16.25],
  [1.08, 17.4], [1, 19.4], [0.7, 20.15], [0.28, 20.15], [0.04, 19.5], [0.02, 17.5], [-0.02, 16.25],
  [-0.12, 17.4], [-0.24, 19], [-0.55, 19.65], [-0.95, 19.55], [-1.12, 18.9], [-1.08, 17.3], [-1.04, 16.1],
  [-1.24, 17], [-1.45, 17.9], [-1.78, 18.35], [-2.12, 18.1], [-2.18, 17.4], [-2.08, 16.1], [-2.02, 14.8],
  [-2, 13.6], [-1.8, 12.5], [-1.68, 11.6], [-1.95, 9.4], [-2.5, 6], [-2.85, 3], [-2.8, 0.9], [-2.5, -0.8], [-2.35, -2.6],
];

function armPicture(c: C, palm: boolean): void {
  flesh(c, () => curve(c, ARM, true), -3, 3.4, 0.75, 0.07);
  c.save();
  curve(c, ARM, true);
  c.clip();
  c.lineCap = 'round';
  const fine = 'rgba(98,56,28,0.5)';
  if (palm) {
    line(c, [[-2.7, 0.3], [-0.8, 0.05], [1, 0.1], [2.6, -0.05]], 0.06, DETAIL);
    line(c, [[-1.75, 12], [-0.4, 12.12], [1.8, 11.95]], 0.06, DETAIL);
    line(c, [[-1.65, 11.68], [-0.2, 11.78], [1.6, 11.62]], 0.035, fine);
    // the two tendons of the wrist, with the hollow between them
    for (const [a, b] of [[-0.32, -0.42], [0.34, 0.42]] as const) {
      patch(c, (a + b) / 2, 9.8, 0.16, 2.6, 'rgba(255,246,226,0.9)');
      line(c, [[b * 1.4, 7.4], [a, 9.6], [a * 0.9, 11.8]], 0.035, 'rgba(98,56,28,0.55)');
    }
    line(c, [[-1.32, 9], [-1.42, 10.6], [-1.42, 11.9]], 0.035, 'rgba(98,56,28,0.55)');
    patch(c, 1.6, 3.4, 1, 3.4, LIGHT);
    patch(c, -1.5, 3.8, 1, 3.6, LIGHT);
    patch(c, 0, 5, 0.7, 4, SHADE);
    // the ball of the thumb and the lines of the hand
    patch(c, 1.7, 13.7, 1, 1.5, LIGHT, -0.4);
    patch(c, -1.3, 14, 0.7, 1.5, LIGHT);
    line(c, [[0.3, 12.7], [0.45, 14.3], [1.6, 15.5]], 0.05, DETAIL);
    line(c, [[1.9, 15.3], [0.4, 14.85], [-1.4, 14.6]], 0.04, fine);
    line(c, [[1.4, 15.9], [0, 15.6], [-1.95, 15]], 0.04, fine);
    for (const [x, y] of [[1.7, 16.6], [0.55, 16.7], [-0.55, 16.6], [-1.6, 16.3], [1.75, 17.7], [0.55, 18.2], [-0.62, 17.9], [-1.72, 17.2]] as const) line(c, [[x - 0.45, y], [x, y + 0.07], [x + 0.45, y]], 0.032, fine);
    line(c, [[3.3, 16], [3.75, 15.9], [4.15, 15.5]], 0.032, fine);
  } else {
    // the elbow's point, the two bones of the wrist, tendons to the knuckles, nails
    patch(c, -0.9, -0.4, 0.9, 0.9, LIGHT);
    line(c, [[-1.7, 0.1], [-0.9, 0.55], [-0.1, 0.1]], 0.05, fine);
    patch(c, -1.15, 11.2, 0.5, 0.6, LIGHT);
    line(c, [[-1.6, 11.5], [-1.15, 11.85], [-0.75, 11.4]], 0.045, DETAIL);
    line(c, [[-1.6, 12.1], [0, 12.25], [1.75, 12.1]], 0.04, fine);
    patch(c, 1.6, 3.6, 1, 3.6, LIGHT);
    patch(c, -1.5, 4.2, 0.9, 3.4, LIGHT);
    line(c, [[0.5, 1.4], [0.25, 5.4], [0.15, 9]], 0.035, 'rgba(98,56,28,0.35)');
    for (const [a, b, y] of [[0.75, 1.65, 15.75], [0.25, 0.55, 15.95], [-0.3, -0.52, 15.8], [-0.85, -1.52, 15.25]] as const) {
      patch(c, b, y, 0.36, 0.34, LIGHT);
      line(c, [[a, 13], [(a + b) / 2, 14.4], [b, y - 0.35]], 0.05, 'rgba(255,246,226,0.75)');
      line(c, [[b - 0.24, y + 0.1], [b, y - 0.16], [b + 0.24, y + 0.1]], 0.035, fine);
    }
    for (const [x, y] of [[1.75, 17.6], [0.55, 18.05], [-0.6, 17.8], [-1.68, 17.1]] as const) for (const d of [-0.08, 0.08]) line(c, [[x - 0.24, y + d], [x, y + d - 0.05], [x + 0.24, y + d]], 0.026, fine);
    for (const [x, y, a] of [[1.75, 18.85, 0.1], [0.5, 19.6, 0.03], [-0.75, 19.15, -0.1], [-1.86, 17.85, -0.12], [4.28, 16.65, -0.5]] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(-a);
      c.fillStyle = '#fbe4d2';
      c.strokeStyle = fine;
      c.lineWidth = 0.03;
      c.beginPath();
      c.ellipse(0, 0, 0.22, 0.32, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.restore();
    }
    // the fold between the thumb and the index finger's hand bone
    patch(c, 2.35, 14.3, 0.6, 0.9, SHADE, -0.5);
  }
  c.restore();
}

// the top of a foot, toes down, the big toe towards +x
const INSTEP: readonly P[] = [
  [1.35, -3.4], [1.3, -1.4], [1.6, 0], [1.5, 1.4], [1.75, 3.6], [2.15, 6], [2.3, 7.6], [2.35, 8.9], [2.05, 9.75], [1.45, 9.85], [1.05, 9.2], [0.95, 8.2],
  [0.85, 9.2], [0.5, 9.75], [0.12, 9.45], [0.02, 8.4], [-0.1, 9], [-0.42, 9.35], [-0.76, 9], [-0.8, 8.05], [-0.94, 8.55], [-1.24, 8.8], [-1.52, 8.4], [-1.52, 7.6],
  [-1.68, 7.95], [-1.96, 8.05], [-2.2, 7.6], [-2.25, 6.6], [-2.2, 4.6], [-1.85, 2.4], [-1.55, 0.6], [-1.65, -0.4], [-1.3, -1.5], [-1.35, -3.4],
];
// the inner side of an ankle and foot, toes towards -x
const INNER: readonly P[] = [
  [-1.75, -5.4], [-1.6, -3], [-1.7, -1.2], [-2.3, -0.1], [-3.6, 0.9], [-5.2, 1.85], [-6.7, 2.45], [-7.8, 2.6], [-8.4, 2.95], [-8.45, 3.45], [-7.8, 3.75], [-6.4, 3.8], [-5.4, 3.6],
  [-3.8, 3.05], [-2.2, 3.05], [-0.8, 3.5], [0.6, 3.85], [1.9, 3.85], [2.65, 3.3], [2.7, 2.3], [2.15, 1.1], [1.75, -0.2], [1.75, -2], [2.15, -3.8], [2.5, -5.4],
];
// a sole, toes up, the big toe towards +x
const SOLE: readonly P[] = [
  [1.6, 0], [2.3, 0.35], [2.45, 1.3], [2.15, 2.2], [2.35, 3.2], [2.25, 4.6], [1.55, 6.2], [1.15, 7.8], [1.4, 9.4], [1.25, 10.6], [0.3, 11.3], [-0.75, 10.9], [-1.2, 9.6],
  [-1.35, 7.8], [-1.95, 5.8], [-2.35, 4], [-2.3, 2.95], [-2.4, 2.3], [-2.05, 1.85], [-1.65, 2.2], [-1.75, 1.55], [-1.4, 1.1], [-1, 1.5], [-1.1, 0.9], [-0.7, 0.5], [-0.25, 0.95],
  [-0.3, 0.45], [0.1, 0.05], [0.6, 0.45], [0.8, 1.1], [0.95, 0.4],
];

function footPicture(c: C, on: 'instep' | 'inner' | 'sole'): void {
  const shape = on === 'instep' ? INSTEP : on === 'inner' ? INNER : SOLE;
  flesh(c, () => curve(c, shape, true), on === 'inner' ? -6 : -2.4, 2.6, 0.62, 0.07);
  c.save();
  curve(c, shape, true);
  c.clip();
  c.lineCap = 'round';
  const fine = 'rgba(98,56,28,0.5)';
  if (on === 'instep') {
    for (const [ax, bx, y] of [[0.75, 1.7, 7.2], [0.35, 0.5, 7.4], [-0.1, -0.42, 7.2], [-0.5, -1.15, 6.9], [-0.9, -1.75, 6.3]] as const) line(c, [[ax, 2.6], [(ax + bx) / 2, 4.8], [bx, y]], 0.09, 'rgba(255,246,226,0.75)');
    patch(c, 0.85, 4.6, 0.32, 1.5, SHADE, -0.16);
    line(c, [[0.95, 7.4], [0.95, 8.2]], 0.05, fine);
    line(c, [[1.2, -0.3], [1.55, 0.3], [1.25, 0.9]], 0.05, fine);
    line(c, [[-1.2, 0], [-1.5, 0.5], [-1.25, 1.1]], 0.05, fine);
    for (const [x, y, k] of [[1.72, 9.2, 0.36], [0.5, 9.3, 0.18], [-0.42, 8.95, 0.17], [-1.22, 8.4, 0.16], [-1.95, 7.7, 0.15]] as const) {
      c.fillStyle = '#fbe4d2';
      c.strokeStyle = fine;
      c.lineWidth = 0.03;
      c.beginPath();
      c.ellipse(x, y, k, k * 0.95, 0, 0, TAU);
      c.fill();
      c.stroke();
    }
  } else if (on === 'inner') {
    patch(c, -0.1, 0.1, 0.75, 0.75, 'rgba(255,248,232,0.95)');
    c.strokeStyle = DETAIL;
    c.lineWidth = 0.05;
    c.beginPath();
    c.arc(-0.1, 0.05, 0.62, 0.15, 3.3);
    c.stroke();
    // the edge of the shin bone and the Achilles tendon
    line(c, [[0.25, -5.2], [0.4, -2.8], [0.35, -0.7]], 0.045, 'rgba(98,56,28,0.42)');
    line(c, [[1.5, -4.6], [1.18, -2], [1.45, 0.6], [1.9, 1.8]], 0.05, 'rgba(98,56,28,0.5)');
    patch(c, 1.05, 0.1, 0.36, 1.3, SHADE);
    patch(c, -3.2, 2.7, 1.9, 0.6, SHADE, 0.1);
    line(c, [[-7.2, 3.1], [-7.9, 3.15], [-8.3, 3.05]], 0.04, fine);
    c.fillStyle = '#fbe4d2';
    c.beginPath();
    c.ellipse(-8.05, 2.85, 0.32, 0.12, -0.25, 0, TAU);
    c.fill();
  } else {
    patch(c, 1.2, 3.2, 1.1, 1.3, LIGHT);
    patch(c, -1.1, 3.6, 1.1, 1.3, LIGHT);
    patch(c, 0.1, 9.9, 1.1, 1.1, LIGHT);
    patch(c, 0.1, 4.95, 0.75, 0.85, SHADE);
    patch(c, 0.6, 7.2, 0.8, 1.6, SHADE);
    line(c, [[-2, 2.6], [-0.6, 2.05], [0.8, 1.9], [2.1, 2.3]], 0.05, fine);
    line(c, [[2, 5], [0.8, 5.5], [0.1, 4.7], [-0.8, 5], [-1.9, 5]], 0.035, 'rgba(98,56,28,0.35)');
    line(c, [[0.95, 6], [0.5, 7.6], [0.7, 9]], 0.035, 'rgba(98,56,28,0.3)');
  }
  c.restore();
}

/** Courses on the close pictures: only those that pass a point named there. */
const NEAR: { on: DrawingId; channel: ChannelId; pts: readonly P[] }[] = [
  { on: 'palm', channel: 'PC', pts: [[0.1, -2.5], [0, 0.1], [0, 6], [0, 10], [0, 12], [0.35, 15], [0.55, 20]] },
  { on: 'palm', channel: 'HT', pts: [[-1.9, -2.5], [-2, 0.2], [-1.5, 7], [-1.2, 12], [-1.35, 15], [-1.85, 18.1]] },
  { on: 'palm', channel: 'LU', pts: [[1.2, -2.5], [1.1, 0.05], [1.5, 6], [1.55, 10.45], [1.55, 12], [2.5, 13.8], [4.3, 16.8]] },
  { on: 'palm', channel: 'LI', pts: [[2.4, -2.5], [2.5, 0.15], [2.85, 2.2], [2.75, 5]] },
  { on: 'hand', channel: 'LI', pts: [[2.3, -2.5], [2.4, 0.3], [2.2, 5], [1.55, 10], [1.65, 12.2], [1.86, 14.25], [2.1, 16.2], [2, 19]] },
  { on: 'hand', channel: 'TE', pts: [[-0.6, -2.5], [-0.35, 1], [0, 6], [0, 10], [-0.1, 12.2], [-0.8, 14.8], [-0.85, 19.2]] },
  { on: 'hand', channel: 'SI', pts: [[-1.9, -2.5], [-1.75, 0.2], [-2, 6], [-1.55, 10], [-1.75, 12.2], [-1.93, 14.8], [-2.05, 17.9]] },
  { on: 'instep', channel: 'LR', pts: [[1.2, 9.6], [0.95, 7.4], [0.85, 4.7], [1.05, 1.6], [1.2, -0.4], [1, -3.3]] },
  { on: 'inner', channel: 'SP', pts: [[-8.1, 3.1], [-6.4, 3.35], [-3.4, 2.5], [-1.1, 0.9], [-0.15, -0.9], [0.85, -2.6], [0.95, -5.3]] },
  { on: 'inner', channel: 'KI', pts: [[-4.6, 3.3], [-2.4, 2.5], [0.1, 1.7], [1.05, 0.35], [1.3, -1.4], [1.5, -5.3]] },
  { on: 'sole', channel: 'KI', pts: [[-1.7, 2.6], [0.1, 4.9], [1.05, 6.6]] },
];

function nearLines(c: C, on: DrawingId): void {
  c.lineCap = 'round';
  for (const s of NEAR) if (s.on === on) line(c, s.pts, 0.075, CHANNELS[s.channel].colour);
}

/* ------------------------------------------------------------------ views */

/** One picture inside a view: which drawing, where its middle line stands, and which part of it is seen. */
export interface Shown {
  on: DrawingId;
  /** the drawing's own corner that lands on the view's (x, y) */
  from: P;
  size: P;
  x: number;
  y: number;
  /** turned over: the palm side has its thumb on the other side from the back of the same hand */
  flip?: boolean;
  caption?: string;
}

/** Each view in cun: its size, and the pictures in it. */
export const VIEWS: Record<'whole' | RegionId, { w: number; h: number; shown: Shown[] }> = {
  whole: {
    w: 91, h: 79.4,
    shown: [
      { on: 'front', from: [-22.6, -1.2], size: [45.2, 79.4], x: 0, y: 0 },
      { on: 'rear', from: [-22.6, -1.2], size: [45.2, 79.4], x: 45.8, y: 0 },
    ],
  },
  head: {
    w: 17.4, h: 13.8,
    shown: [
      { on: 'front', from: [-4.3, -0.8], size: [8.6, 12.6], x: 0, y: 0, caption: 'Front' },
      { on: 'rear', from: [-4.3, -0.8], size: [8.6, 12.6], x: 8.8, y: 0, caption: 'Back' },
    ],
  },
  trunk: { w: 28, h: 25, shown: [{ on: 'front', from: [-14, 11], size: [28, 25], x: 0, y: 0 }] },
  back: { w: 28, h: 25, shown: [{ on: 'rear', from: [-14, 9.6], size: [28, 25], x: 0, y: 0 }] },
  // the hands large, because their points stand close together, and the elbow beside them
  arm: {
    w: 21.8, h: 13.5,
    shown: [
      { on: 'palm', from: [-2.5, 7.9], size: [7.3, 12.4], x: 0, y: 0, flip: true, caption: 'Palm side' },
      { on: 'hand', from: [-2.5, 7.9], size: [7.3, 12.4], x: 7.4, y: 0, caption: 'Back of the hand' },
      { on: 'palm', from: [-3.2, -2.5], size: [6.6, 8], x: 15.2, y: 4.4, flip: true, caption: 'Elbow' },
    ],
  },
  leg: {
    w: 30.6, h: 23.6,
    shown: [
      { on: 'front', from: [-7.6, 48.6], size: [15.2, 22], x: 0, y: 0, caption: 'Front' },
      { on: 'rear', from: [-7.6, 48.6], size: [15.2, 22], x: 15.4, y: 0, caption: 'Back' },
    ],
  },
  foot: {
    w: 22.6, h: 14.4,
    shown: [
      { on: 'inner', from: [-8.8, -5.2], size: [11.8, 9.3], x: 0, y: 3.8, caption: 'Inner side' },
      { on: 'instep', from: [-2.6, -3.2], size: [5.2, 13.2], x: 12, y: 0, caption: 'Top' },
      { on: 'sole', from: [-2.6, -1.6], size: [5.2, 13.2], x: 17.3, y: 0, caption: 'Sole' },
    ],
  },
};

/** Where a point stands in a view, in the view's cun, or null if the view does not show it. */
export function placeIn(view: 'whole' | RegionId, at: { on: DrawingId; x: number; y: number }): { x: number; y: number } | null {
  for (const s of VIEWS[view].shown) {
    if (s.on !== at.on) continue;
    const x = s.flip ? s.from[0] + s.size[0] - at.x : at.x - s.from[0];
    const y = at.y - s.from[1];
    if (x >= 0 && x <= s.size[0] && y >= 0 && y <= s.size[1]) return { x: s.x + x, y: s.y + y };
  }
  return null;
}

/** On the whole figure the points of the hands and feet are drawn where they would be; these stand in for the close pictures. */
export const ON_FIGURE: Record<string, { on: 'front' | 'rear'; x: number; y: number }> = {
  LU7: { on: 'front', x: 17.4, y: 35.9 },
  HT7: { on: 'front', x: 16.3, y: 37.8 },
  PC6: { on: 'front', x: 16.45, y: 35.8 },
  LI11: { on: 'front', x: 13.4, y: 25.6 },
  LI4: { on: 'rear', x: 19.2, y: 40 },
  TE5: { on: 'rear', x: 16.5, y: 35.6 },
  SI3: { on: 'rear', x: 16.7, y: 40.4 },
  SP6: { on: 'front', x: 3.3, y: 69 },
  KI3: { on: 'rear', x: 3.45, y: 72 },
  LR3: { on: 'front', x: 4.05, y: 74.6 },
};
/** the part of each figure that a press on the whole view opens, in the figure's cun */
export const DOORS: { region: RegionId; on: 'front' | 'rear'; x: number; y: number; w: number; h: number }[] = [
  { region: 'head', on: 'front', x: -5.2, y: -0.9, w: 10.4, h: 11.6 },
  { region: 'trunk', on: 'front', x: -8.6, y: 11.6, w: 17.2, h: 22.6 },
  { region: 'arm', on: 'front', x: 11.2, y: 23.6, w: 11.6, h: 24.4 },
  { region: 'leg', on: 'front', x: -8.4, y: 48.8, w: 16.8, h: 18.2 },
  { region: 'foot', on: 'front', x: -8.4, y: 67.8, w: 16.8, h: 10.4 },
  { region: 'head', on: 'rear', x: -5.2, y: -0.9, w: 10.4, h: 11.2 },
  { region: 'back', on: 'rear', x: -8.6, y: 11.2, w: 17.2, h: 22.6 },
  { region: 'arm', on: 'rear', x: 11.2, y: 23.6, w: 11.6, h: 24.4 },
  { region: 'leg', on: 'rear', x: -8.4, y: 48.8, w: 16.8, h: 18.2 },
];
export const regionName = (id: RegionId): string => REGIONS.find((r) => r.id === id)!.name;

/** One drawing in its own cun, with the channels that belong to it (a line width of 0 leaves them out). */
export function paintDrawing(c: C, on: DrawingId, lineWidth = 0.24): void {
  c.save();
  c.lineJoin = 'round';
  if (on === 'front' || on === 'rear') {
    body(c, on === 'rear');
    if (lineWidth > 0) channelLines(c, on, lineWidth);
  } else {
    if (on === 'palm' || on === 'hand') armPicture(c, on === 'palm');
    else footPicture(c, on);
    if (lineWidth > 0) nearLines(c, on);
  }
  c.restore();
}

/** A small gold point with an ink ring, as painted on the whole figure. */
export function paintPoint(c: C, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = '#f5b800';
  c.fill();
  c.strokeStyle = '#3a2210';
  c.lineWidth = r * 0.42;
  c.stroke();
}

/** Paint a whole view into a canvas whose units are the view's cun. `points` marks the points on the whole figure. */
export function paintView(c: C, view: 'whole' | RegionId, points = view === 'whole'): void {
  for (const s of VIEWS[view].shown) {
    c.save();
    c.beginPath();
    c.rect(s.x, s.y, s.size[0], s.size[1]);
    c.clip();
    if (s.flip) {
      c.translate(s.x + s.from[0] + s.size[0], s.y - s.from[1]);
      c.scale(-1, 1);
    } else c.translate(s.x - s.from[0], s.y - s.from[1]);
    paintDrawing(c, s.on, view === 'whole' ? 0.26 : view === 'head' ? 0.09 : 0.17);
    if (points)
      for (const p of POINTS) {
        const at = ON_FIGURE[p.code] ?? p.at;
        if (at.on === s.on) paintPoint(c, at.x, at.y, 0.62);
      }
    c.restore();
  }
}
