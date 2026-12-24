// The posters of the films, painted on a canvas: for the boards outside the dome, the ticket machine, the ticket and the
// slide on the dome's screen between two shows.
import { showing } from './programme';
import type { FilmId } from './types';

type C = CanvasRenderingContext2D;
const DISPLAY = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
const BODY = '"Atkinson Hyperlegible Next", system-ui, sans-serif';

const fill = (c: C, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};
/** the same scatter every time */
function scatter(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** One curtain of the aurora: a wavy lower edge, and light that thins out upwards in rays. */
function curtain(c: C, w: number, h: number, y: (x: number) => number, tall: number, hue: [string, string], strength: number, seed: number): void {
  const r = scatter(seed);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const n = 150;
  let ray = 0.5;
  for (let i = 0; i < n; i++) {
    const x = (i / n) * w;
    ray += (r() - ray) * 0.35;
    const top = tall * h * (0.55 + 0.7 * ray);
    const foot = y(x / w) * h;
    const g = c.createLinearGradient(0, foot + h * 0.012, 0, foot - top);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.05, hue[0]);
    g.addColorStop(0.45, hue[1]);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = strength * (0.35 + 0.65 * ray);
    c.fillStyle = g;
    c.fillRect(x - w / n, foot - top, (w / n) * 2.6, top + h * 0.012);
  }
  c.restore();
}

function auroraScene(c: C, w: number, h: number): void {
  c.fillStyle = fill(c, 0, 0, 0, h, [[0, '#050a1e'], [0.55, '#0a2036'], [0.8, '#123b46']]);
  c.fillRect(0, 0, w, h);
  const r = scatter(77);
  for (let i = 0; i < 170; i++) {
    c.fillStyle = `rgba(255,255,255,${(0.25 + r() * 0.65).toFixed(2)})`;
    const s = w * (0.0012 + r() * 0.0022);
    c.beginPath();
    c.arc(r() * w, r() * h * 0.7, s, 0, 7);
    c.fill();
  }
  curtain(c, w, h, (x) => 0.5 + 0.09 * Math.sin(x * 5.2 + 0.6) + 0.02 * Math.sin(x * 17), 0.42, ['rgba(96,255,160,0.62)', 'rgba(190,60,150,0.2)'], 0.95, 5);
  curtain(c, w, h, (x) => 0.62 + 0.05 * Math.sin(x * 7 + 2.4) + 0.012 * Math.sin(x * 23), 0.24, ['rgba(120,255,170,0.7)', 'rgba(40,140,150,0.2)'], 0.85, 9);
  // mountains, a lake with the light in it, and trees
  c.fillStyle = '#0c1a2a';
  c.beginPath();
  c.moveTo(0, h * 0.75);
  for (const [x, y] of [[0.1, 0.68], [0.18, 0.72], [0.3, 0.63], [0.38, 0.69], [0.47, 0.66], [0.6, 0.72], [0.72, 0.64], [0.82, 0.7], [0.92, 0.66], [1, 0.71]] as const) c.lineTo(x * w, y * h);
  c.lineTo(w, h * 0.8);
  c.lineTo(0, h * 0.8);
  c.fill();
  c.fillStyle = fill(c, 0, h * 0.76, 0, h, [[0, '#2a7d68'], [0.35, '#134152'], [1, '#081424']]);
  c.fillRect(0, h * 0.76, w, h * 0.24);
  c.fillStyle = '#050c16';
  for (let i = 0; i < 26; i++) {
    const x = r() < 0.5 ? r() * w * 0.34 : w - r() * w * 0.3;
    const tall = h * (0.06 + r() * 0.09);
    const foot = h * (0.8 + r() * 0.03);
    for (let k = 0; k < 4; k++) {
      const half = tall * (0.12 + 0.05 * k);
      const y = foot - tall + tall * 0.24 * k;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - half, y + tall * 0.34);
      c.lineTo(x + half, y + tall * 0.34);
      c.fill();
    }
  }
  c.fillStyle = '#07111e';
  c.beginPath();
  c.moveTo(0, h * 0.83);
  c.quadraticCurveTo(w * 0.3, h * 0.83, w * 0.42, h);
  c.lineTo(0, h);
  c.fill();
}

