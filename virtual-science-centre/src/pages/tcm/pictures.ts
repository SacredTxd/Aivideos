// Pictures of the herbs, drawn in code on a canvas: sixteen dried Chinese herbs as they lie in their drawers, and
// fourteen kitchen herbs as they are picked. The herb pages use them, and so do the open drawers in the hall.
import { rng } from '../../core/math';

type C = CanvasRenderingContext2D;
type R = () => number;
const TAU = Math.PI * 2;

/** a soft shadow under each piece, so that a heap reads as a heap */
function lift(c: C, blur: number, dy: number): void {
  c.shadowColor = 'rgba(38,20,8,0.5)';
  c.shadowBlur = blur;
  c.shadowOffsetY = dy;
}
const flat = (c: C): void => {
  c.shadowColor = 'transparent';
};

function ball(c: C, x: number, y: number, rx: number, ry: number, light: string, mid: string, dark: string): void {
  const g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.05);
  g.addColorStop(0, light);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}

function stroke(c: C, colour: string, width: number, pts: [number, number][]): void {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
  c.stroke();
}

/** A closed outline from a distance for every angle. */
function polar(c: C, n: number, at: (a: number) => number, sx = 1, sy = 1): void {
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const d = at(a);
    c.lineTo(Math.cos(a) * d * sx, Math.sin(a) * d * sy);
  }
  c.closePath();
}

/** Pieces of about `size` spread over the whole box, several deep. */
function heap(c: C, r: R, w: number, h: number, size: number, step: number, draw: (i: number) => void, squash = 1): void {
  const spots: [number, number][] = [];
  const dx = size * step;
  const dy = size * step * squash;
  for (let layer = 0; layer < 2; layer++)
    for (let y = -h / 2 + dy * (layer ? 0.1 : 0.55); y < h / 2 + dy * 0.3; y += dy)
      for (let x = -w / 2 + dx * (layer ? 0.1 : 0.55); x < w / 2 + dx * 0.3; x += dx) spots.push([x + (r() - 0.5) * dx * 0.7, y + (r() - 0.5) * dy * 0.7]);
  const half = spots.length / 2;
  // the lower layer first, each in a mixed order
  const order = spots.map((p, i) => ({ p, k: (i < half ? 0 : 1) + r() })).sort((a, b) => a.k - b.k);
  order.forEach(({ p }, i) => {
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(r() * TAU);
    const s = size * (0.86 + r() * 0.28);
    c.scale(s, s);
    lift(c, size * 0.12, size * 0.05);
    draw(i);
    c.restore();
  });
}

/** A leaf from (0, 0) to (0, -len) with a midrib and side veins; `teeth` cuts its edge. */
function leaf(c: C, x: number, y: number, angle: number, len: number, wid: number, light: string, dark: string, o: { teeth?: number; veins?: number; chevron?: string; tip?: number } = {}): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const outline = (): void => {
    const n = o.teeth ? o.teeth * 2 : 22;
    const tip = o.tip ?? 1;
    const at = (t: number): number => (wid / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.8) * (t > 0.6 ? 1 - (t - 0.6) * (tip - 1) : 1);
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 1; i < n; i++) c.lineTo(at(i / n) * (o.teeth && i % 2 ? 1.1 : 1), -len * (i / n));
    c.lineTo(0, -len);
    for (let i = n - 1; i > 0; i--) c.lineTo(-at(i / n) * (o.teeth && i % 2 ? 1.1 : 1), -len * (i / n));
    c.closePath();
  };
  lift(c, len * 0.09, len * 0.03);
  outline();
  const g = c.createLinearGradient(-wid / 2, 0, wid / 2, 0);
  g.addColorStop(0, dark);
  g.addColorStop(0.48, light);
  g.addColorStop(0.52, dark);
  g.addColorStop(1, light);
  c.fillStyle = g;
  c.fill();
  flat(c);
  c.save();
  outline();
  c.clip();
  if (o.chevron) {
    c.fillStyle = o.chevron;
    c.beginPath();
    c.moveTo(-wid * 0.5, -len * 0.42);
    c.lineTo(0, -len * 0.62);
    c.lineTo(wid * 0.5, -len * 0.42);
    c.lineTo(wid * 0.5, -len * 0.52);
    c.lineTo(0, -len * 0.74);
    c.lineTo(-wid * 0.5, -len * 0.52);
    c.closePath();
    c.fill();
  }
  c.lineCap = 'round';
  const veins = o.veins ?? 5;
  for (let i = 1; i <= veins; i++) {
    const t = -len * (0.1 + (0.68 * i) / (veins + 0.5));
    for (const sg of [-1, 1]) stroke(c, 'rgba(236,248,206,0.35)', len * 0.012, [[0, t], [sg * wid * 0.3, t - len * 0.06], [sg * wid * 0.52, t - len * 0.17]]);
  }
  c.restore();
  stroke(c, 'rgba(238,248,212,0.75)', len * 0.022, [[0, 0], [0, -len * 0.93]]);
  c.restore();
}

/** A bent, tapering root or stem, drawn as a run of short strokes with a lighter side. */
function limb(c: C, from: [number, number], bend: [number, number], to: [number, number], w0: number, w1: number, colour: string, light: string): void {
  const p = (t: number): [number, number] => [
    (1 - t) * (1 - t) * from[0] + 2 * t * (1 - t) * bend[0] + t * t * to[0],
    (1 - t) * (1 - t) * from[1] + 2 * t * (1 - t) * bend[1] + t * t * to[1],
  ];
  c.lineCap = 'round';
  const n = 34;
  for (const [style, k, off] of [[colour, 1, 0], [light, 0.42, -0.16]] as const)
    for (let i = 0; i < n; i++) {
      const w = w0 + ((w1 - w0) * i) / n;
      const [ax, ay] = p(i / n);
      const [bx, by] = p((i + 1) / n);
      if (off === 0 && i === 0) lift(c, w0 * 0.4, w0 * 0.12);
      stroke(c, style, w * k, [[ax + w * off, ay + w * off * 0.6], [bx + w * off, by + w * off * 0.6]]);
      flat(c);
    }
}

type Painter = (c: C, r: R, w: number, h: number, s: number) => void;

/* ---------- the dried herbs ---------- */

