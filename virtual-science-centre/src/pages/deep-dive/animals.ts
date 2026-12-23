// The animals of the deep dive, painted with the canvas's own gradients and curves: no pictures are loaded.
// Each is drawn round its middle (one that stands on the seabed, round the point it stands on), facing right,
// in the picture's units, as it looks in full light. The scene then shows only as much of it as the light falls
// on, and adds the light it makes itself (GLOW) on top. They are not drawn to one scale: the logbook gives sizes.
import { clamp, rng, TAU } from '../../core/math';
import type { AnimalId } from './model';

export type C2 = CanvasRenderingContext2D;
type P = [number, number];
type Draw = (c: C2, t: number) => void;

/* ------------------------------------------------------------------ tools */

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** a height read off a profile of [place from nose 0 to tail 1, height], rounded between its points */
function read(list: P[], s: number): number {
  for (let i = 1; i < list.length; i++) {
    if (s > list[i][0]) continue;
    const [s0, h0] = list[i - 1];
    const [s1, h1] = list[i];
    const k = (s - s0) / (s1 - s0);
    return mix(h0, h1, k * k * (3 - 2 * k) * 0.5 + k * 0.5);
  }
  return list[list.length - 1][1];
}
export function shade(c: C2, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [k, colour] of stops) g.addColorStop(k, colour);
  return g;
}
export function round(c: C2, x: number, y: number, r0: number, r1: number, stops: [number, string][]): CanvasGradient {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  for (const [k, colour] of stops) g.addColorStop(k, colour);
  return g;
}
function poly(c: C2, pts: P[], close = true): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
}
/** a smooth closed or open curve through points */
export function curve(c: C2, pts: P[], close = false): void {
  c.beginPath();
  if (close) {
    const n = pts.length;
    const m = (i: number): P => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    c.moveTo(...m(0));
    for (let i = 1; i <= n; i++) c.quadraticCurveTo(pts[i % n][0], pts[i % n][1], ...m(i));
    c.closePath();
    return;
  }
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  const e = pts[pts.length - 1];
  c.lineTo(e[0], e[1]);
}
export function dot(c: C2, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
/** a soft point of light, for things that glow */
export function light(c: C2, x: number, y: number, r: number, rgb: string, a = 1): void {
  if (a <= 0.01) return;
  c.fillStyle = round(c, x, y, 0, r, [[0, `rgba(255,255,255,${a})`], [0.12, `rgba(${rgb},${a})`], [0.4, `rgba(${rgb},${a * 0.3})`], [1, `rgba(${rgb},0)`]]);
  dot(c, x, y, r);
}
/** An eye: a ring of colour, a dark pupil and a glint. */
function eye(c: C2, x: number, y: number, r: number, iris: string, pupil = 0.55): void {
  c.fillStyle = 'rgba(8,12,18,.75)';
  dot(c, x, y, r * 1.12);
  c.fillStyle = round(c, x, y, r * 0.2, r, [[0, '#1a1208'], [0.55, iris], [0.85, iris], [1, 'rgba(20,20,24,1)']]);
  dot(c, x, y, r);
  c.fillStyle = '#05070b';
  dot(c, x, y, r * pupil);
  c.fillStyle = 'rgba(255,255,255,.9)';
  dot(c, x + r * 0.28, y - r * 0.32, r * 0.2);
}
/** A limb that tapers from thick to thin along a curve. */
export function limb(c: C2, pts: P[], from: number, to: number, fill: string | CanvasGradient): void {
  const n = pts.length;
  const a: P[] = [];
  const b: P[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = mix(from, to, i / (n - 1)) / 2;
    const nx = (-(q[1] - p[1]) / l) * w;
    const ny = ((q[0] - p[0]) / l) * w;
    a.push([pts[i][0] + nx, pts[i][1] + ny]);
    b.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  poly(c, [...a, ...b.reverse()]);
  c.fillStyle = fill;
  c.fill();
}

interface Fish {
  len: number;
  top: P[];
  bot: P[];
  back: string;
  side: string;
  belly: string;
  /** how far the tail swings, in lengths, and how fast */
  sway: number;
  beat: number;
  /** waves along the body */
  k?: number;
}
/** the middle line of a swimming fish: [x, y] at a place from the nose 0 to the tail 1 */
const spine = (f: Fish, t: number) => (s: number): P => [f.len * (0.5 - s), f.sway * f.len * Math.pow(s, 1.7) * Math.sin(f.beat * t - (f.k ?? 3.2) * s)];

function outline(c: C2, f: Fish, t: number): void {
  const at = spine(f, t);
  const N = 30;
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const [x, y] = at(i / N);
    const h = read(f.top, i / N);
    if (i) c.lineTo(x, y - h);
    else c.moveTo(x, y - h);
  }
  for (let i = N; i >= 0; i--) {
    const [x, y] = at(i / N);
    c.lineTo(x, y + read(f.bot, i / N));
  }
  c.closePath();
}
/** The body with its counter-shading, a sheen along the back, softer light below and a thin dark edge. `inside` paints markings, clipped to the body. */
function body(c: C2, f: Fish, t: number, inside?: (at: (s: number) => P) => void): (s: number) => P {
  const at = spine(f, t);
  const up = Math.max(...f.top.map((p) => p[1]));
  const down = Math.max(...f.bot.map((p) => p[1]));
  outline(c, f, t);
  c.fillStyle = shade(c, 0, -up, 0, down, [[0, f.back], [0.36, f.side], [0.62, f.side], [1, f.belly]]);
  c.fill();
  c.save();
  c.clip();
  // light from above along the flank, and the turn of the body into shade below
  c.fillStyle = shade(c, 0, -up, 0, down, [[0, 'rgba(255,255,255,.05)'], [0.24, 'rgba(255,255,255,.26)'], [0.42, 'rgba(255,255,255,0)'], [0.8, 'rgba(0,10,25,.1)'], [1, 'rgba(0,10,25,.4)']]);
  c.fillRect(-f.len, -up - 60, f.len * 2, up + down + 120);
  c.fillStyle = shade(c, f.len * 0.5, 0, -f.len * 0.5, 0, [[0, 'rgba(0,8,20,.22)'], [0.12, 'rgba(0,8,20,0)'], [0.7, 'rgba(0,8,20,0)'], [1, 'rgba(0,8,20,.34)']]);
  c.fillRect(-f.len, -up - 60, f.len * 2, up + down + 120);
  inside?.(at);
  c.restore();
  outline(c, f, t);
  c.lineWidth = 1;
  c.strokeStyle = 'rgba(4,12,24,.4)';
  c.stroke();
  return at;
}
/** A fin: a curved sail with rays in it. The first two points are where it joins the body. */
function fin(c: C2, pts: P[], colour: string | CanvasGradient, rays = 6, alpha = 1): void {
  c.save();
  c.globalAlpha *= alpha;
  curve(c, [pts[0], ...pts.slice(1), pts[0]]);
  c.closePath();
  c.fillStyle = colour;
  c.fill();
  c.clip();
  c.strokeStyle = 'rgba(0,8,18,.34)';
  c.lineWidth = 0.8;
  c.beginPath();
  const a = pts[0];
  const b = pts[pts.length - 1];
  const tips = pts.slice(1, -1);
  for (let i = 0; i <= rays; i++) {
    const k = i / rays;
    const j = k * (tips.length - 1);
    const p = tips[Math.floor(j)];
    const q = tips[Math.min(tips.length - 1, Math.floor(j) + 1)];
    c.moveTo(mix(a[0], b[0], k), mix(a[1], b[1], k));
    c.lineTo(mix(p[0], q[0], j % 1) * 1.02, mix(p[1], q[1], j % 1) * 1.02);
  }
  c.stroke();
  c.restore();
}
/** Points swept to one side by a tail beat: turned about where the tail joins. */
function tail(c: C2, at: (s: number) => P, shape: P[], colour: string | CanvasGradient, rays = 8, alpha = 1): void {
  const [x, y] = at(1);
  const [x0, y0] = at(0.9);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(y0 - y, x0 - x) * 1.4);
  fin(c, shape, colour, rays, alpha);
  c.restore();
}
/** the same scatter of dots every time */
const SPECKS = ((): [number, number, number][] => {
  const r = rng(11);
  return Array.from({ length: 240 }, () => [r(), r(), r()]);
})();
function speckle(c: C2, x0: number, y0: number, w: number, h: number, n: number, size: number, colour: string): void {
  c.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    const [a, b, d] = SPECKS[i % SPECKS.length];
    dot(c, x0 + a * w, y0 + b * h, size * (0.4 + d * 0.8));
  }
}