/** Tyrannosaurus in outline, facing left, in a box one unit wide with the ground at y = 0 (up is negative). */
const REX: [number, number][] = [
  [0.0, -0.47], [0.03, -0.53], [0.09, -0.565], [0.16, -0.56], [0.215, -0.52], [0.25, -0.46], [0.31, -0.43], [0.42, -0.415], [0.53, -0.385], [0.62, -0.335], [0.76, -0.31], [0.9, -0.325], [1.0, -0.36],
  [0.92, -0.285], [0.78, -0.245], [0.66, -0.225], [0.625, -0.17], [0.6, -0.12], [0.63, -0.06], [0.605, -0.02], [0.56, -0.018], [0.525, 0], [0.5, -0.012], [0.545, -0.045], [0.555, -0.085], [0.51, -0.15],
  [0.475, -0.185], [0.455, -0.13], [0.43, -0.09], [0.445, -0.04], [0.41, -0.018], [0.36, 0], [0.335, -0.014], [0.385, -0.05], [0.375, -0.11], [0.385, -0.19], [0.345, -0.235], [0.3, -0.26], [0.27, -0.235], [0.245, -0.225], [0.255, -0.25], [0.262, -0.285], [0.235, -0.32], [0.2, -0.375], [0.165, -0.405], [0.1, -0.4], [0.045, -0.405], [0.02, -0.425], [0.075, -0.435],
];
/** Triceratops, facing right. */
const TRI: [number, number][] = [
  [0.0, -0.17], [0.09, -0.225], [0.19, -0.3], [0.3, -0.36], [0.43, -0.385], [0.56, -0.375], [0.645, -0.36], [0.665, -0.455], [0.715, -0.5], [0.765, -0.44], [0.795, -0.36], [0.96, -0.47], [0.855, -0.325], [0.9, -0.285], [0.935, -0.34], [0.945, -0.26], [0.975, -0.215], [0.965, -0.165], [0.9, -0.17], [0.82, -0.185], [0.735, -0.205], [0.68, -0.2], [0.685, -0.12], [0.695, -0.02], [0.71, 0], [0.63, 0], [0.62, -0.08], [0.6, -0.165],
  [0.5, -0.16], [0.4, -0.165], [0.36, -0.13], [0.355, -0.06], [0.375, 0], [0.285, 0], [0.275, -0.07], [0.245, -0.15], [0.18, -0.195], [0.08, -0.18],
];
export function outline(c: C, shape: [number, number][], x: number, y: number, size: number, flip = false): void {
  c.beginPath();
  shape.forEach(([px, py], i) => {
    const a = shape[(i + 1) % shape.length];
    const mx = (px + a[0]) / 2;
    const my = (py + a[1]) / 2;
    const at = (q: number): number => x + (flip ? 1 - q : q) * size;
    if (i === 0) c.moveTo(at(mx), y + my * size);
    else c.quadraticCurveTo(at(px), y + py * size, at(mx), y + my * size);
  });
  c.closePath();
  c.fill();
}

function dinosaurScene(c: C, w: number, h: number): void {
  c.fillStyle = fill(c, 0, 0, 0, h, [[0, '#1b1030'], [0.35, '#5a2140'], [0.62, '#d0573a'], [0.76, '#f6b35a'], [0.8, '#fbd58b']]);
  c.fillRect(0, 0, w, h);
  // the rock from space, and its tail
  c.save();
  c.globalCompositeOperation = 'lighter';
  const [ax, ay] = [w * 0.33, h * 0.37];
  const tail = c.createLinearGradient(ax, ay, w * 0.98, h * -0.02);
  tail.addColorStop(0, 'rgba(255,236,190,0.95)');
  tail.addColorStop(0.3, 'rgba(255,150,70,0.5)');
  tail.addColorStop(1, 'rgba(255,90,40,0)');
  c.fillStyle = tail;
  c.beginPath();
  c.moveTo(ax - w * 0.012, ay + w * 0.012);
  c.lineTo(w * 0.93, h * -0.06);
  c.lineTo(w * 1.03, h * 0.05);
  c.closePath();
  c.fill();
  const halo = c.createRadialGradient(ax, ay, 0, ax, ay, w * 0.2);
  halo.addColorStop(0, 'rgba(255,250,226,1)');
  halo.addColorStop(0.16, 'rgba(255,214,140,0.7)');
  halo.addColorStop(1, 'rgba(255,120,60,0)');
  c.fillStyle = halo;
  c.fillRect(0, 0, w, h);
  c.restore();
  c.fillStyle = 'rgba(94,34,48,0.75)';
  c.beginPath();
  c.moveTo(0, h * 0.74);
  for (const [x, y] of [[0.14, 0.7], [0.3, 0.735], [0.5, 0.69], [0.64, 0.73], [0.8, 0.68], [1, 0.725]] as const) c.lineTo(x * w, y * h);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fill();
  c.fillStyle = '#1d0f1c';
  c.beginPath();
  c.moveTo(0, h * 0.81);
  c.quadraticCurveTo(w * 0.4, h * 0.775, w, h * 0.815);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fill();
  outline(c, REX, w * 0.4, h * 0.803, w * 0.56);
  outline(c, TRI, w * 0.02, h * 0.808, w * 0.36);
}

