// The small submarine of the deep dive, painted with the canvas's own gradients: a steel hull with a clear dome in
// front, a rail on top, tanks and skids below, a propeller and a lamp that turns. Drawn round its middle, facing
// right, about 120 units long. As the hull is overloaded its outline is pushed in along creases, the rivets go and
// the rail bends; when it gives way the whole of it is crushed inwards. Nobody is shown inside.
import { clamp, lerp, smooth, TAU } from '../../core/math';
import { curve, dot, light, limb, rattailFish, round, shade, type C2 } from './animals';

type P = [number, number];

export interface SubLook {
  /** 1 facing right, -1 facing left */
  face: number;
  /** where the lamp points, in radians: 0 right, positive down */
  aim: number;
  /** how far the hull is bent in, 0 to 1 */
  dent: number;
  /** rivets lost, 0 to 9 */
  rivets: number;
  /** the cabin light, 0 to 1 */
  cabin: number;
  /** the propeller's turn, in radians */
  prop: number;
  /** nose down, in radians */
  tilt: number;
  /** seconds since the hull gave way, or 0 */
  crushed: number;
  /** the fish in the rail: how swollen it is (1 as it lives), or 0 for none; limp once its swim bladder has burst */
  fish: number;
  limp: boolean;
  t: number;
}

const HULL: P[] = [[-60, 3], [-54, -8], [-38, -18], [-14, -25], [8, -28], [28, -26], [42, -17], [49, 0], [42, 17], [28, 25], [8, 27], [-14, 24], [-38, 17], [-54, 10]];
/** where the hull gives first: [along the outline 0..1, how wide, how deep in units] */
const DENTS: [number, number, number][] = [[0.17, 0.06, 13], [0.33, 0.045, 10], [0.68, 0.06, 14], [0.83, 0.05, 12], [0.05, 0.04, 7], [0.55, 0.05, 8], [0.26, 0.03, 7], [0.76, 0.03, 7]];