/* ------------------------------------------------------------------ the sunlit water */

const SHARK: Fish = {
  len: 172, sway: 0.055, beat: 3.4,
  top: [[0, 2], [0.06, 9], [0.2, 16], [0.36, 20], [0.55, 15], [0.8, 6], [0.94, 3.4], [1, 3]],
  bot: [[0, 3], [0.05, 7], [0.14, 11], [0.36, 16], [0.6, 11], [0.82, 5], [0.94, 3.4], [1, 3]],
  back: '#6d6a5b', side: '#a59f8c', belly: '#f4f2ea',
};
const shark: Draw = (c, t) => {
  const at = spine(SHARK, t);
  const f = SHARK;
  // far fins, then the tail, then the body with its own fins
  const [px, py] = at(0.33);
  fin(c, [[px + 14, py + 10], [px - 6, py + 40], [px - 26, py + 50], [px - 12, py + 11]], '#6f6b5e', 4);
  tail(c, at, [[4, -3], [-10, -22], [-34, -44], [-40, -46], [-24, -14], [-17, -2], [-26, 14], [-30, 21], [-12, 12], [4, 3]], '#8d8874', 7);
  const tip = (pts: P[]) => {
    poly(c, pts);
    c.fillStyle = '#17181a';
    c.fill();
  };
  const [dx, dy] = at(0.42);
  fin(c, [[dx + 22, dy - 17], [dx - 2, dy - 42], [dx - 17, dy - 52], [dx - 14, dy - 32], [dx - 18, dy - 15]], '#847f6d', 5);
  tip([[dx - 5, dy - 45], [dx - 17, dy - 53], [dx - 15, dy - 36]]);
  const [ex, ey] = at(0.76);
  fin(c, [[ex + 8, ey - 6], [ex - 5, ey - 16], [ex - 10, ey - 5]], '#847f6d', 3);
  fin(c, [[ex + 6, ey + 5], [ex - 6, ey + 15], [ex - 9, ey + 5]], '#847f6d', 3);
  c.save();
  c.translate(...at(1));
  c.rotate(Math.atan2(at(0.9)[1] - at(1)[1], at(0.9)[0] - at(1)[0]) * 1.4);
  tip([[-31, -40], [-41, -47], [-33, -30]]);
  tip([[-24, 13], [-31, 22], [-18, 14]]);
  c.restore();
  body(c, f, t, (m) => {
    c.strokeStyle = 'rgba(20,20,20,.5)';
    c.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      const [x, y] = m(0.2 + i * 0.017);
      c.beginPath();
      c.moveTo(x, y - 6);
      c.quadraticCurveTo(x - 3, y, x, y + 7);
      c.stroke();
    }
    // the pale band along the flank
    limb(c, Array.from({ length: 10 }, (_, i): P => [m(0.4 + i * 0.05)[0], m(0.4 + i * 0.05)[1] + 2.5 - i * 0.2]), 0.6, 3.4, 'rgba(250,248,238,.42)');
  });
  const [qx, qy] = at(0.28);
  fin(c, [[qx + 8, qy + 9], [qx - 16, qy + 40], [qx - 36, qy + 54], [qx - 30, qy + 34], [qx - 16, qy + 11]], '#928d7a', 6);
  tip([[qx - 24, qy + 45], [qx - 37, qy + 55], [qx - 32, qy + 40]]);
  const [mx, my] = at(0.075);
  c.strokeStyle = 'rgba(30,24,20,.7)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(mx + 4, my + 6);
  c.quadraticCurveTo(mx - 5, my + 9, mx - 11, my + 5);
  c.stroke();
  eye(c, mx - 3, my - 2, 2.9, '#c9c08e', 0.5);
};

const TREVALLY: Fish = {
  len: 46, sway: 0.05, beat: 7,
  top: [[0, 1], [0.08, 6], [0.28, 11], [0.5, 10.5], [0.8, 4], [0.95, 1.3], [1, 1.2]],
  bot: [[0, 1.5], [0.1, 6], [0.32, 9.5], [0.55, 9], [0.8, 4], [0.95, 1.3], [1, 1.2]],
  back: '#38586c', side: '#c3d2d9', belly: '#f6fafb',
};
const oneTrevally: Draw = (c, t) => {
  const at = spine(TREVALLY, t);
  tail(c, at, [[1, -1], [-9, -11], [-15, -14], [-9, -1], [-9, 1], [-15, 14], [-9, 11], [1, 1]], '#7d8a72', 6);
  fin(c, [[at(0.46)[0], -9], [at(0.52)[0] - 2, -17], [at(0.6)[0], -11], [at(0.8)[0], -5], [at(0.82)[0], -3]], '#54707e', 5);
  fin(c, [[at(0.52)[0], 8], [at(0.56)[0] - 2, 15], [at(0.64)[0], 9], [at(0.8)[0], 5], [at(0.82)[0], 3]], '#9fb2b6', 5);
  body(c, TREVALLY, t);
  c.fillStyle = 'rgba(18,24,32,.85)';
  dot(c, at(0.27)[0], -5.5, 1.3);
  fin(c, [[at(0.3)[0], 0], [at(0.42)[0], 4], [at(0.56)[0], 9], [at(0.32)[0], 3]], '#8fa4ad', 3, 0.9);
  eye(c, at(0.12)[0], -2, 3.1, '#e6d59a', 0.6);
};
const SCHOOL: [number, number, number, number][] = [[62, -8, 1.05, 0], [20, -34, 0.96, 1.2], [14, 6, 1.1, 2.1], [30, 34, 0.94, 3.3], [-28, -20, 1, 4], [-34, 20, 1.05, 5.1], [-70, -40, 0.86, 0.7], [-76, 2, 0.95, 2.7], [-68, 42, 0.88, 4.5], [70, 30, 0.86, 3.9], [66, -44, 0.84, 5.7]];
const school = (list: [number, number, number, number][], one: Draw): Draw => (c, t) => {
  for (const [x, y, k, phase] of list) {
    c.save();
    c.translate(x + 5 * Math.sin(t * 0.7 + phase), y + 4 * Math.sin(t * 0.9 + phase * 2));
    c.scale(k, k);
    one(c, t + phase);
    c.restore();
  }
};

const sunfish: Draw = (c, t) => {
  const flap = Math.sin(t * 1.7);
  // the two tall fins sweep to and fro together: seen from the side they lean and narrow
  const tall = (dir: 1 | -1) => {
    c.save();
    c.translate(-30, dir * 44);
    c.transform(1, 0, flap * 0.28, 1, 0, 0);
    fin(c, [[18, 0], [10, dir * 34], [-4, dir * 66], [-16, dir * 70], [-15, dir * 34], [-18, 0]], shade(c, 0, 0, 0, dir * 70, [[0, '#7f8d97'], [1, '#48555f']]), 8);
    c.restore();
  };
  tall(-1);
  tall(1);
  const disc: P[] = [[62, 2], [54, -14], [30, -40], [-8, -50], [-44, -42], [-52, -18], [-53, 0], [-52, 18], [-44, 42], [-8, 50], [30, 38], [54, 16]];
  // the scalloped edge where other fish have a tail
  const frill: P[] = [[-42, -42], [-58, -32], [-64 + flap * 2, -20], [-61, -8], [-66 + flap * 3, 2], [-61, 12], [-64 + flap * 2, 24], [-56, 34], [-42, 42]];
  curve(c, frill);
  c.fillStyle = '#5c6a74';
  c.fill();
  curve(c, disc, true);
  c.fillStyle = shade(c, 0, -50, 0, 50, [[0, '#6b7d89'], [0.4, '#b9c4c8'], [0.75, '#e4e6e0'], [1, '#a9b0ae']]);
  c.fill();
  c.save();
  c.clip();
  speckle(c, -60, -52, 118, 60, 60, 3.4, 'rgba(70,88,98,.28)');
  speckle(c, -60, -30, 118, 80, 50, 2.4, 'rgba(255,255,255,.35)');
  c.fillStyle = round(c, 14, -22, 4, 90, [[0, 'rgba(255,255,255,.3)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,14,30,.4)']]);
  c.fillRect(-80, -70, 160, 140);
  c.strokeStyle = 'rgba(40,54,64,.3)';
  c.lineWidth = 1.2;
  for (const r of [14, 22, 32]) {
    c.beginPath();
    c.arc(56, 2, r, Math.PI * 0.75, Math.PI * 1.25);
    c.stroke();
  }
  c.restore();
  curve(c, disc, true);
  c.strokeStyle = 'rgba(10,24,34,.4)';
  c.lineWidth = 1.2;
  c.stroke();
  fin(c, [[8, 2], [-6, -10 + flap * 2], [-18, -4], [-16, 8], [8, 8]], '#74838d', 6);
  c.fillStyle = '#3a4750';
  c.beginPath();
  c.ellipse(20, 3, 3, 5.5, 0.2, 0, TAU);
  c.fill();
  // a small mouth that never quite closes
  c.fillStyle = '#4a3b3c';
  c.beginPath();
  c.ellipse(61, 2, 3, 4 + Math.sin(t * 1.1), 0, 0, TAU);
  c.fill();
  eye(c, 40, -8, 5.4, '#9fa88f', 0.6);
};