/** a hand on a cave wall, with paint blown round it, and the walkers small in the light of the evening below */
function handScene(c: C, w: number, h: number): void {
  c.fillStyle = fill(c, 0, 0, w * 0.4, h, [[0, '#a87a50'], [0.45, '#8a5f3d'], [1, '#3a2216']]);
  c.fillRect(0, 0, w, h);
  const r = scatter(61);
  for (let i = 0; i < 260; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(60,32,18,0.10)' : 'rgba(236,196,146,0.10)';
    c.beginPath();
    c.ellipse(r() * w, r() * h, w * (0.02 + 0.12 * r()), w * (0.01 + 0.03 * r()), r() * 3, 0, 7);
    c.fill();
  }
  const [x, y, s] = [w * 0.5, h * 0.62, w * 0.56];
  const spray = c.createRadialGradient(x, y - s * 0.42, s * 0.1, x, y - s * 0.42, s * 0.98);
  spray.addColorStop(0, 'rgba(126,38,18,0.95)');
  spray.addColorStop(0.55, 'rgba(126,38,18,0.72)');
  spray.addColorStop(1, 'rgba(126,38,18,0)');
  c.fillStyle = spray;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const [a, d] = [r() * 7, s * (0.35 + 0.75 * r())];
    c.fillStyle = `rgba(${96 + 50 * r()},${28 + 20 * r()},14,${0.55 * (1 - d / (s * 1.15))})`;
    c.beginPath();
    c.arc(x + Math.cos(a) * d, y - s * 0.42 + Math.sin(a) * d, w * (0.002 + 0.005 * r()), 0, 7);
    c.fill();
  }
  // the hand is bare rock; the arm below it is lost where the paint thins out
  c.lineCap = 'round';
  const bare = fill(c, 0, y + s * 0.08, 0, y + s * 0.4, [[0, 'rgba(185,138,94,1)'], [1, 'rgba(185,138,94,0)']]);
  c.strokeStyle = bare;
  for (const [x1, y1, x2, y2, k] of [[0, 0.27, 0, 0.36, 0.19], [0, -0.42, 0, 0.12, 0.13], [-0.12, 0.48, -0.2, 0.86, 0.047], [-0.035, 0.52, -0.045, 0.98, 0.048], [0.055, 0.5, 0.105, 0.92, 0.046], [0.13, 0.44, 0.25, 0.76, 0.041], [-0.13, 0.2, -0.34, 0.5, 0.056]] as const) {
    c.lineWidth = k * 2 * s;
    c.beginPath();
    c.moveTo(x - x1 * s, y - y1 * s);
    c.lineTo(x - x2 * s, y - y2 * s);
    c.stroke();
  }
}

const SCENES: Record<FilmId, (c: C, w: number, h: number) => void> = { aurora: auroraScene, dinosaurs: dinosaurScene, humans: handScene };

/** which part of the tall picture a wide box shows, from 0 (the top) to 1 (the bottom): the horizon, or the hand */
const FOCUS: Record<FilmId, number> = { aurora: 0.62, dinosaurs: 0.62, humans: 0.24 };

/** The picture alone, to fill a box of any shape. */
export function drawScene(id: FilmId, c: C, w: number, h: number): void {
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  // the pictures are painted for a tall sheet: a wide box shows a part of it
  const tall = Math.max(h, w * 1.1);
  c.translate(0, -(tall - h) * FOCUS[id]);
  SCENES[id](c, w, tall);
  c.restore();
}

export function wrapText(c: C, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

/** The whole poster: the picture, the title and the line under it. */
export function drawPoster(id: FilmId, c: C, w: number, h: number): void {
  const s = showing(id);
  drawScene(id, c, w, h);
  c.fillStyle = fill(c, 0, h * 0.78, 0, h, [[0, 'rgba(4,8,16,0)'], [0.4, 'rgba(4,8,16,0.82)'], [1, 'rgba(4,8,16,0.95)']]);
  c.fillRect(0, h * 0.78, w, h * 0.22);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#fffdf6';
  let size = w * 0.13;
  c.font = `800 ${size}px ${DISPLAY}`;
  let lines = wrapText(c, s.title, w * 0.88);
  while (lines.length > 2 || lines.some((l) => c.measureText(l).width > w * 0.9)) {
    size *= 0.94;
    c.font = `800 ${size}px ${DISPLAY}`;
    lines = wrapText(c, s.title, w * 0.88);
  }
  c.shadowColor = 'rgba(0,0,0,0.55)';
  c.shadowBlur = w * 0.03;
  lines.forEach((l, i) => c.fillText(l, w / 2, h * 0.11 + i * size * 1.02));
  c.shadowBlur = 0;
  c.font = `500 ${w * 0.05}px ${BODY}`;
  c.fillStyle = 'rgba(255,253,246,0.92)';
  const line = wrapText(c, s.line, w * 0.86);
  line.forEach((l, i) => c.fillText(l, w / 2, h * 0.955 - (line.length - 1 - i) * w * 0.062));
}