/** The outline, smooth as built, creased as it is pushed in. */
function hullPath(dent: number): P[] {
  const n = HULL.length;
  const out: P[] = [];
  const N = 84;
  for (let i = 0; i < N; i++) {
    const u = i / N;
    const f = u * n;
    const a = Math.floor(f);
    const k = f - a;
    // Catmull-Rom through the points
    const p = [-1, 0, 1, 2].map((j) => HULL[(a + j + n) % n]);
    const at = (d: 0 | 1): number =>
      0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * k + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * k * k + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * k * k * k);
    let x = at(0);
    let y = at(1);
    if (dent > 0) {
      let push = 0;
      for (const [c, w, depth] of DENTS) {
        const off = Math.abs(((u - c + 1.5) % 1) - 0.5);
        push += depth * Math.pow(Math.max(0, 1 - off / w), 0.8);
      }
      const len = Math.hypot(x, y) || 1;
      const by = push * dent * (1.9 - 0.6 * dent);
      x -= (x / len) * by;
      y -= (y / len) * by;
    }
    out.push([x, y]);
  }
  return out;
}
function trace(c: C2, pts: P[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/** Metal lit from above. */
const steel = (c: C2, y0: number, y1: number, top: string, mid: string, low: string): CanvasGradient => shade(c, 0, y0, 0, y1, [[0, top], [0.32, mid], [0.68, mid], [1, low]]);

export function drawSub(c: C2, s: SubLook): void {
  c.save();
  const side = Math.abs(s.face) < 0.18 ? 0.18 * Math.sign(s.face || 1) : s.face;
  if (s.crushed > 0) return crushedSub(c, s, side);
  c.rotate(s.tilt);
  c.scale(side, 1);
  whole(c, s);
  c.restore();
  lamp(c, s, side);
}

function whole(c: C2, s: SubLook): void {
  const d = s.dent;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // skids and their struts
  c.strokeStyle = '#2c3a4a';
  c.lineWidth = 3;
  for (const x of [-26, 18]) {
    c.beginPath();
    c.moveTo(x, 20);
    c.lineTo(x - 3, 41);
    c.stroke();
  }
  limb(c, [[-44, 40], [-38, 43], [26, 43], [36, 38]], 5, 5, steel(c, 38, 46, '#8fa1b2', '#4c5d6f', '#1e2935'));
  // the tail: fins, a ring and the propeller in it
  for (const dir of [-1, 1]) {
    curve(c, [[-40, dir * 8], [-58, dir * 26], [-70, dir * 27], [-66, dir * 9], [-52, dir * 3]], true);
    c.fillStyle = dir < 0 ? '#e0893a' : '#a8581f';
    c.fill();
    c.strokeStyle = 'rgba(40,18,6,.5)';
    c.lineWidth = 1;
    c.stroke();
  }
  c.fillStyle = 'rgba(190,214,232,.28)';
  c.beginPath();
  c.ellipse(-73, 1, 3.4, 15, 0, 0, TAU);
  c.fill();
  for (let i = 0; i < 3; i++) {
    const k = Math.sin(s.prop + (i * TAU) / 3);
    limb(c, [[-73, 1], [-73 + 1.5 * k, 1 + 7 * k], [-73, 1 + 14 * k]], 3, 6, i ? '#b48a3e' : '#dcb565');
  }
  c.strokeStyle = steel(c, -18, 20, '#dfe9f1', '#7f91a2', '#2c3947');
  c.lineWidth = 3.4;
  c.beginPath();
  c.ellipse(-73, 1, 5, 17, 0, 0, TAU);
  c.stroke();
  c.fillStyle = '#39485a';
  c.fillRect(-72, -2, 14, 6);

  // the rail on top, straight as built, sagging and torn at one end when bent
  const sag = 13 * d;
  const rail: P[] = [[-40, -36 + sag * 0.3], [-26, -41 + sag * 0.9], [-10, -43 + sag * 1.25], [6, -43 + sag * 0.7], [18, -41 - d * 6]];
  c.strokeStyle = '#55677a';
  c.lineWidth = 2.6;
  for (const [x, k] of [[-38, 0], [-18, 1.5], [2, 3]] as const) {
    const top = rail[Math.round(k)] ?? rail[4];
    c.beginPath();
    c.moveTo(x, -17 - (x + 38) * 0.2);
    c.quadraticCurveTo(x + d * 6, -32, top[0], top[1]);
    c.stroke();
  }
  c.strokeStyle = shade(c, 0, -46, 0, -34, [[0, '#f2f7fb'], [1, '#7a8c9d']]);
  c.lineWidth = 3.4;
  curve(c, rail);
  c.stroke();

  // the hatch
  curve(c, [[-8, -24], [-7, -34], [2, -37], [14, -34], [16, -25]], true);
  c.fillStyle = steel(c, -38, -24, '#f6c277', '#cf7a2c', '#7c3f12');
  c.fill();
  c.fillStyle = 'rgba(255,240,210,.5)';
  c.fillRect(-3, -34, 12, 1.6);

  const hull = hullPath(d);
  trace(c, hull);
  c.fillStyle = steel(c, -28, 28, '#ffd089', '#e98f35', '#7d3d10');
  c.fill();
  c.save();
  c.clip();
  // a white band, plate seams, the turn of the body into shade
  c.fillStyle = steel(c, -28, 28, '#ffffff', '#dfe6ea', '#76828c');
  c.fillRect(-36, -40, 10, 80);
  c.strokeStyle = 'rgba(70,30,6,.42)';
  c.lineWidth = 1.1;
  for (const x of [-46, -20, -4, 10]) {
    c.beginPath();
    c.moveTo(x, -34);
    c.quadraticCurveTo(x + 5 - d * 7, 0, x, 34);
    c.stroke();
  }
  c.fillStyle = shade(c, 0, -30, 0, 30, [[0, 'rgba(255,255,255,.0)'], [0.12, 'rgba(255,255,255,.5)'], [0.26, 'rgba(255,255,255,0)'], [0.7, 'rgba(40,14,0,.0)'], [1, 'rgba(30,10,0,.55)']]);
  c.fillRect(-70, -34, 130, 68);
  // each crease: a dark hollow with a bright lip
  if (d > 0.02) {
    for (const [x, y, a, l] of [[-24, -14, 0.5, 26], [4, -18, -0.3, 22], [-30, 12, -0.4, 26], [2, 16, 0.35, 24], [-46, 0, 1.4, 14], [-10, 2, 0.1, 30]]) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.scale(1, 0.42);
      c.fillStyle = round(c, 0, 0, 0, l, [[0, `rgba(36,12,2,${0.75 * d})`], [0.6, `rgba(50,20,4,${0.4 * d})`], [1, 'rgba(50,20,4,0)']]);
      dot(c, 0, 0, l);
      c.restore();
      c.strokeStyle = `rgba(255,232,196,${0.75 * d})`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x - Math.cos(a) * l * 0.7, y - Math.sin(a) * l * 0.7 + 5 * d);
      c.lineTo(x, y + 7 * d);
      c.lineTo(x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.7 + 4 * d);
      c.stroke();
    }
  }
  c.restore();
  trace(c, hull);
  c.strokeStyle = 'rgba(48,20,4,.7)';
  c.lineWidth = 1.2;
  c.stroke();
  // rivets along two seams; the ones that have gone leave a dark hole
  for (let i = 0; i < 18; i++) {
    const row = i % 2 ? -4 : -20;
    const y = -20 + Math.floor(i / 2) * 5;
    const gone = ((i * 7) % 18) / 2 < s.rivets;
    c.fillStyle = gone ? '#1c0b02' : '#ffe2b4';
    dot(c, row + 3 - d * 3 * (1 - Math.abs(y) / 24), y, gone ? 1.7 : 1.15);
  }

  // the ballast tank on its side
  curve(c, [[-34, 20], [-26, 13], [10, 13], [20, 20], [10, 27], [-26, 27]], true);
  c.fillStyle = steel(c, 12, 28, '#a8c6dc', '#4f7897', '#1b3246');
  c.fill();
  c.strokeStyle = 'rgba(10,26,40,.6)';
  c.lineWidth = 1;
  c.stroke();

  dome(c, s);
  if (s.fish) {
    c.save();
    // it lies higher in the rail as it swells
    const up = (s.fish - 1) * 11;
    c.translate(-14, -47 + sag * 0.9 - up);
    c.rotate(s.limp ? 0.16 : -0.1 + 0.06 * Math.sin(s.t * 5));
    c.scale(0.46, 0.46);
    rattailFish(c, s.t * (s.limp ? 0.3 : 1.4), s.fish, s.limp);
    c.restore();
    // the bent rail goes round it
    c.strokeStyle = '#e4ecf2';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-20, -42 + sag);
    c.quadraticCurveTo(-8, -59 + sag * 0.6 - up * 1.7, 4, -41 + sag);
    c.stroke();
  }
}