/* ------------------------------------------------------------------ the twilight water */

const SWORD: Fish = {
  len: 176, sway: 0.045, beat: 5,
  top: [[0, 3], [0.05, 8], [0.16, 17], [0.34, 20], [0.6, 13], [0.86, 4], [1, 3]],
  bot: [[0, 3], [0.06, 8], [0.18, 14], [0.4, 17], [0.66, 10], [0.88, 4], [1, 3]],
  back: '#28344a', side: '#6e7f93', belly: '#dfe5e8',
};
const swordfish: Draw = (c, t) => {
  c.save();
  c.translate(-26, 0);
  const at = spine(SWORD, t);
  tail(c, at, [[2, -3], [-16, -26], [-40, -50], [-26, -20], [-20, 0], [-26, 20], [-38, 46], [-15, 24], [2, 3]], '#2f3c52', 8);
  const [dx, dy] = at(0.22);
  fin(c, [[dx + 12, dy - 16], [dx + 2, dy - 40], [dx - 14, dy - 58], [dx - 16, dy - 36], [dx - 24, dy - 17]], '#263248', 6);
  const [ex, ey] = at(0.86);
  fin(c, [[ex + 4, ey - 4], [ex - 8, ey - 13], [ex - 7, ey - 3]], '#263248', 2);
  fin(c, [[at(0.62)[0] + 8, at(0.62)[1] + 10], [at(0.7)[0], at(0.7)[1] + 26], [at(0.76)[0] - 6, at(0.76)[1] + 28], [at(0.74)[0] + 2, at(0.74)[1] + 9]], '#54647a', 4);
  // the bill
  const [nx, ny] = at(0.02);
  c.fillStyle = shade(c, 0, ny - 5, 0, ny + 3, [[0, '#39465a'], [1, '#7c8a99']]);
  poly(c, [[nx - 4, ny - 6], [nx + 76, ny - 1.4], [nx + 77, ny - 0.4], [nx - 4, ny + 3]]);
  c.fill();
  body(c, SWORD, t, (m) => {
    c.strokeStyle = 'rgba(12,20,34,.4)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(m(0.17)[0] + 12, m(0.17)[1], 16, Math.PI * 0.62, Math.PI * 1.4);
    c.stroke();
  });
  const [qx, qy] = at(0.24);
  fin(c, [[qx + 4, qy + 11], [qx - 16, qy + 34], [qx - 34, qy + 44], [qx - 24, qy + 24], [qx - 14, qy + 12]], '#3f4d62', 5);
  c.strokeStyle = 'rgba(14,20,32,.65)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(nx, ny + 4);
  c.lineTo(at(0.11)[0], at(0.11)[1] + 6);
  c.stroke();
  eye(c, at(0.085)[0], at(0.085)[1] - 2, 5.6, '#6f93b8', 0.62);
  c.restore();
};

const oneHatchet: Draw = (c, t) => {
  const w = Math.sin(t * 6) * 2;
  fin(c, [[-19, -3], [-33, -13 + w], [-28, w], [-33, 11 + w], [-19, 3]], '#93a3b4', 6, 0.75);
  fin(c, [[0, -17], [-7, -28], [-14, -26], [-13, -11]], '#93a3b4', 4, 0.75);
  const hull: P[] = [[24, -4], [18, -16], [4, -19], [-10, -12], [-21, -4], [-21, 4], [-11, 7], [-2, 18], [9, 23], [18, 17], [22, 6]];
  curve(c, hull, true);
  c.fillStyle = shade(c, 0, -19, 0, 23, [[0, '#2d3b4d'], [0.22, '#8ea2b4'], [0.5, '#e6eff4'], [0.8, '#aabac6'], [1, '#6f8291']]);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(40,60,80,.28)';
  c.lineWidth = 1;
  for (let x = -18; x < 14; x += 4) {
    c.beginPath();
    c.moveTo(x + 3, -20);
    c.quadraticCurveTo(x - 3, 2, x + 4, 24);
    c.stroke();
  }
  c.fillStyle = shade(c, 24, 0, -24, 0, [[0, 'rgba(255,255,255,.35)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,10,25,.4)']]);
  c.fillRect(-30, -30, 60, 60);
  c.restore();
  curve(c, hull, true);
  c.strokeStyle = 'rgba(8,18,30,.45)';
  c.stroke();
  // eyes that look upwards, and a mouth turned up the same way
  eye(c, 13, -9, 5.4, '#9fc7dc', 0.62);
  c.strokeStyle = 'rgba(20,28,40,.7)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(24, -5);
  c.quadraticCurveTo(21, 2, 17, 4);
  c.stroke();
  c.fillStyle = '#6fb7d8';
  for (let i = 0; i < 8; i++) dot(c, 14 - i * 3.4, 18 - Math.abs(i - 2.2) * 2.2, 1.3);
};
const HATCHETS: [number, number, number, number][] = [[44, -18, 1.05, 0], [-6, 6, 1.18, 1.7], [38, 30, 0.86, 3], [-52, -24, 0.88, 4.2], [-58, 26, 0.96, 5.4]];

const LANTERN: Fish = {
  len: 36, sway: 0.06, beat: 9,
  top: [[0, 2], [0.1, 6], [0.3, 7], [0.6, 5], [0.9, 2], [1, 1.6]],
  bot: [[0, 2], [0.12, 5], [0.34, 6.4], [0.6, 4.4], [0.9, 2], [1, 1.6]],
  back: '#273244', side: '#7f8fa0', belly: '#c4ccd2',
};
const oneLantern: Draw = (c, t) => {
  const at = spine(LANTERN, t);
  tail(c, at, [[1, -1], [-8, -8], [-11, -8], [-6, 0], [-11, 8], [-8, 8], [1, 1]], '#66758a', 4, 0.85);
  fin(c, [[2, -6], [-4, -13], [-8, -12], [-8, -5]], '#66758a', 3, 0.85);
  fin(c, [[-2, 5], [-8, 11], [-11, 9], [-9, 4]], '#66758a', 3, 0.85);
  body(c, LANTERN, t);
  eye(c, at(0.13)[0], -1, 3.6, '#a8cfe0', 0.6);
};
const LANTERNS: [number, number, number, number][] = [[88, 4, 1, 0], [56, -26, 1.08, 1], [44, 22, 0.94, 2], [12, -8, 1.1, 3], [6, 40, 0.9, 4], [-24, -38, 1, 5], [-30, 14, 1.05, 0.5], [-66, -14, 0.96, 1.6], [-72, 32, 1, 2.6], [-102, 6, 0.9, 3.6], [96, 38, 0.86, 4.6], [20, -48, 0.86, 5.6]];

/** the arms of a squid or an octopus: a wave runs down each */
function arm(from: P, dir: number, len: number, wave: number, t: number, curl = 0): P[] {
  const pts: P[] = [];
  let [x, y] = from;
  let a = dir;
  const n = 14;
  for (let i = 0; i <= n; i++) {
    pts.push([x, y]);
    a += (curl / n) + (wave / n) * Math.cos(t - i * 0.55);
    x += Math.cos(a) * (len / n);
    y += Math.sin(a) * (len / n);
  }
  return pts;
}