const DRIED: Record<string, Painter> = {
  ginseng(c, r, w, _h, s) {
    const root = (x: number, k: number, lean: number): void => {
      c.save();
      c.translate(x, -0.02 * s);
      c.rotate(lean);
      c.scale(k, k);
      const skin = '#cfa668';
      const light = '#f0d9a6';
      // legs, then rootlets, then the body over them
      limb(c, [-0.02 * s, 0.02 * s], [-0.13 * s, 0.2 * s], [-0.1 * s, 0.44 * s], 0.09 * s, 0.012 * s, skin, light);
      limb(c, [0.03 * s, 0.02 * s], [0.14 * s, 0.18 * s], [0.13 * s, 0.42 * s], 0.08 * s, 0.012 * s, skin, light);
      for (let i = 0; i < 9; i++) {
        const sg = i % 2 ? 1 : -1;
        const y = (0.06 + i * 0.038) * s;
        limb(c, [sg * 0.075 * s, y], [sg * (0.16 + r() * 0.05) * s, y + 0.03 * s], [sg * (0.19 + r() * 0.08) * s, y + (0.1 + r() * 0.08) * s], 0.012 * s, 0.004 * s, skin, light);
      }
      limb(c, [0, -0.3 * s], [0.015 * s, -0.12 * s], [0, 0.07 * s], 0.13 * s, 0.13 * s, skin, light);
      limb(c, [0, -0.44 * s], [0.03 * s, -0.38 * s], [0, -0.31 * s], 0.035 * s, 0.05 * s, '#b48a50', '#dcbf86');
      for (let i = 0; i < 9; i++) stroke(c, 'rgba(108,70,28,0.4)', 0.004 * s, [[-0.058 * s, (-0.3 + i * 0.024) * s], [0, (-0.285 + i * 0.024) * s], [0.058 * s, (-0.302 + i * 0.024) * s]]);
      c.restore();
    };
    root(-w * 0.2, 0.98, 0.12);
    root(w * 0.2, 0.86, -0.2);
  },
  goji(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.17, 0.62, () => {
      ball(c, 0, 0, 0.5, 0.25, '#f4764c', '#cf2f1c', '#7c120c');
      flat(c);
      for (let k = -1; k <= 1; k++) stroke(c, 'rgba(96,8,6,0.5)', 0.03, [[-0.42, k * 0.05], [0, k * 0.17 + (r() - 0.5) * 0.08], [0.42, k * 0.06]]);
      stroke(c, 'rgba(255,196,160,0.6)', 0.035, [[-0.24, -0.13], [0, -0.17], [0.16, -0.14]]);
      ball(c, 0.48, 0, 0.045, 0.045, '#f0dcae', '#d8b87c', '#a07c40');
    }, 0.6);
  },
  astragalus(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.36, 0.5, () => {
      const ry = 0.14 + r() * 0.05;
      polar(c, 30, (a) => 1 + 0.03 * Math.sin(a * 5 + r()), 0.5, ry);
      c.fillStyle = '#a8804a';
      c.fill();
      flat(c);
      c.beginPath();
      c.ellipse(0, 0, 0.47, ry - 0.025, 0, 0, TAU);
      c.fillStyle = '#f3e2b2';
      c.fill();
      c.beginPath();
      c.ellipse(0, 0, 0.32, ry * 0.5, 0, 0, TAU);
      c.fillStyle = '#e4c477';
      c.fill();
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        stroke(c, 'rgba(150,106,48,0.3)', 0.007, [[Math.cos(a) * 0.12, Math.sin(a) * ry * 0.2], [Math.cos(a) * 0.45, Math.sin(a) * (ry - 0.035)]]);
      }
    }, 0.55);
  },
  danggui(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.36, 0.56, () => {
      const t = r() * 6;
      const edge = (k: number) => (a: number): number => (0.4 + 0.1 * Math.cos(2 * a) + 0.035 * Math.sin(5 * a + t)) * k;
      polar(c, 48, edge(1), 1.05, 0.72);
      c.fillStyle = '#7c5734';
      c.fill();
      flat(c);
      polar(c, 48, edge(0.92), 1.05, 0.72);
      c.fillStyle = '#efdcb0';
      c.fill();
      c.lineWidth = 0.02;
      c.strokeStyle = 'rgba(160,108,54,0.65)';
      polar(c, 48, edge(0.55), 1.05, 0.72);
      c.stroke();
      c.fillStyle = '#e0c283';
      c.fill();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + r() * 0.2;
        stroke(c, 'rgba(142,96,46,0.42)', 0.009, [[Math.cos(a) * 0.1, Math.sin(a) * 0.06], [Math.cos(a) * 0.38, Math.sin(a) * 0.26]]);
      }
      for (let i = 0; i < 9; i++) ball(c, (r() - 0.5) * 0.6, (r() - 0.5) * 0.34, 0.013, 0.013, '#c48a3e', '#a86c28', '#8a5420');
    }, 0.8);
  },
  chrysanthemum(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.3, 0.72, () => {
      c.scale(1, 0.9);
      for (const [n, out, len, tone] of [[22, 0.5, 0.36, '#dfcd97'], [18, 0.41, 0.32, '#efe2b8'], [13, 0.3, 0.24, '#faf2d6']] as const) {
        const turn = r() * 2;
        for (let i = 0; i < n; i++) {
          c.save();
          c.rotate(turn + (i / n) * TAU + (r() - 0.5) * 0.18);
          c.fillStyle = tone;
          c.beginPath();
          c.ellipse(out - len / 2, 0, len / 2, 0.036, 0, 0, TAU);
          c.fill();
          flat(c);
          stroke(c, 'rgba(150,120,54,0.35)', 0.008, [[out - len, 0], [out - 0.03, 0]]);
          c.restore();
        }
      }
      ball(c, 0, 0, 0.13, 0.12, '#f1c545', '#cf9320', '#94601a');
      for (let i = 0; i < 16; i++) ball(c, (r() - 0.5) * 0.17, (r() - 0.5) * 0.15, 0.014, 0.014, '#ffe180', '#d49a24', '#94601a');
    });
  },
  liquorice(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.25, 0.62, () => {
      const t = r() * 6;
      polar(c, 36, (a) => 0.46 + 0.02 * Math.sin(a * 4 + t), 1, 0.84);
      c.fillStyle = '#6a3f22';
      c.fill();
      flat(c);
      polar(c, 36, (a) => 0.405 + 0.018 * Math.sin(a * 4 + t), 1, 0.84);
      c.fillStyle = '#eccc74';
      c.fill();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU + r() * 0.1;
        stroke(c, 'rgba(162,108,32,0.5)', 0.012, [[Math.cos(a) * 0.07, Math.sin(a) * 0.06], [Math.cos(a) * 0.38, Math.sin(a) * 0.31]]);
      }
      c.lineWidth = 0.016;
      c.strokeStyle = 'rgba(150,96,30,0.55)';
      c.beginPath();
      c.ellipse(0, 0, 0.25, 0.21, 0, 0, TAU);
      c.stroke();
    });
  },
  chenpi(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.4, 0.55, (i) => {
      const t = r() * 6;
      const inside = i % 3 === 0;
      const edge = (k: number) => (a: number): number => (0.2 + 0.3 * Math.pow(Math.abs(Math.cos(1.5 * a)), 0.8) + 0.02 * Math.sin(9 * a + t)) * k;
      polar(c, 72, edge(1), 1, 0.86);
      const g = c.createRadialGradient(-0.1, -0.12, 0.02, 0, 0, 0.52);
      for (const [k, col] of (inside ? [[0, '#fbeccb'], [0.7, '#e4c690'], [1, '#b98848']] : [[0, '#dc8637'], [0.6, '#b05a1c'], [1, '#6b2f0f']]) as [number, string][]) g.addColorStop(k, col);
      c.fillStyle = g;
      c.fill();
      flat(c);
      c.save();
      polar(c, 72, edge(0.95), 1, 0.86);
      c.clip();
      for (let k = 0; k < 60; k++) ball(c, (r() - 0.5) * 0.95, (r() - 0.5) * 0.85, 0.012, 0.012, inside ? 'rgba(200,160,100,0.5)' : 'rgba(255,190,110,0.55)', inside ? 'rgba(180,130,70,0.4)' : 'rgba(90,36,8,0.55)', 'rgba(70,28,8,0)');
      c.restore();
    }, 0.85);
  },
  dates(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.29, 0.66, () => {
      ball(c, 0, 0, 0.5, 0.37, '#c9503a', '#8a1f18', '#3d0a09');
      flat(c);
      for (let k = 0; k < 9; k++) {
        const y = -0.28 + k * 0.07;
        const span = Math.sqrt(Math.max(0, 1 - (y / 0.37) ** 2)) * 0.42;
        stroke(c, k % 2 ? 'rgba(48,6,6,0.6)' : 'rgba(224,120,92,0.3)', 0.02, [[-span, y + (r() - 0.5) * 0.05], [(r() - 0.5) * 0.2, y + (r() - 0.5) * 0.14], [span, y + (r() - 0.5) * 0.05]]);
      }
      stroke(c, 'rgba(255,214,196,0.5)', 0.03, [[-0.24, -0.2], [-0.05, -0.27], [0.14, -0.22]]);
      ball(c, 0.47, 0, 0.035, 0.05, '#d9b27c', '#a87a44', '#6e4a22');
    }, 0.8);
  },
  reishi(c, r, w, _h, s) {
    const cap = (x: number, y: number, k: number, turn: number): void => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(k * s, k * s);
      limb(c, [0.02, 0.0], [0.1, 0.2], [0.02, 0.44], 0.07, 0.05, '#3d150c', '#9c4a2c');
      const shape = (q: number): void => {
        c.beginPath();
        c.moveTo(0, 0.1 * q);
        c.bezierCurveTo(0.1 * q, 0.02 * q, 0.42 * q, 0.16 * q, 0.42 * q, -0.08 * q);
        c.bezierCurveTo(0.42 * q, -0.34 * q, 0.18 * q, -0.4 * q, 0, -0.4 * q);
        c.bezierCurveTo(-0.18 * q, -0.4 * q, -0.42 * q, -0.34 * q, -0.42 * q, -0.08 * q);
        c.bezierCurveTo(-0.42 * q, 0.16 * q, -0.1 * q, 0.02 * q, 0, 0.1 * q);
        c.closePath();
      };
      lift(c, 0.05 * k * s, 0.02 * k * s);
      const bands = ['#efd39a', '#dc9a48', '#c4602a', '#a8401c', '#b85426', '#8e2f15', '#a23c1b', '#722312', '#87301a', '#5c1a0e'];
      bands.forEach((tone, i) => {
        c.save();
        c.translate(0, 0.075 * (i / bands.length));
        shape(1 - i * 0.09);
        c.fillStyle = tone;
        c.fill();
        c.restore();
        flat(c);
      });
      c.save();
      shape(0.97);
      c.clip();
      // the shine of its lacquered skin
      const g = c.createRadialGradient(-0.16, -0.22, 0, -0.16, -0.22, 0.2);
      g.addColorStop(0, 'rgba(255,232,206,0.7)');
      g.addColorStop(1, 'rgba(255,220,190,0)');
      c.fillStyle = g;
      c.fillRect(-0.5, -0.5, 1, 1);
      for (let i = 0; i < 26; i++) {
        const a = Math.PI + (i / 25) * Math.PI;
        stroke(c, 'rgba(60,14,6,0.16)', 0.006, [[Math.cos(a) * 0.08, Math.sin(a) * 0.1], [Math.cos(a) * 0.42, Math.sin(a) * 0.4 + (r() - 0.5) * 0.01]]);
      }
      c.restore();
      c.restore();
    };
    cap(-w * 0.2, 0.02 * s, 0.92, -0.18);
    cap(w * 0.2, -0.08 * s, 0.72, 0.3);
  },
  honeysuckle(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.34, 0.36, (i) => {
      const bend = (r() - 0.5) * 0.24;
      const tone = i % 3 ? ['#d9c874', '#a39442', '#f1e7ac'] : ['#b9bd74', '#838a3c', '#dfe3ac'];
      const p = (t: number): [number, number] => [-0.5 + t, bend * Math.sin(Math.PI * t)];
      c.lineCap = 'round';
      for (const [style, k, dy] of [[tone[1], 1, 0], [tone[0], 0.72, -0.012], [tone[2], 0.24, -0.022]] as const) {
        for (let j = 0; j < 18; j++) {
          const t = j / 18;
          // slender for most of its length, then swelling into a club
          const fat = 0.034 + 0.075 * Math.pow(Math.max(0, (t - 0.45) / 0.55), 1.4) * (t > 0.92 ? 0.8 : 1);
          const [ax, ay] = p(t);
          const [bx, by] = p(t + 1 / 18);
          stroke(c, style, fat * k, [[ax, ay + dy], [bx, by + dy]]);
          if (j === 0) flat(c);
        }
      }
      ball(c, -0.5, 0, 0.028, 0.026, '#a9b86a', '#7d8c3e', '#55632a');
    }, 0.6);
  },
  qinghao(c, r, w, h, s) {
    const plume = (x0: number, y0: number, a: number, len: number, depth: number, tone: string): void => {
      const bend = (r() - 0.5) * 0.3;
      const tip: [number, number] = [x0 + Math.cos(a + bend) * len, y0 + Math.sin(a + bend) * len];
      const mid: [number, number] = [x0 + Math.cos(a) * len * 0.55, y0 + Math.sin(a) * len * 0.55];
      stroke(c, depth > 1 ? '#7c7a44' : tone, Math.max(0.0035 * s, len * (depth > 1 ? 0.018 : 0.03)), [[x0, y0], mid, tip]);
      if (!depth) return;
      const n = depth > 1 ? 11 : 9;
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 0.5);
        const px = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mid[0] + t * t * tip[0];
        const py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * mid[1] + t * t * tip[1];
        plume(px, py, a + (i % 2 ? 0.75 : -0.75) + (r() - 0.5) * 0.3, len * (0.42 - 0.24 * t), depth - 1, ['#7f8f4c', '#93a35c', '#6d7d3e'][i % 3]);
      }
    };
    c.lineCap = 'round';
    lift(c, 0.02 * s, 0.01 * s);
    const n = Math.max(3, Math.round((w / s) * 3));
    for (let i = 0; i < n; i++) plume(-w * 0.44 + (w * 0.8 * i) / n, h * (i % 2 ? 0.44 : 0.36), -0.95 + (r() - 0.5) * 0.5, s * (0.74 + r() * 0.2), 2, '#8a9a55');
  },
  cordyceps(c, r, w, _h, s) {
    const n = Math.max(4, Math.round((w / s) * 4));
    for (let k = 0; k < n; k++) {
      c.save();
      c.translate(-w * 0.4 + (w * 0.8 * k) / (n - 1), (r() - 0.5) * 0.08 * s);
      c.rotate((r() - 0.5) * 0.5);
      const L = 0.4 * s;
      const bend = (r() - 0.5) * 0.08 * s;
      // the dark finger of the fungus grows out of the caterpillar's head
      limb(c, [bend, -0.02 * s], [bend + 0.03 * s, -0.2 * s], [bend * 0.4, -0.45 * s], 0.026 * s, 0.018 * s, '#33200f', '#7a5838');
      const segs = 17;
      for (let i = segs; i >= 0; i--) {
        const t = i / segs;
        const x = bend * Math.cos(t * 2.4);
        const y = t * L;
        const rad = (0.032 + 0.012 * Math.sin(Math.PI * t)) * s * (t > 0.9 ? 0.75 : 1);
        if (i === segs) lift(c, 0.03 * s, 0.01 * s);
        ball(c, x, y, rad, 0.02 * s, '#eec373', '#c18a34', '#74480f');
        flat(c);
        if (i > 2 && i < 14 && i % 2) for (const sg of [-1, 1]) ball(c, x + sg * rad, y + 0.004 * s, 0.009 * s, 0.006 * s, '#e0b264', '#a87526', '#6b430e');
      }
      ball(c, bend, 0, 0.026 * s, 0.022 * s, '#b5622a', '#7c3812', '#471c08');
      c.restore();
    }
  },
  poria(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.27, 0.66, () => {
      const q = (r() - 0.5) * 0.12;
      const face = (pts: [number, number][], tone: string): void => {
        c.fillStyle = tone;
        c.beginPath();
        pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.closePath();
        c.fill();
        flat(c);
      };
      const a: [number, number] = [-0.42, -0.1 + q];
      const b: [number, number] = [0.02, -0.34];
      const d: [number, number] = [0.42, -0.12 - q];
      const e: [number, number] = [-0.02, 0.13];
      const dn = (p: [number, number], k: number): [number, number] => [p[0] * 0.98, p[1] + k];
      face([a, b, d, dn(d, 0.36), dn(e, 0.38), dn(a, 0.36)], '#cdbfa4');
      face([a, e, dn(e, 0.38), dn(a, 0.36)], '#e6dcc6');
      face([e, d, dn(d, 0.36), dn(e, 0.38)], '#d3c6ac');
      face([a, b, d, e], '#fbf7ec');
      for (let i = 0; i < 8; i++) ball(c, (r() - 0.5) * 0.5, -0.1 + (r() - 0.5) * 0.18, 0.012, 0.008, '#e9dfca', '#ddd0b5', 'rgba(200,186,160,0)');
    }, 0.8);
  },
  shanyao(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.36, 0.54, () => {
      c.fillStyle = '#cdbf9e';
      c.beginPath();
      c.ellipse(0.012, 0.05, 0.48, 0.24, 0, 0, TAU);
      c.fill();
      flat(c);
      const g = c.createRadialGradient(-0.1, -0.08, 0.02, 0, 0, 0.5);
      g.addColorStop(0, '#fffdf6');
      g.addColorStop(0.75, '#f6efdc');
      g.addColorStop(1, '#e4d8ba');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 0, 0.48, 0.24, 0, 0, TAU);
      c.fill();
      for (let i = 0; i < 24; i++) {
        const a = r() * TAU;
        const d = Math.sqrt(r()) * 0.9;
        ball(c, Math.cos(a) * d * 0.46, Math.sin(a) * d * 0.22, 0.008, 0.005, '#d8c9a4', '#d8c9a4', 'rgba(216,201,164,0)');
      }
    }, 0.62);
  },
  huanglian(c, r, w, h, s) {
    heap(c, r, w, h, s * 0.5, 0.56, () => {
      // several knobbly fingers from one foot, like a bird's claw
      for (let b = 0; b < 3; b++) {
        const a = -0.5 + b * 0.5 + (r() - 0.5) * 0.2;
        const L = 0.62 + r() * 0.24;
        for (let i = 11; i >= 0; i--) {
          const t = i / 11;
          const x = -0.42 + Math.cos(a * (1 - t * 0.55)) * t * L;
          const y = Math.sin(a * (1 - t * 0.55)) * t * L * 0.8;
          ball(c, x, y, 0.05 + r() * 0.014, 0.042 + r() * 0.02, '#cf9d45', '#96682a', '#4f3210');
          flat(c);
          if (i % 2) stroke(c, '#6d4a1c', 0.008, [[x, y], [x + (r() - 0.5) * 0.12, y + (r() < 0.5 ? -1 : 1) * 0.09]]);
          if (i === 11) ball(c, x + 0.035, y, 0.03, 0.034, '#ffe25a', '#f0b81e', '#b07a10');
        }
      }
    }, 0.62);
  },
  mahuang(c, r, w, h, s) {
    c.lineCap = 'round';
    const n = Math.round((w / s) * 190);
    for (let i = 0; i < n; i++) {
      c.save();
      c.translate((r() - 0.5) * w, (r() - 0.5) * h);
      c.rotate(-0.35 + (r() - 0.5) * 1.1);
      const L = (0.22 + r() * 0.24) * s;
      const tones = [['#8d9148', '#c3c47c'], ['#a79f50', '#d8cf8c'], ['#7b8440', '#b2b870']][i % 3];
      lift(c, 0.014 * s, 0.006 * s);
      stroke(c, tones[0], 0.017 * s, [[-L / 2, 0], [L / 2, 0]]);
      flat(c);
      stroke(c, tones[1], 0.006 * s, [[-L / 2, -0.003 * s], [L / 2, -0.003 * s]]);
      for (let x = -L / 2 + 0.06 * s; x < L / 2; x += 0.1 * s) stroke(c, '#6b4a26', 0.02 * s, [[x, 0], [x + 0.008 * s, 0]]);
      c.restore();
    }
  },
};