/** the clear dome in front, with the lit cabin behind it: a seat, a lever, a panel with small lights */
function dome(c: C2, s: SubLook): void {
  const d = s.dent;
  const [x, y, r] = [25, -1, 25];
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = '#0c1c2b';
  c.fill();
  c.clip();
  c.fillStyle = round(c, x - 4, y - 12, 2, 42, [[0, `rgba(255,226,170,${0.95 * s.cabin})`], [0.5, `rgba(214,150,84,${0.62 * s.cabin})`], [1, `rgba(60,40,40,${0.35 * s.cabin})`]]);
  c.fillRect(0, -30, 60, 60);
  c.fillStyle = `rgba(20,28,40,${0.9})`;
  curve(c, [[2, 26], [4, -8], [9, -12], [14, -6], [16, 8], [30, 11], [32, 26]], true);
  c.fill();
  c.fillStyle = '#18222e';
  curve(c, [[34, 26], [36, 8], [44, 2], [56, 6], [56, 26]], true);
  c.fill();
  for (const [px, py, colour] of [[41, 9, '#7ff0a0'], [45, 7, d > 0.5 ? '#ff5a4a' : '#ffd166'], [41, 14, '#7fd4ff'], [46, 12, d > 0 ? '#ff5a4a' : '#7ff0a0']] as const) {
    c.fillStyle = colour;
    dot(c, px, py, 1.5);
  }
  c.strokeStyle = '#0c131b';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(33, 14);
  c.lineTo(31, 3);
  c.stroke();
  // the clear wall: reflections, and cracks when it is bent
  c.fillStyle = round(c, x, y, r * 0.55, r, [[0, 'rgba(170,220,255,0)'], [0.75, 'rgba(170,220,255,.14)'], [1, 'rgba(200,236,255,.6)']]);
  c.fillRect(-4, -30, 60, 60);
  c.strokeStyle = 'rgba(255,255,255,.7)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, r * 0.76, -2.3, -1.25);
  c.stroke();
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(x, y, r * 0.78, 0.5, 1.1);
  c.stroke();
  if (d > 0.35) {
    c.strokeStyle = `rgba(235,248,255,${clamp((d - 0.35) * 2, 0, 0.95)})`;
    c.lineWidth = 0.9;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.93 + 0.4;
      const reach = (10 + (i % 3) * 7) * clamp((d - 0.3) * 1.7, 0, 1);
      c.beginPath();
      c.moveTo(36, -9);
      c.lineTo(36 + Math.cos(a) * reach * 0.5 + 2, -9 + Math.sin(a) * reach * 0.5);
      c.lineTo(36 + Math.cos(a + 0.3) * reach, -9 + Math.sin(a + 0.3) * reach);
      c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = steel(c, -28, 28, '#fff2d8', '#b9763a', '#4e2a0e');
  c.lineWidth = 3.2;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
}

/** the lamp turns by itself, so it is not mirrored with the hull */
function lamp(c: C2, s: SubLook, side: number): void {
  c.save();
  c.translate(side * 52, 24);
  c.strokeStyle = '#3c4c5d';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-side * 16, -5);
  c.lineTo(0, 0);
  c.stroke();
  c.rotate(s.aim);
  curve(c, [[-9, -4], [-2, -7], [7, -8], [7, 8], [-2, 7], [-9, 4]], true);
  c.fillStyle = steel(c, -8, 8, '#e6eef4', '#7d8fa0', '#28333f');
  c.fill();
  c.fillStyle = '#fffbe8';
  c.beginPath();
  c.ellipse(7, 0, 2.6, 7, 0, 0, TAU);
  c.fill();
  light(c, 8, 0, 24, '255,240,200', 0.8);
  c.restore();
}

/** The hull gives way: in a sixth of a second it is a knot of bent metal, and then it sinks. */
function crushedSub(c: C2, s: SubLook, side: number): void {
  const k = smooth(0, 0.17, s.crushed);
  c.rotate(s.tilt + k * 0.5 + Math.max(0, s.crushed - 0.2) * 0.12);
  c.scale(side * lerp(1, 0.4, k), lerp(1, 0.52, k));
  c.globalAlpha *= 1 - 0.55 * smooth(1.4, 3.4, s.crushed);
  whole(c, { ...s, dent: 1 + k * 1.1, rivets: 9, cabin: s.cabin * (1 - k), fish: 0 });
  c.restore();
}