const squid: Draw = (c, t) => {
  const puff = 1 + 0.06 * Math.sin(t * 2.1);
  // two long feeding tentacles with pads at the end, then the eight arms behind and in front
  for (const s of [-1, 1]) {
    const pts = arm([54, s * 5], s * 0.1, 168, 1.1, t * 1.3 + s, s * 0.35);
    limb(c, pts, 5, 2.6, '#a35a4a');
    const e = pts[pts.length - 1];
    const p = pts[pts.length - 3];
    limb(c, [p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], e, [e[0] + (e[0] - p[0]) * 0.8, e[1] + (e[1] - p[1]) * 0.8]], 8, 3, '#c98a72');
  }
  for (let i = 0; i < 8; i++) {
    const s = (i - 3.5) / 3.5;
    limb(c, arm([50, s * 14], s * 0.5, 92 - Math.abs(s) * 14, 0.9, t * 1.6 + i * 1.3, -s * 0.5), 10, 1.6, i % 2 ? '#8e4438' : '#b0604c');
  }
  // the mantle and its two small fins at the far end
  const w = Math.sin(t * 2.4) * 5;
  for (const s of [-1, 1]) fin(c, [[-116, s * 6], [-136, s * (26 + w)], [-158, s * (22 + w * 0.6)], [-172, s * 2]], '#9d5142', 7);
  const mantle: P[] = [[22, 24 * puff], [-20, 29 * puff], [-70, 25 * puff], [-122, 13], [-172, 1], [-172, -1], [-122, -13], [-70, -25 * puff], [-20, -29 * puff], [22, -24 * puff]];
  curve(c, mantle, true);
  c.fillStyle = shade(c, 0, -30, 0, 30, [[0, '#7a3329'], [0.3, '#c4705a'], [0.55, '#d98f78'], [1, '#7d372d']]);
  c.fill();
  c.save();
  c.clip();
  speckle(c, -176, -30, 200, 60, 150, 2, 'rgba(96,30,24,.32)');
  speckle(c, -170, -24, 190, 34, 60, 1.6, 'rgba(255,220,200,.35)');
  c.restore();
  // the head
  curve(c, [[28, -19], [50, -17], [62, -8], [62, 8], [50, 17], [28, 19], [14, 12], [14, -12]], true);
  c.fillStyle = shade(c, 0, -20, 0, 20, [[0, '#843c30'], [0.45, '#cf8068'], [1, '#7d372d']]);
  c.fill();
  c.strokeStyle = 'rgba(60,16,12,.4)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(20, -23 * puff);
  c.quadraticCurveTo(27, 0, 20, 23 * puff);
  c.stroke();
  eye(c, 40, 1, 11, '#d7cfa8', 0.62);
};

const isopod: Draw = (c, t) => {
  const step = t * 4;
  c.lineCap = 'round';
  // feelers
  c.strokeStyle = '#9d8f9a';
  for (const [a, l] of [[-0.35, 34], [-0.1, 40], [0.25, 26]]) {
    const pts = arm([44, -12], a + 0.12 * Math.sin(t * 1.4 + l), l, 0.5, t);
    limb(c, pts, 2.6, 0.8, '#b3a4ad');
  }
  for (let i = 0; i < 7; i++) {
    const x = 30 - i * 10.5;
    const k = Math.sin(step + i * 1.5);
    c.lineWidth = 3;
    c.strokeStyle = i % 2 ? '#a897a2' : '#8f7f8b';
    c.beginPath();
    c.moveTo(x, -9);
    c.lineTo(x + 6 + k * 3, -6);
    c.lineTo(x + 3 + k * 6, 0);
    c.stroke();
  }
  // the tail fan
  fin(c, [[-42, -16], [-60, -14], [-66, -7], [-60, -2], [-44, -4]], '#b7a6b0', 5);
  // overlapping plates, back to front
  for (let i = 11; i >= 0; i--) {
    const k = i / 11;
    const x = 40 - k * 84;
    const h = 24 * Math.sin(Math.PI * (0.2 + k * 0.72)) + 5;
    c.beginPath();
    c.moveTo(x - 8, -4);
    c.quadraticCurveTo(x - 10, -h - 5, x + 1, -h - 7);
    c.quadraticCurveTo(x + 11, -h - 3, x + 8, -4);
    c.closePath();
    c.fillStyle = shade(c, 0, -h - 7, 0, -3, [[0, '#d9cbd2'], [0.3, '#f1e6ea'], [0.7, '#b9a8b3'], [1, '#7c6c79']]);
    c.fill();
    c.strokeStyle = 'rgba(60,44,58,.42)';
    c.lineWidth = 1;
    c.stroke();
  }
  // the head with its two flat eyes
  c.beginPath();
  c.ellipse(45, -13, 10, 9, 0.1, 0, TAU);
  c.fillStyle = shade(c, 0, -23, 0, -4, [[0, '#e6d9de'], [1, '#8b7b87']]);
  c.fill();
  c.fillStyle = '#23262f';
  poly(c, [[42, -20], [52, -16], [51, -12], [43, -14]]);
  c.fill();
  c.fillStyle = 'rgba(190,220,235,.8)';
  poly(c, [[44, -18.6], [49, -16.6], [48, -15.6], [44, -17]]);
  c.fill();
};

/** the chain of a siphonophore: a long slow wave */
const chain = (s: number, t: number): P => [290 - s * 580, 26 * Math.sin(s * 7 - t * 0.7) * (0.3 + s) + 14 * Math.sin(s * 15 + t * 0.5) * s];
const siphonophore: Draw = (c, t) => {
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(190,215,235,.65)';
  c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i <= 60; i++) c.lineTo(...chain(i / 60, t));
  c.stroke();
  // the groups along the stem: each with a leaf-shaped piece, a feeding mouth and a stinging thread
  for (let i = 3; i < 46; i++) {
    const s = i / 46;
    const [x, y] = chain(s, t);
    const k = 1 - s * 0.45;
    const drift = Math.sin(t * 0.8 + i) * 5 - 5;
    c.strokeStyle = 'rgba(200,210,235,.32)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + drift, y + 22 * k, x + drift * 2.2, y + 40 * k, x + drift * 1.4, y + (58 + 14 * Math.sin(i * 2.4)) * k);
    c.stroke();
    c.fillStyle = 'rgba(214,230,246,.42)';
    c.beginPath();
    c.ellipse(x + 2, y - 4 * k, 7 * k, 4.4 * k, 0.5, 0, TAU);
    c.fill();
    c.fillStyle = i % 3 ? 'rgba(236,160,120,.75)' : 'rgba(240,120,120,.8)';
    c.beginPath();
    c.ellipse(x, y + 6 * k, 2.4 * k, 5 * k, 0.2, 0, TAU);
    c.fill();
  }
  // the two big swimming bells in front
  for (const [dx, k] of [[14, 1], [-16, 0.86]]) {
    const [x, y] = chain(0, t);
    const pulse = 1 + 0.08 * Math.sin(t * 3 + dx);
    c.save();
    c.translate(x + dx, y - 6);
    c.scale(k * pulse, k / pulse);
    curve(c, [[24, 0], [14, -15], [-8, -17], [-20, -9], [-20, 9], [-8, 17], [14, 15]], true);
    c.fillStyle = round(c, 4, -4, 2, 26, [[0, 'rgba(240,248,255,.25)'], [0.7, 'rgba(180,210,240,.35)'], [1, 'rgba(220,238,255,.75)']]);
    c.fill();
    c.strokeStyle = 'rgba(230,244,255,.8)';
    c.lineWidth = 1.2;
    c.stroke();
    c.beginPath();
    c.ellipse(-3, 0, 11, 8, 0, 0, TAU);
    c.strokeStyle = 'rgba(200,225,250,.5)';
    c.stroke();
    c.restore();
  }
};

const vampire: Draw = (c, t) => {
  const breathe = Math.sin(t * 1.5);
  const flap = Math.sin(t * 2.6);
  c.save();
  c.rotate(-0.16);
  // one of its two long threads
  limb(c, arm([14, 18], 0.5, 118, 1.4, t * 0.8, -0.7), 1.8, 0.8, '#c98072');
  // eight arms joined by a web, like a cloak
  const tips: P[] = [];
  for (let i = 0; i < 8; i++) {
    const s = (i - 3.5) / 3.5;
    tips.push([s * (46 + 6 * breathe), 68 - Math.abs(s) * 14 + 4 * Math.sin(t * 1.3 + i)]);
  }
  c.beginPath();
  c.moveTo(-24, 0);
  c.quadraticCurveTo(-40, 26, tips[0][0], tips[0][1]);
  for (let i = 1; i < 8; i++) c.quadraticCurveTo((tips[i - 1][0] + tips[i][0]) / 2, (tips[i - 1][1] + tips[i][1]) / 2 - 16, tips[i][0], tips[i][1]);
  c.quadraticCurveTo(40, 26, 24, 0);
  c.closePath();
  c.fillStyle = shade(c, 0, 0, 0, 70, [[0, '#8f2f26'], [0.5, '#6b1f1d'], [1, '#3d1114']]);
  c.fill();
  tips.forEach(([x, y], i) => {
    const s = (i - 3.5) / 3.5;
    const pts: P[] = [[s * 16, 4], [s * 32, 24], [s * 44, 46], [x, y]];
    limb(c, pts, 8, 2, i % 2 ? '#a83c30' : '#8c2c26');
    // soft fingers along the arm
    c.strokeStyle = 'rgba(235,150,130,.55)';
    c.lineWidth = 1.2;
    for (let j = 0; j < 4; j++) {
      const k = 0.35 + j * 0.17;
      const ax = mix(s * 16, x, k);
      const ay = mix(4, y, k);
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(ax + 5, ay + 5);
      c.stroke();
    }
  });
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 20, -40);
    c.rotate(s * (0.35 + flap * 0.42));
    fin(c, [[0, 8], [s * 20, 6], [s * 28, -4], [s * 18, -12], [0, -7]], '#a8443a', 5);
    c.restore();
  }
  curve(c, [[-26, 4], [-30, -24], [-20, -50], [0, -60], [20, -50], [30, -24], [26, 4], [0, 12]], true);
  c.fillStyle = round(c, 8, -34, 4, 62, [[0, '#d4685a'], [0.45, '#a23a30'], [1, '#571a1a']]);
  c.fill();
  eye(c, 15, -12, 9.5, '#8fc9ee', 0.5);
  c.restore();
};