/* ---------- the kitchen herbs ---------- */

const stem = (c: C, s: number, from: [number, number], bend: [number, number], to: [number, number], w: number, tone: string): void => {
  c.lineCap = 'round';
  lift(c, w * 0.8, w * 0.3);
  stroke(c, tone, w, [[from[0] * s, from[1] * s], [bend[0] * s, bend[1] * s], [to[0] * s, to[1] * s]]);
  flat(c);
};

function rhizome(c: C, r: R, s: number, skin: [string, string, string], flesh: [string, string, string], parts: [number, number, number, number, number][]): void {
  for (const [x, y, rx, ry, a] of parts) {
    c.save();
    c.translate(x * s, y * s);
    c.rotate(a);
    lift(c, 0.05 * s, 0.018 * s);
    ball(c, 0, 0, rx * s, ry * s, ...skin);
    flat(c);
    for (let k = -3; k <= 3; k++) {
      const t = k / 4;
      const half = Math.sqrt(1 - t * t) * ry * s * 0.94;
      stroke(c, 'rgba(92,56,20,0.42)', 0.006 * s, [[t * rx * s, -half], [(t * rx + 0.022 + r() * 0.008) * s, 0], [t * rx * s, half]]);
    }
    c.restore();
  }
  // a slice through one finger shows the colour inside
  const [x, y, , ry, a] = parts[parts.length - 1];
  c.save();
  c.translate((x + Math.cos(a) * parts[parts.length - 1][2] * 0.9) * s, (y + Math.sin(a) * parts[parts.length - 1][2] * 0.9) * s);
  c.rotate(a);
  ball(c, 0, 0, ry * s * 0.62, ry * s * 0.96, ...flesh);
  c.lineWidth = 0.008 * s;
  c.strokeStyle = skin[2];
  c.beginPath();
  c.ellipse(0, 0, ry * s * 0.62, ry * s * 0.96, 0, 0, TAU);
  c.stroke();
  c.strokeStyle = 'rgba(150,90,20,0.4)';
  c.lineWidth = 0.004 * s;
  c.beginPath();
  c.ellipse(0, 0, ry * s * 0.42, ry * s * 0.7, 0, 0, TAU);
  c.stroke();
  c.restore();
}