/* ------------------------------------------------------------------ the midnight water */

const VIPER: Fish = {
  len: 150, sway: 0.09, beat: 4, k: 4.4,
  top: [[0, 5], [0.05, 10], [0.13, 11], [0.3, 11], [0.6, 8], [0.9, 3], [1, 2]],
  bot: [[0, 2], [0.05, 4], [0.12, 9], [0.3, 11], [0.6, 8], [0.9, 3], [1, 2]],
  back: '#141f30', side: '#3c5870', belly: '#1d2c3e',
};
const viperfish: Draw = (c, t) => {
  const at = spine(VIPER, t);
  tail(c, at, [[1, -1.5], [-12, -13], [-17, -12], [-9, 0], [-17, 13], [-12, 14], [1, 1.5]], '#33485e', 5, 0.9);
  fin(c, [[at(0.8)[0], at(0.8)[1] + 4], [at(0.86)[0], at(0.86)[1] + 15], [at(0.92)[0], at(0.92)[1] + 3]], '#33485e', 3, 0.9);
  // the first ray of the back fin arches forward over the head with a light at its tip
  const [dx, dy] = at(0.17);
  c.strokeStyle = '#5b7890';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(dx, dy - 9);
  c.bezierCurveTo(dx - 4, dy - 46, dx + 34, dy - 58 + 4 * Math.sin(t * 1.7), dx + 50, dy - 34 + 5 * Math.sin(t * 1.7));
  c.stroke();
  fin(c, [[dx + 2, dy - 9], [dx - 6, dy - 26], [dx - 14, dy - 24], [dx - 16, dy - 9]], '#33485e', 4, 0.9);
  // the lower jaw drops open and shut
  const gape = 0.34 + 0.2 * Math.max(0, Math.sin(t * 0.8));
  const [jx, jy] = at(0.1);
  c.save();
  c.translate(jx, jy + 3);
  c.rotate(gape);
  c.fillStyle = shade(c, 0, 0, 0, 9, [[0, '#6c2f35'], [0.4, '#26384c'], [1, '#121c2b']]);
  poly(c, [[-4, -2], [27, -1], [30, 3], [20, 7], [-4, 9]]);
  c.fill();
  c.fillStyle = '#eaf3f8';
  for (const [x, h] of [[27, 21], [21, 13], [15, 15], [8, 8]]) {
    poly(c, [[x - 1.6, 0], [x + 0.6, -h], [x + 1.8, 0]]);
    c.fill();
  }
  c.restore();
  body(c, VIPER, t, (m) => {
    // six-sided scales, only just seen
    c.strokeStyle = 'rgba(150,200,225,.3)';
    c.lineWidth = 0.9;
    for (let i = 0; i < 26; i++) for (const r of [-6, 0, 6]) {
      const [x, y] = m(0.16 + i * 0.031 + (r ? 0.015 : 0));
      c.beginPath();
      for (let j = 0; j <= 6; j++) c.lineTo(x + 3 * Math.cos((j * TAU) / 6), y + r * (1 - i * 0.022) + 3 * Math.sin((j * TAU) / 6));
      c.stroke();
    }
  });
  c.fillStyle = '#eaf3f8';
  for (const [s, h] of [[0.012, 17], [0.04, 12], [0.066, 9]]) {
    const [x, y] = at(s);
    poly(c, [[x - 2, y + 1], [x - 0.4, y + h], [x + 1.6, y + 1]]);
    c.fill();
  }
  eye(c, at(0.05)[0], at(0.05)[1] - 4, 4.8, '#9fd0dc', 0.55);
  c.fillStyle = '#8fd3e8';
  for (let i = 0; i < 20; i++) {
    const [x, y] = at(0.14 + i * 0.04);
    dot(c, x, y + read(VIPER.bot, 0.14 + i * 0.04) - 1.6, 1.2);
  }
};

const whale: Draw = (c, t) => {
  const beat = Math.sin(t * 1.1);
  c.save();
  c.rotate(0.2);
  const back: P[] = [[250, -44], [236, -62], [170, -68], [80, -66], [0, -60], [-70, -50], [-120, -34], [-170, -20 + beat * 3], [-216, -9 + beat * 8]];
  const under: P[] = [[-216, 7 + beat * 8], [-160, 20 + beat * 3], [-90, 42], [-10, 56], [70, 56], [140, 44], [196, 22], [246, 20], [258, -8]];
  // the flukes beat up and down, so from the side they show as a leaf that thins and widens
  c.save();
  c.translate(-212, -1 + beat * 8);
  c.rotate(-beat * 0.3);
  for (const s of [-1, 1]) {
    curve(c, [[4, -5], [-26, -7 + s * 9], [-62, -4 + s * (18 + beat * 7)], [-52, s * 8], [-34, 3 + s * 3], [4, 6]]);
    c.closePath();
    c.fillStyle = s < 0 ? '#3a4149' : '#4d565f';
    c.fill();
  }
  c.restore();
  // the long thin lower jaw hangs a little open
  c.save();
  c.translate(118, 40);
  c.rotate(0.1 + 0.05 * Math.sin(t * 0.7));
  curve(c, [[-14, -8], [40, -9], [96, -11], [112, -8], [96, -1], [36, 7], [-14, 8]], true);
  c.fillStyle = shade(c, 0, -11, 0, 8, [[0, '#d9cfc8'], [0.4, '#7b7f84'], [1, '#474e56']]);
  c.fill();
  c.fillStyle = '#efe9db';
  for (let x = 14; x < 104; x += 8) {
    poly(c, [[x - 2, -9], [x, -15], [x + 2, -9]]);
    c.fill();
  }
  c.restore();
  curve(c, [...back, ...under], true);
  c.fillStyle = shade(c, 0, -68, 0, 58, [[0, '#4b545d'], [0.28, '#7a848c'], [0.6, '#5b646c'], [1, '#2d343b']]);
  c.fill();
  c.save();
  c.clip();
  // wrinkles behind the head, scars left by squid, and the pale mouth
  c.lineWidth = 2;
  for (let i = 0; i < 30; i++) {
    const [a, b, d] = SPECKS[i];
    const x = 60 - a * 250;
    const y = -46 + b * 88;
    c.strokeStyle = i % 2 ? 'rgba(20,26,32,.28)' : 'rgba(200,212,220,.14)';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x - 18 - d * 16, y + 5 - d * 8, x - 38 - d * 30, y + 2);
    c.stroke();
  }
  c.strokeStyle = 'rgba(222,230,234,.4)';
  for (const [x, y, r] of [[206, -30, 7], [186, -14, 5], [222, -8, 6], [160, -40, 5], [176, -46, 4]]) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(150, -56);
  c.quadraticCurveTo(200, -34, 236, -40);
  c.stroke();
  c.fillStyle = shade(c, 0, 14, 0, 30, [[0, 'rgba(230,222,214,0)'], [1, 'rgba(230,222,214,.7)']]);
  c.fillRect(120, 12, 140, 30);
  c.fillStyle = shade(c, 260, 0, -220, 0, [[0, 'rgba(255,255,255,.1)'], [0.3, 'rgba(255,255,255,0)'], [1, 'rgba(0,8,18,.35)']]);
  c.fillRect(-240, -90, 520, 180);
  c.restore();
  // a low hump, a flipper like a paddle, a small eye above the corner of the jaw
  curve(c, [[-84, -47], [-104, -56], [-122, -44], [-140, -34], [-128, -28], [-90, -38]], true);
  c.fillStyle = '#5a636b';
  c.fill();
  c.save();
  c.translate(66, 36);
  c.rotate(0.5 + beat * 0.12);
  curve(c, [[12, -8], [4, 22], [-18, 42], [-30, 38], [-24, 14], [-12, -8]], true);
  c.fillStyle = shade(c, 0, -8, 0, 42, [[0, '#59626a'], [1, '#31383f']]);
  c.fill();
  c.restore();
  eye(c, 116, 14, 4.6, '#6a5a48', 0.6);
  c.strokeStyle = 'rgba(18,24,30,.5)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(116, 14, 8, Math.PI * 1.05, Math.PI * 1.9);
  c.stroke();
  c.restore();
};

const LURE: P = [66, -44];
const anglerfish: Draw = (c, t) => {
  const w = Math.sin(t * 3.2) * 3;
  const gape = 0.5 + 0.5 * Math.sin(t * 0.6);
  fin(c, [[-48, -7], [-70, -20 + w], [-76, -2 + w], [-70, 18 + w], [-48, 8]], '#2a2430', 7, 0.95);
  fin(c, [[-20, -32], [-34, -46], [-46, -40], [-44, -18]], '#2a2430', 5, 0.95);
  // the rod and its lure
  c.strokeStyle = '#4a3f4c';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(18, -36);
  c.quadraticCurveTo(34, -66 + w * 0.4, LURE[0], LURE[1] + w * 0.6);
  c.stroke();
  c.fillStyle = '#cfe8ee';
  dot(c, LURE[0], LURE[1] + w * 0.6, 5);
  const bodyShape: P[] = [[40, -30], [14, -42], [-20, -36], [-48, -12], [-50, 10], [-28, 34], [6, 46], [34, 40 + gape * 5], [52, 24 + gape * 8], [38, 4], [50, -10]];
  curve(c, bodyShape, true);
  c.fillStyle = round(c, 6, -16, 6, 70, [[0, '#6e5a63'], [0.45, '#3f323c'], [1, '#17121a']]);
  c.fill();
  c.save();
  c.clip();
  speckle(c, -50, -42, 100, 86, 90, 2.2, 'rgba(150,120,130,.22)');
  c.restore();
  // the great mouth
  c.beginPath();
  c.moveTo(54, -15);
  c.quadraticCurveTo(26, 2, 22, 12 + gape * 4);
  c.quadraticCurveTo(34, 26 + gape * 6, 56, 24 + gape * 9);
  c.quadraticCurveTo(50, 6, 54, -15);
  c.closePath();
  c.fillStyle = shade(c, 22, 0, 56, 0, [[0, '#0a0508'], [1, '#4c2028']]);
  c.fill();
  c.fillStyle = '#e8eef0';
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const x = mix(52, 28, k);
    const h = 13 - i * 1.2 + (i % 2) * 4;
    const y = -13 + 18 * k + 6 * k * (1 - k);
    poly(c, [[x + 2, y - 1], [x - 1, y + h], [x - 3, y]]);
    c.fill();
    const y2 = 24 + gape * 9 - 12 * k * k - gape * 3 * k;
    poly(c, [[x + 2, y2], [x + 0.5, y2 - h * 1.15], [x - 3, y2]]);
    c.fill();
  }
  fin(c, [[-14, 6], [-32, 0 + w], [-36, 12 + w], [-28, 20], [-12, 16]], '#564752', 6);
  eye(c, 28, -21, 4, '#9ab6bd', 0.5);
};

const gulper: Draw = (c, t) => {
  const open = Math.pow(0.5 + 0.5 * Math.sin(t * 0.9), 2);
  // a tail like a whip
  const pts: P[] = [];
  for (let i = 0; i <= 40; i++) {
    const s = i / 40;
    pts.push([60 - s * 236, 22 * s * Math.sin(t * 1.8 - s * 8) + 4 * s]);
  }
  limb(c, pts, 22, 1.6, shade(c, 0, -14, 0, 14, [[0, '#20242c'], [0.4, '#4a5360'], [1, '#12151b']]));
  c.strokeStyle = 'rgba(120,136,150,.4)';
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 4; i < 38; i++) c.lineTo(pts[i][0], pts[i][1] - 11 * (1 - i / 40) - 3);
  c.stroke();
  // the jaws: long, thin and joined by a pouch of loose skin
  const drop = 16 + open * 62;
  c.beginPath();
  c.moveTo(150, -12 - open * 14);
  c.quadraticCurveTo(100, -22 - open * 10, 52, -10);
  c.quadraticCurveTo(44, 8, 58, 14);
  c.quadraticCurveTo(84, drop + 12, 146, drop * 0.72);
  c.quadraticCurveTo(110, drop * 0.3, 150, -12 - open * 14);
  c.closePath();
  c.fillStyle = shade(c, 0, -30, 0, drop + 10, [[0, '#2a2f38'], [0.35, '#5b6370'], [0.7, '#39404b'], [1, '#171b22']]);
  c.fill();
  c.strokeStyle = 'rgba(140,150,164,.35)';
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(70 + i * 12, -8 - open * 6);
    c.quadraticCurveTo(70 + i * 11, drop * 0.4, 76 + i * 10, drop * 0.86 - i);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(150, -12 - open * 14);
  c.quadraticCurveTo(104, 4, 98, drop * 0.36);
  c.quadraticCurveTo(112, drop * 0.62, 146, drop * 0.72);
  c.quadraticCurveTo(128, drop * 0.3, 150, -12 - open * 14);
  c.fillStyle = '#0b0709';
  c.fill();
  eye(c, 137, -11.4 - open * 11.4, 2.5, '#a8c4d0', 0.5);
};