const pairs = (c: C, r: R, s: number, o: { x: number; lean: number; tall: number; n: number; len: number; slim: number; light: string; dark: string; stemTone: string; teeth?: number }): void => {
  c.save();
  c.translate(o.x * s, 0.44 * s);
  c.rotate(o.lean);
  stem(c, s, [0, 0], [0.015, -o.tall / 2], [0, -o.tall], 0.014 * s, o.stemTone);
  for (let i = 0; i < o.n; i++) {
    const t = i / (o.n - 1);
    const y = -(0.2 + 0.78 * t) * o.tall * s;
    const L = o.len * (1 - t * 0.62) * s;
    for (const sg of [-1, 1]) leaf(c, 0, y, sg * (1.25 - t * 0.55) + (r() - 0.5) * 0.12, L, L * o.slim, o.light, o.dark, { teeth: o.teeth });
  }
  leaf(c, 0, -o.tall * s, 0.12, o.len * 0.36 * s, o.len * 0.36 * o.slim * s, o.light, o.dark, { teeth: o.teeth, veins: 3 });
  c.restore();
};

const FRESH: Record<string, Painter> = {
  basil(c, r, _w, _h, s) {
    pairs(c, r, s, { x: -0.2, lean: -0.22, tall: 0.62, n: 3, len: 0.27, slim: 0.62, light: '#7cc64c', dark: '#4b9a30', stemTone: '#8db35c' });
    pairs(c, r, s, { x: 0.12, lean: 0.12, tall: 0.78, n: 4, len: 0.32, slim: 0.62, light: '#84cf50', dark: '#4f9f32', stemTone: '#8db35c' });
  },
  'thai-basil'(c, r, _w, _h, s) {
    pairs(c, r, s, { x: -0.16, lean: -0.2, tall: 0.6, n: 4, len: 0.24, slim: 0.4, light: '#5f9e46', dark: '#33702c', stemTone: '#7a3a62' });
    pairs(c, r, s, { x: 0.14, lean: 0.14, tall: 0.62, n: 4, len: 0.27, slim: 0.4, light: '#64a54a', dark: '#36762e', stemTone: '#7a3a62' });
    for (const [x, lean] of [[-0.16, -0.2], [0.14, 0.14]] as const) {
      c.save();
      c.translate(x * s, 0.44 * s);
      c.rotate(lean);
      stem(c, s, [0, -0.58], [0, -0.7], [0, -0.86], 0.011 * s, '#6c2f58');
      for (let i = 0; i < 6; i++) {
        const y = -(0.65 + i * 0.038) * s;
        const k = 1 - i * 0.1;
        for (const sg of [-1, 0, 1]) ball(c, sg * 0.034 * k * s, y + Math.abs(sg) * 0.006 * s, 0.021 * k * s, 0.014 * k * s, '#e0b4e2', '#a45ea6', '#663066');
      }
      c.restore();
    }
  },
  mint(c, r, _w, _h, s) {
    pairs(c, r, s, { x: -0.2, lean: -0.26, tall: 0.6, n: 4, len: 0.26, slim: 0.56, light: '#79bd5e', dark: '#3f8a3e', stemTone: '#86a35a', teeth: 9 });
    pairs(c, r, s, { x: 0.13, lean: 0.1, tall: 0.8, n: 5, len: 0.31, slim: 0.56, light: '#82c866', dark: '#439244', stemTone: '#8a7a5a', teeth: 10 });
  },
  coriander(c, r, _w, _h, s) {
    const fan = (x: number, y: number, a: number, k: number): void => {
      c.save();
      c.translate(x * s, y * s);
      c.rotate(a);
      c.scale(k * s, k * s);
      lift(c, 0.03 * k * s, 0.01 * k * s);
      for (const [turn, len] of [[-1.05, 0.2], [1.05, 0.2], [0, 0.25]] as const) {
        c.save();
        c.rotate(turn);
        for (const [t2, k2] of [[-0.5, 0.82], [0.5, 0.82], [0, 1]] as const) {
          c.save();
          c.rotate(t2);
          const L = len * k2;
          const g = c.createLinearGradient(0, 0, 0, -L);
          g.addColorStop(0, '#4a9636');
          g.addColorStop(1, '#8ad062');
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(L * 0.3, -L * 0.66);
          c.arc(L * 0.19, -L * 0.82, L * 0.13, 0, Math.PI, true);
          c.arc(0, -L * 0.9, L * 0.12, 0, Math.PI, true);
          c.arc(-L * 0.19, -L * 0.82, L * 0.13, 0, Math.PI, true);
          c.lineTo(-L * 0.3, -L * 0.66);
          c.closePath();
          c.fill();
          flat(c);
          stroke(c, 'rgba(232,248,204,0.6)', 0.005, [[0, 0], [0, -L * 0.8]]);
          c.restore();
        }
        c.restore();
      }
      c.restore();
    };
    const tips: [number, number, number, number][] = [[-0.3, -0.12, -0.5, 1], [0.3, -0.1, 0.5, 1], [-0.12, -0.24, -0.15, 1.1], [0.15, -0.26, 0.2, 1.15], [-0.22, 0.12, -0.8, 0.8], [0.24, 0.14, 0.8, 0.8], [0.02, 0.0, 0, 1]];
    for (const [x, y] of tips) stem(c, s, [0.0, 0.46], [x * 0.3, y * 0.4 + 0.16], [x, y], 0.01 * s, '#8fbf60');
    for (const t of tips) fan(...t);
  },
  lemongrass(c, _r, w, _h, s) {
    const k = Math.min(1.3, w / s);
    for (const [x, lean, L] of [[-0.24, -0.1, 0.88], [0.0, 0.03, 0.94], [0.22, 0.13, 0.86]] as const) {
      c.save();
      c.translate(x * k * s, 0.45 * s);
      c.rotate(lean);
      // the leaf blades fan out above the stem
      for (const [a, len, tone] of [[-0.24, 0.42, '#7fa85a'], [0.22, 0.46, '#8fb868'], [-0.05, 0.5, '#a5c87c']] as const) {
        c.save();
        c.translate(0, -(L - 0.44) * s);
        c.rotate(a);
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(-0.022 * s, 0);
        c.quadraticCurveTo(-0.03 * s, -len * 0.6 * s, 0.03 * s, -len * s);
        c.quadraticCurveTo(0.034 * s, -len * 0.5 * s, 0.022 * s, 0);
        c.closePath();
        c.fill();
        stroke(c, 'rgba(240,250,214,0.6)', 0.004 * s, [[0, 0], [-0.002 * s, -len * 0.5 * s], [0.024 * s, -len * 0.94 * s]]);
        c.restore();
      }
      const g = c.createLinearGradient(0, 0, 0, -0.5 * s);
      g.addColorStop(0, '#f6f0da');
      g.addColorStop(0.2, '#e8d6cc');
      g.addColorStop(0.45, '#e2e6b8');
      g.addColorStop(1, '#a5c478');
      lift(c, 0.04 * s, 0.014 * s);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-0.038 * s, 0);
      c.bezierCurveTo(-0.075 * s, -0.12 * s, -0.036 * s, -0.24 * s, -0.024 * s, -0.5 * s);
      c.lineTo(0.024 * s, -0.5 * s);
      c.bezierCurveTo(0.036 * s, -0.24 * s, 0.075 * s, -0.12 * s, 0.038 * s, 0);
      c.closePath();
      c.fill();
      flat(c);
      for (const q of [-0.018, 0.004, 0.022]) stroke(c, 'rgba(150,140,90,0.45)', 0.004 * s, [[q * 1.2 * s, -0.01 * s], [q * 2 * s, -0.14 * s], [q * 0.6 * s, -0.48 * s]]);
      stroke(c, 'rgba(130,100,70,0.7)', 0.01 * s, [[-0.036 * s, 0], [0.036 * s, 0]]);
      c.restore();
    }
  },
  ginger(c, r, _w, _h, s) {
    rhizome(c, r, s, ['#f2dcae', '#d3ab6c', '#8c6432'], ['#fff3bc', '#f2dc84', '#d4b04e'], [[-0.27, 0.08, 0.15, 0.1, -0.5], [0.14, -0.16, 0.1, 0.08, -1.2], [-0.12, -0.12, 0.12, 0.08, -1.0], [0.03, 0.06, 0.22, 0.125, 0.1], [0.28, 0.1, 0.15, 0.1, 0.35]]);
  },
  turmeric(c, r, _w, _h, s) {
    rhizome(c, r, s, ['#e0a85a', '#b4742a', '#6b3c10'], ['#ffb53a', '#f08a0c', '#c8620a'], [[-0.24, -0.1, 0.17, 0.062, -0.7], [0.02, -0.18, 0.16, 0.06, -1.25], [-0.2, 0.17, 0.19, 0.066, 0.4], [0.0, 0.02, 0.17, 0.1, 0.1], [0.24, 0.06, 0.19, 0.075, 0.25]]);
  },
  'curry-leaf'(c, r, _w, _h, s) {
    for (const [x, lean, tall] of [[-0.18, -0.34, 0.76], [0.14, 0.2, 0.86]] as const) {
      c.save();
      c.translate(x * s, 0.44 * s);
      c.rotate(lean);
      stem(c, s, [0, 0], [0.01, -tall / 2], [0, -tall], 0.011 * s, '#7c6a4a');
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const L = (0.17 + 0.05 * Math.sin(Math.PI * t)) * s;
        for (const sg of [-1, 1]) leaf(c, 0, -(0.12 + 0.84 * t) * tall * s - (sg > 0 ? 0.02 * s : 0), sg * (1.2 - t * 0.35), L, L * 0.4, '#5fa748', '#2f7430', { veins: 4 });
      }
      leaf(c, 0, -tall * s, (r() - 0.5) * 0.2, 0.15 * s, 0.06 * s, '#5fa748', '#2f7430', { veins: 4 });
      c.restore();
    }
  },
  'laksa-leaf'(c, r, _w, _h, s) {
    for (const [x, lean, tall] of [[-0.16, -0.26, 0.7], [0.12, 0.16, 0.84]] as const) {
      c.save();
      c.translate(x * s, 0.44 * s);
      c.rotate(lean);
      stem(c, s, [0, 0], [0.02, -tall / 2], [0, -tall], 0.014 * s, '#9c5648');
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const L = (0.32 - t * 0.12) * s;
        ball(c, 0, -(0.1 + 0.84 * t) * tall * s, 0.011 * s, 0.009 * s, '#c47c68', '#8c4638', '#5c281e');
        leaf(c, 0, -(0.1 + 0.84 * t) * tall * s, (i % 2 ? 1 : -1) * (1.05 - t * 0.35) + (r() - 0.5) * 0.1, L, L * 0.3, '#66ac48', '#3a7f34', { veins: 5, chevron: 'rgba(84,36,52,0.55)' });
      }
      leaf(c, 0, -tall * s, 0.05, 0.17 * s, 0.05 * s, '#74bb54', '#458a3a', { veins: 3 });
      c.restore();
    }
  },
  'spring-onion'(c, r, w, _h, s) {
    const k = Math.min(1.25, w / s);
    for (let i = 0; i < 5; i++) {
      const x = (-0.24 + i * 0.12) * k;
      const lean = (i - 2) * 0.07;
      c.save();
      c.translate(x * s, 0.36 * s);
      c.rotate(lean);
      for (let q = 0; q < 8; q++) stroke(c, '#d9cfae', 0.004 * s, [[(r() - 0.5) * 0.03 * s, 0], [(r() - 0.5) * 0.09 * s, 0.05 * s], [(r() - 0.5) * 0.13 * s, (0.08 + r() * 0.03) * s]]);
      for (const [a, len, tone, lit] of [[-0.12, 0.56, '#3f8f42', '#7cc070'], [0.13, 0.52, '#4a9a4a', '#8acb7a'], [0, 0.6, '#55a550', '#98d488']] as const) {
        c.save();
        c.translate(0, -0.24 * s);
        c.rotate(a);
        limb(c, [0, 0], [0, -len * 0.6 * s], [a * 0.3 * s, -len * s], 0.032 * s, 0.006 * s, tone, lit);
        c.restore();
      }
      const g = c.createLinearGradient(0, 0, 0, -0.27 * s);
      g.addColorStop(0, '#fffef6');
      g.addColorStop(0.6, '#f0f5dc');
      g.addColorStop(1, '#a8d088');
      c.lineCap = 'round';
      lift(c, 0.025 * s, 0.01 * s);
      c.strokeStyle = g;
      c.lineWidth = 0.044 * s;
      c.beginPath();
      c.moveTo(0, -0.005 * s);
      c.lineTo(0, -0.25 * s);
      c.stroke();
      flat(c);
      ball(c, 0, -0.012 * s, 0.03 * s, 0.026 * s, '#ffffff', '#f4f4e2', '#cfd0b4');
      c.restore();
    }
  },
  chilli(c, _r, w, _h, s) {
    const k = Math.min(1.2, w / s);
    const pod = (x: number, y: number, a: number, q: number, tones: [string, string, string]): void => {
      c.save();
      c.translate(x * k * s, y * s);
      c.rotate(a);
      c.scale(q * s, q * s);
      limb(c, [0, -0.36], [-0.03, -0.44], [0.03, -0.5], 0.022, 0.026, '#5f8a34', '#a4cc6c');
      lift(c, 0.05 * q * s, 0.02 * q * s);
      const g = c.createLinearGradient(-0.07, 0, 0.08, 0);
      g.addColorStop(0, tones[2]);
      g.addColorStop(0.3, tones[0]);
      g.addColorStop(0.55, tones[1]);
      g.addColorStop(1, tones[2]);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-0.065, -0.33);
      c.bezierCurveTo(-0.09, -0.1, -0.03, 0.2, 0.09, 0.4);
      c.bezierCurveTo(0.075, 0.14, 0.09, -0.12, 0.065, -0.33);
      c.quadraticCurveTo(0, -0.38, -0.065, -0.33);
      c.fill();
      flat(c);
      stroke(c, 'rgba(255,255,255,0.75)', 0.013, [[-0.035, -0.26], [-0.045, -0.08], [-0.005, 0.12]]);
      c.fillStyle = '#6d9c3c';
      c.beginPath();
      c.ellipse(0, -0.345, 0.062, 0.026, 0, 0, TAU);
      c.fill();
      c.restore();
    };
    const red: [string, string, string] = ['#f4573c', '#cf1f14', '#7d0c0a'];
    pod(-0.26, 0.02, 0.35, 0.92, red);
    pod(0.26, 0.04, -0.5, 0.86, ['#8fd05a', '#4f9c30', '#2a6420']);
    pod(0.0, 0.0, -0.04, 1, red);
  },
  rosemary(c, r, _w, _h, s) {
    for (const [x, lean, tall] of [[-0.18, -0.24, 0.72], [0.02, 0.02, 0.88], [0.2, 0.26, 0.7]] as const) {
      c.save();
      c.translate(x * s, 0.45 * s);
      c.rotate(lean);
      stem(c, s, [0, 0], [0.01, -tall / 2], [0, -tall], 0.013 * s, '#86705a');
      c.lineCap = 'round';
      const n = 40;
      for (let i = 0; i < n; i++) {
        const t = 0.1 + (0.9 * i) / n;
        const y = -t * tall * s;
        const L = (0.14 - 0.06 * t) * s * (0.85 + r() * 0.3);
        for (const sg of [-1, 1]) {
          const a = sg * (0.95 - 0.35 * t) + (r() - 0.5) * 0.35;
          const tip: [number, number] = [Math.sin(a) * L, y - Math.cos(a) * L];
          stroke(c, i % 2 ? '#4d7a58' : '#3f6b4c', 0.0135 * s, [[0, y], tip]);
          stroke(c, 'rgba(196,220,190,0.7)', 0.004 * s, [[tip[0] * 0.15, y + (tip[1] - y) * 0.15], [tip[0] * 0.9, y + (tip[1] - y) * 0.9]]);
        }
      }
      c.restore();
    }
  },
  pandan(c, _r, _w, _h, s) {
    for (let i = 0; i < 13; i++) {
      const a = -1.15 + (2.3 * ((i * 5) % 13)) / 12;
      const L = (0.88 - Math.abs(a) * 0.2) * s;
      c.save();
      c.translate(0, 0.46 * s);
      c.rotate(a * 0.72);
      const w = 0.034 * s;
      const sag = a * 0.12 * s;
      lift(c, 0.03 * s, 0.012 * s);
      for (const [sg, tone] of [[-1, '#3f8f2c'], [1, '#68b63e']] as const) {
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(sg * w * 1.6, -L * 0.5, sag, -L);
        c.quadraticCurveTo(sag * 0.3, -L * 0.5, 0, 0);
        c.fill();
        flat(c);
      }
      stroke(c, 'rgba(226,246,190,0.75)', 0.005 * s, [[0, 0], [sag * 0.3, -L * 0.5], [sag, -L * 0.97]]);
      c.restore();
    }
    ball(c, 0, 0.45 * s, 0.05 * s, 0.026 * s, '#e9efc8', '#c4d29a', '#8da05c');
  },
  'butterfly-pea'(c, _r, _w, _h, s) {
    const flower = (x: number, y: number, a: number, k: number): void => {
      c.save();
      c.translate(x * s, y * s);
      c.rotate(a);
      c.scale(k * s, k * s);
      leaf(c, -0.02, 0.24, -2.2, 0.2, 0.11, '#6fb253', '#3f8236', { veins: 4 });
      lift(c, 0.05 * k * s, 0.02 * k * s);
      const g = c.createRadialGradient(0, 0, 0.02, 0, -0.02, 0.32);
      g.addColorStop(0, '#6a78ee');
      g.addColorStop(0.55, '#3540c4');
      g.addColorStop(1, '#1d217e');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0.25);
      c.bezierCurveTo(0.14, 0.2, 0.32, 0.06, 0.28, -0.14);
      c.bezierCurveTo(0.24, -0.29, 0.1, -0.3, 0, -0.25);
      c.bezierCurveTo(-0.1, -0.3, -0.24, -0.29, -0.28, -0.14);
      c.bezierCurveTo(-0.32, 0.06, -0.14, 0.2, 0, 0.25);
      c.fill();
      flat(c);
      for (let i = -4; i <= 4; i++) stroke(c, 'rgba(14,16,92,0.35)', 0.005, [[0, 0.18], [i * 0.035, 0.02], [i * 0.058, -0.2 + Math.abs(i) * 0.012]]);
      const t = c.createLinearGradient(0, 0.2, 0, -0.08);
      t.addColorStop(0, '#f6e26a');
      t.addColorStop(0.6, '#fbf8e2');
      t.addColorStop(1, 'rgba(240,240,255,0.7)');
      c.fillStyle = t;
      c.beginPath();
      c.moveTo(0, 0.21);
      c.bezierCurveTo(0.09, 0.12, 0.08, -0.02, 0, -0.09);
      c.bezierCurveTo(-0.08, -0.02, -0.09, 0.12, 0, 0.21);
      c.fill();
      ball(c, 0, 0.26, 0.035, 0.03, '#a8d07c', '#6c9c48', '#406a2c');
      c.restore();
    };
    flower(-0.22, 0.14, -0.5, 0.9);
    flower(0.24, 0.16, 0.55, 0.86);
    flower(0.0, -0.14, 0.06, 1.12);
  },
};

export const DRIED_IDS = Object.keys(DRIED);
export const FRESH_IDS = Object.keys(FRESH);

/** the same herb is always drawn the same way */
const seedOf = (id: string): number => {
  let seed = 7;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 99991;
  return seed;
};

/** Paint one herb into the box from (x, y), w by h. The rest of the canvas is left as it is. */
export function paintHerb(c: C, id: string, x: number, y: number, w: number, h: number): void {
  const draw = DRIED[id] ?? FRESH[id];
  if (!draw) return;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x + w / 2, y + h / 2);
  c.lineJoin = 'round';
  draw(c, rng(seedOf(id)), w, h, Math.min(w, h));
  c.restore();
}

/** A canvas of its own for one herb, sharp on every screen. */
export function herbCanvas(id: string, w: number, h: number): HTMLCanvasElement {
  const el = document.createElement('canvas');
  const k = Math.min(3, Math.max(1.5, window.devicePixelRatio || 1));
  el.width = Math.round(w * k);
  el.height = Math.round(h * k);
  const c = el.getContext('2d');
  if (c) {
    c.scale(k, k);
    paintHerb(c, id, 0, 0, w, h);
  }
  return el;
}