/** the bones of a whale on the mud, with white mats of bacteria and hagfish at their meal */
const hagfish: Draw = (c, t) => {
  c.save();
  c.translate(0, 4);
  c.fillStyle = 'rgba(12,16,18,.5)';
  c.beginPath();
  c.ellipse(0, 0, 230, 12, 0, 0, TAU);
  c.fill();
  const bone = (g: CanvasGradient | string) => (c.fillStyle = g);
  const ivory = shade(c, 0, -80, 0, 0, [[0, '#f0e8d2'], [0.6, '#c4b797'], [1, '#6f6751']]);
  // backbone
  for (let i = 0; i < 20; i++) {
    const x = 78 - i * 15;
    const y = -26 + 14 * Math.pow(i / 20, 1.6);
    const r = 9 - i * 0.28;
    bone(ivory);
    c.beginPath();
    c.ellipse(x, y, r * 0.8, r, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(70,60,40,.5)';
    c.lineWidth = 1;
    c.stroke();
    limb(c, [[x, y - r + 2], [x - 4, y - r - 10 + i * 0.35]], 4, 2, ivory);
  }
  // ribs stand up in arches
  for (let i = 0; i < 9; i++) {
    const x = 64 - i * 16;
    const h = 62 * Math.sin(Math.PI * (0.24 + i * 0.075));
    limb(c, [[x, -24], [x + 12, -h * 0.7 - 20], [x + 4, -h - 24], [x - 16, -h - 12], [x - 24, -h * 0.4]], 6.5, 2.4, i % 2 ? ivory : shade(c, 0, -90, 0, 0, [[0, '#d9cfb4'], [1, '#6a614c']]));
  }
  // the skull with its long jaws
  curve(c, [[92, -16], [98, -48], [122, -54], [150, -36], [196, -16], [214, -8], [196, -3], [110, -2]], true);
  bone(ivory);
  c.fill();
  c.strokeStyle = 'rgba(70,60,40,.55)';
  c.stroke();
  c.fillStyle = '#3b3427';
  c.beginPath();
  c.ellipse(118, -28, 9, 7, 0.3, 0, TAU);
  c.fill();
  limb(c, [[104, -6], [150, -2], [206, 1]], 7, 3, ivory);
  // what is left of the skin, and mats of bacteria
  curve(c, [[-60, -14], [-20, -34], [30, -32], [64, -12], [30, -3], [-40, -2]], true);
  c.fillStyle = shade(c, 0, -34, 0, 0, [[0, 'rgba(126,92,86,.95)'], [1, 'rgba(66,46,46,.95)']]);
  c.fill();
  speckle(c, -210, -8, 420, 10, 90, 3.2, 'rgba(240,244,238,.6)');
  // hagfish: pink-grey, no jaws, no fins but a fringe round the tail
  const eels: [number, number, number, number][] = [[-70, -16, 0.2, 0], [-14, -30, -0.6, 1.4], [36, -24, 0.4, 2.6], [70, -6, -0.2, 3.8], [-116, -5, 0.1, 5]];
  for (const [x, y, dir, phase] of eels) {
    const p: P[] = [];
    for (let i = 0; i <= 22; i++) {
      const s = i / 22;
      p.push([x - Math.cos(dir) * s * 74 + 6 * s * Math.sin(t * 2 + phase), Math.min(-3, y + Math.sin(dir) * s * 50 + 13 * s * Math.sin(t * 2.4 + phase - s * 6))]);
    }
    limb(c, p, 9, 4, shade(c, 0, y - 12, 0, y + 16, [[0, '#c79a9a'], [0.5, '#8f6a70'], [1, '#4d383f']]));
    c.strokeStyle = 'rgba(240,214,210,.5)';
    c.lineWidth = 1;
    c.beginPath();
    p.forEach(([px, py], i) => (i ? c.lineTo(px, py - 2) : c.moveTo(px, py - 2)));
    c.stroke();
    for (const a of [-0.5, 0, 0.5]) {
      c.beginPath();
      c.moveTo(p[0][0], p[0][1]);
      c.lineTo(p[0][0] + 7 * Math.cos(a), p[0][1] + 7 * Math.sin(a));
      c.stroke();
    }
  }
  c.restore();
};

const dumbo: Draw = (c, t) => {
  const flap = Math.sin(t * 2.2);
  c.save();
  c.rotate(0.1);
  const tips: P[] = [];
  for (let i = 0; i < 7; i++) {
    const s = (i - 3) / 3;
    tips.push([s * 44 + 3 * Math.sin(t * 1.2 + i), 56 - Math.abs(s) * 16 + 5 * Math.sin(t * 1.5 + i * 1.3)]);
  }
  c.beginPath();
  c.moveTo(-24, 6);
  c.quadraticCurveTo(-40, 20, ...tips[0]);
  for (let i = 1; i < 7; i++) c.quadraticCurveTo((tips[i - 1][0] + tips[i][0]) / 2, (tips[i - 1][1] + tips[i][1]) / 2 - 14, ...tips[i]);
  c.quadraticCurveTo(40, 20, 24, 6);
  c.closePath();
  c.fillStyle = shade(c, 0, 0, 0, 58, [[0, '#e8a58c'], [0.5, '#c97a68'], [1, '#7d413f']]);
  c.fill();
  tips.forEach(([x, y], i) => limb(c, [[((i - 3) / 3) * 15, 6], [((i - 3) / 3) * 34, 24], [x, y]], 9, 3, i % 2 ? '#f0b49c' : '#dc927c'));
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 22, -26);
    c.rotate(s * (-0.35 + flap * 0.55));
    fin(c, [[0, 8], [s * 18, 12], [s * 36, 4], [s * 34, -8], [s * 14, -10], [0, -7]], shade(c, 0, -12, 0, 12, [[0, '#f6c4ad'], [1, '#c47b69']]), 7);
    c.restore();
  }
  curve(c, [[-27, 8], [-31, -14], [-22, -38], [0, -48], [22, -38], [31, -14], [27, 8], [0, 16]], true);
  c.fillStyle = round(c, 8, -24, 4, 56, [[0, '#ffdcc8'], [0.4, '#eea98f'], [1, '#a45c50']]);
  c.fill();
  eye(c, 17, -6, 7, '#5b4a44', 0.72);
  c.restore();
};

const onePig: Draw = (c, t) => {
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const x = -20 + i * 8.6;
    const k = Math.sin(t * 2.4 + i * 1.1);
    limb(c, [[x, -8], [x + 1 + k, -3], [x + 1 + k * 2, 0.5]], 7, 5, i % 2 ? '#d9a6a0' : '#c18e8a');
  }
  // long feet that stand up from its back
  for (const [x, l, a] of [[-12, 24, -2.0], [-2, 28, -1.8], [10, 22, -1.2], [17, 20, -0.9]]) limb(c, arm([x, -18], a, l, 0.6, t * 1.1 + x), 4.6, 1.8, '#e6bdb5');
  curve(c, [[30, -8], [27, -18], [10, -23], [-14, -21], [-29, -14], [-28, -6], [-8, -4], [16, -4]], true);
  c.fillStyle = round(c, 4, -16, 2, 34, [[0, 'rgba(255,232,224,.96)'], [0.5, 'rgba(232,184,176,.95)'], [1, 'rgba(158,108,108,.95)']]);
  c.fill();
  c.strokeStyle = 'rgba(120,70,74,.35)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(22, -11);
  c.bezierCurveTo(8, -18, -4, -8, -22, -13);
  c.stroke();
  // feelers round the mouth, busy in the mud
  for (let i = 0; i < 5; i++) limb(c, arm([28, -7], 0.3 + i * 0.22, 9 + 2 * Math.sin(t * 3 + i), 0.5, t), 3.2, 2.2, '#f0cbc2');
};
const pigs: Draw = (c, t) => {
  for (const [x, k, p] of [[-78, 0.86, 1], [4, 1.1, 0], [82, 0.92, 2.4]]) {
    c.save();
    c.translate(x, 3);
    c.scale(k, k);
    onePig(c, t + p);
    c.restore();
  }
};

const TRIPOD: Fish = {
  len: 104, sway: 0.02, beat: 1.4,
  top: [[0, 2], [0.07, 5], [0.2, 7.5], [0.45, 7.5], [0.8, 4], [1, 2.4]],
  bot: [[0, 2.4], [0.07, 4.6], [0.2, 6.5], [0.45, 6], [0.8, 3.4], [1, 2.4]],
  back: '#5c564c', side: '#a89f8e', belly: '#d8d2c4',
};
const tripod: Draw = (c, t) => {
  const lean = Math.sin(t * 0.5) * 2;
  c.save();
  c.translate(0, -74);
  c.lineCap = 'round';
  const at = spine(TRIPOD, t);
  const ray = (from: P, to: P) => {
    c.beginPath();
    c.moveTo(...from);
    c.quadraticCurveTo((from[0] + to[0]) / 2 + 5, (from[1] + to[1]) / 2 - 6, ...to);
    c.stroke();
  };
  c.strokeStyle = '#8f877a';
  c.lineWidth = 2.6;
  ray([18, 5], [30 + lean * 0.2, 75]);
  tail(c, at, [[1, -2], [-12, -12], [-18, -11], [-12, 0], [-16, 9], [1, 2]], '#7b7366', 5);
  fin(c, [[8, -7], [0, -24], [-10, -26], [-14, -7]], '#7b7366', 5);
  body(c, TRIPOD, t);
  c.strokeStyle = '#cfc6b6';
  ray([14, 5], [2 + lean * 0.2, 77]);
  ray([at(1)[0] - 3, at(1)[1] + 3], [-88 + lean * 0.2, 75]);
  // the fins behind the head are held up like feelers
  c.strokeStyle = 'rgba(214,206,190,.85)';
  c.lineWidth = 1.1;
  for (let i = 0; i < 9; i++) {
    const a = -1.9 + i * 0.16 + 0.05 * Math.sin(t * 1.1 + i);
    c.beginPath();
    c.moveTo(24, -4);
    c.quadraticCurveTo(24 + Math.cos(a) * 24, -8 + Math.sin(a) * 26, 24 + Math.cos(a + 0.3) * 50, -6 + Math.sin(a + 0.2) * 44);
    c.stroke();
  }
  c.strokeStyle = 'rgba(40,34,28,.6)';
  c.beginPath();
  c.moveTo(at(0)[0], 1);
  c.lineTo(at(0.1)[0], 2.4);
  c.stroke();
  eye(c, at(0.08)[0], -2, 1.9, '#8a8372', 0.5);
  c.restore();
};

/** `swell` 1 as it lives, up to about 2.4 with the gas in its swim bladder grown; `limp` lets it hang still. */
export function rattailFish(c: C2, t: number, swell = 1, limp = false): void {
  const s = swell - 1;
  const f: Fish = {
    len: 206, sway: limp ? 0.004 : 0.07, beat: limp ? 0.6 : 3, k: 5,
    top: [[0, 7], [0.04, 15], [0.12, 21], [0.24, 21 + s * 12], [0.42, 12 + s * 7], [0.7, 5], [1, 0.8]],
    bot: [[0, 5], [0.04, 11], [0.12, 16 + s * 6], [0.25, 17 + s * 26], [0.42, 10 + s * 10], [0.7, 4], [1, 0.8]],
    back: '#4a4450', side: '#8d8791', belly: '#6d6673',
  };
  const at = spine(f, t);
  // the fins run on under and over the long tail
  const edge = (from: number, dir: 1 | -1, h: number): P[] => {
    const p: P[] = [];
    for (let i = 0; i <= 12; i++) {
      const k = from + ((1 - from) * i) / 12;
      const [x, y] = at(k);
      p.push([x, y + dir * (read(dir > 0 ? f.bot : f.top, k) + h * Math.sin(Math.PI * Math.min(1, 0.16 + i / 13)))]);
    }
    return p;
  };
  const strip = (from: number, dir: 1 | -1, h: number) => {
    poly(c, [...edge(from, dir, h), ...Array.from({ length: 13 }, (_, i): P => at(1 - ((1 - from) * i) / 12))]);
    c.fillStyle = 'rgba(92,84,98,.85)';
    c.fill();
  };
  strip(0.36, 1, 9);
  strip(0.44, -1, 4);
  const [dx, dy] = at(0.23);
  fin(c, [[dx + 8, dy - 19 - s * 11], [dx - 1, dy - 46 - s * 10], [dx - 10, dy - 50 - s * 10], [dx - 14, dy - 18 - s * 10]], '#5a5262', 5);
  body(c, f, t, (m) => {
    c.strokeStyle = 'rgba(24,18,30,.3)';
    c.lineWidth = 1;
    // rough scales in slanting rows
    for (let i = 0; i < 26; i++) {
      const [x, y] = m(0.17 + i * 0.03);
      const h = read(f.top, 0.17 + i * 0.03) + 2;
      c.beginPath();
      c.moveTo(x + 6, y - h);
      c.lineTo(x - 6, y + h + s * 22);
      c.stroke();
    }
    c.strokeStyle = 'rgba(30,22,36,.5)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(m(0.13)[0] + 15, m(0.13)[1] + 1, 20, Math.PI * 0.68, Math.PI * 1.36);
    c.stroke();
  });
  const [qx, qy] = at(0.2);
  fin(c, [[qx, qy + 1], [qx - 20, qy + 4 + (limp ? 6 : 3 * Math.sin(t * 2))], [qx - 33, qy + 12], [qx - 16, qy + 12], [qx, qy + 8]], '#766d7e', 5);
  fin(c, [[at(0.16)[0], at(0.16)[1] + 15 + s * 9], [at(0.2)[0], at(0.2)[1] + 32 + s * 16], [at(0.24)[0], at(0.24)[1] + 34 + s * 20], [at(0.2)[0] + 2, at(0.2)[1] + 16 + s * 18]], '#5a5262', 3);
  // a blunt snout, the mouth beneath it, a barbel on the chin
  const [mx, my] = at(0.03);
  c.strokeStyle = 'rgba(26,18,30,.75)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(mx + 1, my + 9);
  c.quadraticCurveTo(mx - 9, my + (limp ? 13 : 10), mx - 15, my + 7);
  c.stroke();
  limb(c, [[mx - 8, my + 13], [mx - 9, my + 19], [mx - 7, my + 24]], 2.2, 0.9, '#a89fab');
  eye(c, at(0.075)[0], at(0.075)[1] - 5, 9 + s * 0.8, '#8fb9cf', 0.62);
}
const rattail: Draw = (c, t) => rattailFish(c, t);

export const DRAW: Record<AnimalId, Draw> = {
  shark,
  trevally: school(SCHOOL, oneTrevally),
  sunfish,
  swordfish,
  hatchetfish: school(HATCHETS, oneHatchet),
  lanternfish: school(LANTERNS, oneLantern),
  squid,
  isopod,
  siphonophore,
  vampire,
  viperfish,
  whale,
  anglerfish,
  gulper,
  hagfish,
  dumbo,
  seapig: pigs,
  tripod,
  rattail,
};

/* ------------------------------------------------------------------ the light some of them make themselves */

const BLUE = '96,190,255';
const twinkle = (t: number, i: number): number => 0.55 + 0.45 * Math.sin(t * 1.6 + i * 2.4);

/** Drawn over the dark, added to what is there. */
export const GLOW: Partial<Record<AnimalId, Draw>> = {
  hatchetfish: school(HATCHETS, (c, t) => {
    for (let i = 0; i < 8; i++) light(c, 14 - i * 3.4, 19 - Math.abs(i - 2.2) * 2.2, 6, BLUE, 0.5 * twinkle(t * 0.5, i * 0.1));
  }),
  lanternfish: school(LANTERNS, (c, t) => {
    const at = spine(LANTERN, t);
    for (let i = 0; i < 5; i++) light(c, at(0.2 + i * 0.16)[0], at(0.2 + i * 0.16)[1] + 5 - i * 0.8, 6, '120,215,255', 0.75 * twinkle(t, i * 0.4));
    light(c, at(0.06)[0], 1, 7, '150,230,255', 0.7);
  }),
  siphonophore(c, t) {
    for (let i = 0; i < 46; i++) {
      const [x, y] = chain(i / 46, t);
      // a ripple of light runs down the chain
      const k = Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 - i * 0.28), 3);
      light(c, x, y + 3, 9, '90,165,255', 0.12 + 0.6 * k);
    }
  },
  vampire(c, t) {
    c.save();
    c.rotate(-0.16);
    for (let i = 0; i < 8; i++) {
      const s = (i - 3.5) / 3.5;
      light(c, s * (46 + 6 * Math.sin(t * 1.5)), 68 - Math.abs(s) * 14 + 4 * Math.sin(t * 1.3 + i), 10, BLUE, 0.8 * twinkle(t * 1.2, i));
    }
    c.restore();
  },
  viperfish(c, t) {
    const at = spine(VIPER, t);
    for (let i = 0; i < 20; i += 1) {
      const s = 0.14 + i * 0.04;
      light(c, at(s)[0], at(s)[1] + read(VIPER.bot, s) - 1.6, 5, BLUE, 0.6 * twinkle(t * 0.7, i * 0.5));
    }
    const [dx, dy] = at(0.17);
    light(c, dx + 50, dy - 34 + 5 * Math.sin(t * 1.7), 17, '130,220,255', 0.7 + 0.3 * Math.sin(t * 2.3));
  },
  anglerfish(c, t) {
    const y = LURE[1] + Math.sin(t * 3.2) * 1.8;
    const k = 0.78 + 0.22 * Math.sin(t * 1.9);
    light(c, LURE[0], y, 64, '110,225,235', 0.34 * k);
    light(c, LURE[0], y, 20, '170,250,250', k);
  },
  gulper(c, t) {
    light(c, 60 - 236, 22 * Math.sin(t * 1.8 - 8) + 4, 26, '255,120,170', 0.55 + 0.35 * Math.sin(t * 2.6));
  },
};

/** How large an animal is drawn, for its picture in the logbook: middle and half-size, in units. */
export const FRAME: Record<AnimalId, { x: number; y: number; w: number; h: number }> = {
  shark: { x: -12, y: 0, w: 116, h: 62 },
  trevally: { x: 0, y: 0, w: 112, h: 66 },
  sunfish: { x: 0, y: 0, w: 122, h: 122 },
  swordfish: { x: -12, y: -4, w: 156, h: 64 },
  hatchetfish: { x: -4, y: 4, w: 92, h: 58 },
  lanternfish: { x: -4, y: 0, w: 134, h: 68 },
  squid: { x: 38, y: 0, w: 224, h: 70 },
  isopod: { x: 6, y: -16, w: 80, h: 32 },
  siphonophore: { x: 8, y: 16, w: 330, h: 90 },
  vampire: { x: 6, y: 6, w: 80, h: 78 },
  viperfish: { x: 8, y: -14, w: 104, h: 60 },
  whale: { x: 0, y: 0, w: 290, h: 128 },
  anglerfish: { x: -2, y: -4, w: 82, h: 62 },
  gulper: { x: -10, y: 16, w: 184, h: 66 },
  hagfish: { x: 0, y: -42, w: 226, h: 60 },
  dumbo: { x: 0, y: 4, w: 66, h: 60 },
  seapig: { x: 0, y: -18, w: 122, h: 38 },
  tripod: { x: -8, y: -56, w: 94, h: 66 },
  rattail: { x: -4, y: -4, w: 116, h: 52 },
};

/** An animal in full light, fitted into a box: the picture in the logbook. */
export function portrait(c: C2, id: AnimalId, w: number, h: number, t = 0.6): void {
  const f = FRAME[id];
  const k = clamp(Math.min(w / (f.w * 2), h / (f.h * 2)), 0.05, 4);
  c.save();
  c.translate(w / 2 - f.x * k, h / 2 - f.y * k);
  c.scale(k, k);
  DRAW[id](c, t);
  c.restore();
}
