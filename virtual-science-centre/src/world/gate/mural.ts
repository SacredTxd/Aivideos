// The wall of sizes along the court behind the main building, in front of the hangar's plain south wall: fifteen things from an
// atom to the Sun, each painted where its size falls on a scale on which every metre is a factor of ten.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { MURAL } from './layout';
import { along, FROM, metres, SIZES, TO, type Sized } from './mural.model';

type C = CanvasRenderingContext2D;

const RAISED: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
/** a whole number as a power, in raised figures */
export const raised = (n: number): string => [...String(n)].map((ch) => RAISED[ch]).join('');
/** a size in standard form, as it is written on the wall */
export const standardForm = (s: Sized): string => (s.size[0] === 1 ? `10${raised(s.size[1])} m` : `${s.size[0]} × 10${raised(s.size[1])} m`);

const circle = (c: C, x: number, y: number, r: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const ball = (c: C, x: number, y: number, r: number, light: string, dark: string) => {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const line = (c: C, pts: [number, number][], width: number, colour: string, close = false) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  c.stroke();
};
const fill = (c: C, pts: [number, number][], colour: string) => {
  c.fillStyle = colour;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};

/** Each picture is painted about the origin, about 100 across, with its foot at y = 50. */
const PICTURES: Record<string, (c: C) => void> = {
  atom(c) {
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 50);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.45, 'rgba(150,205,255,0.7)');
    g.addColorStop(1, 'rgba(120,180,255,0)');
    c.fillStyle = g;
    c.fillRect(-50, -50, 100, 100);
    circle(c, 0, 0, 3, '#ffd34d');
  },
  dna(c) {
    const at = (t: number, s: number): [number, number] => [s * Math.sin(t * Math.PI * 2.4) * 22, -50 + t * 100];
    for (let i = 0; i <= 16; i++) line(c, [at(i / 16, 1), at(i / 16, -1)], 3, i % 2 ? '#f2c230' : '#7fd1c0');
    for (const s of [1, -1]) line(c, Array.from({ length: 41 }, (_, i) => at(i / 40, s)), 7, s > 0 ? '#ff8a6a' : '#6ab7ff');
  },
  virus(c) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      line(c, [[Math.cos(a) * 30, Math.sin(a) * 30], [Math.cos(a) * 44, Math.sin(a) * 44]], 3.4, '#e8f0c8');
      circle(c, Math.cos(a) * 45, Math.sin(a) * 45, 4, i % 3 ? '#ff9a7a' : '#ffd34d');
    }
    ball(c, 0, 0, 33, '#c7e59a', '#5c8a3a');
  },
  cell(c) {
    c.save();
    c.scale(1, 0.62);
    ball(c, 0, 0, 48, '#ff8f80', '#b02a30');
    ball(c, 0, 0, 25, '#c9444a', '#e2655f');
    c.restore();
  },
  hair(c) {
    fill(c, [[-14, -50], [14, -50], [14, 50], [-14, 50]], '#5a3a26');
    fill(c, [[-9, -50], [-2, -50], [-2, 50], [-9, 50]], '#8a6246');
    for (let y = -44; y < 50; y += 14) line(c, [[-14, y + 6], [0, y], [14, y + 7]], 2, '#3a2416');
  },
  ant(c) {
    for (const [x0, x1] of [[-8, -26], [0, 0], [8, 24]]) for (const s of [-1, 1]) line(c, [[x0, 4], [x1 + s * 2, 18 + s * 3], [x1 * 1.35 + s * 3, 34]], 3, '#2a1a14');
    line(c, [[36, -8], [44, -24], [50, -22]], 2.6, '#2a1a14');
    c.fillStyle = '#4a2c20';
    for (const [x, y, rx, ry] of [[-28, -4, 21, 14], [2, 0, 12, 8], [28, -4, 11, 10]]) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }
    circle(c, 32, -7, 2.2, '#f6f1e4');
  },
  hand(c) {
    c.fillStyle = '#e8b48c';
    c.beginPath();
    c.roundRect(-24, -4, 48, 50, 14);
    c.fill();
    const f: [number, number, number, number][] = [[-18, 0, -23, -34], [-6, -2, -8, -47], [6, -2, 7, -46], [18, 0, 22, -34], [22, 26, 44, 4]];
    for (const [x0, y0, x1, y1] of f) line(c, [[x0, y0], [x1, y1]], 12, '#e8b48c');
  },
  student(c) {
    circle(c, 0, -38, 10, '#c98d63');
    c.fillStyle = '#1b1b1f';
    c.beginPath();
    c.arc(0, -41, 10.6, Math.PI, 0);
    c.fill();
    line(c, [[-15, -18], [-20, 6]], 7, '#c98d63');
    line(c, [[15, -18], [20, 6]], 7, '#c98d63');
    c.fillStyle = '#ff7a5c';
    c.beginPath();
    c.roundRect(-14, -27, 28, 38, 7);
    c.fill();
    for (const s of [-1, 1]) line(c, [[s * 6, 10], [s * 7, 46]], 10, '#24386b');
  },
  bus(c) {
    c.fillStyle = '#d8402f';
    c.beginPath();
    c.roundRect(-50, -28, 100, 60, 8);
    c.fill();
    c.fillStyle = '#cfe6f2';
    for (let i = 0; i < 4; i++) c.fillRect(-44 + i * 20, -20, 16, 18);
    c.fillRect(37, -20, 11, 40);
    c.fillStyle = '#f6f1e4';
    c.fillRect(-50, 6, 84, 5);
    for (const x of [-28, 26]) {
      circle(c, x, 34, 11, '#20242a');
      circle(c, x, 34, 5, '#c9ced3');
    }
  },
  hill(c) {
    fill(c, [[-50, 50], [-36, 26], [-18, 8], [0, -14], [16, 2], [34, 20], [50, 50]], '#3f8248');
    for (let i = 0; i < 34; i++) {
      const x = -42 + ((i * 37) % 85);
      const top = -14 + Math.abs(x) * 1.15;
      circle(c, x, Math.min(48, top + 8 + ((i * 23) % 34)), 7, i % 2 ? '#4f9a55' : '#2f6b3a');
    }
    line(c, [[0, -14], [0, -34]], 2.6, '#e8e4d8');
  },
  everest(c) {
    fill(c, [[-50, 50], [-22, 4], [-10, 10], [4, -44], [22, -8], [30, -14], [50, 50]], '#7d8aa0');
    fill(c, [[4, -44], [22, -8], [16, 4], [10, -6], [2, 8], [-3, -8], [-9, 6], [-10, 10]], '#ffffff');
    fill(c, [[30, -14], [38, 12], [31, 6], [26, 14], [22, -8]], '#ffffff');
  },
  island(c) {
    // the main island's outline, simplified, about twice as long from east to west as it is from north to south
    fill(c, [[-50, 6], [-42, -6], [-34, -4], [-26, -16], [-12, -24], [2, -20], [14, -24], [22, -14], [34, -12], [50, -2], [44, 6], [30, 8], [16, 14], [6, 22], [-4, 18], [-16, 16], [-26, 10], [-34, 18], [-44, 20]], '#6fbf73');
    circle(c, 4, 27, 3.4, '#6fbf73');
    line(c, [[-50, 40], [50, 40]], 3, '#f6f1e4');
    for (const x of [-50, 50]) line(c, [[x, 34], [x, 46]], 3, '#f6f1e4');
  },
  earth(c) {
    ball(c, 0, 0, 46, '#6fc0f0', '#1b4f94');
    c.save();
    c.beginPath();
    c.arc(0, 0, 46, 0, Math.PI * 2);
    c.clip();
    // Asia, the islands of the south-east and Australia, much simplified
    fill(c, [[-40, -36], [-6, -44], [30, -34], [34, -18], [20, -6], [12, 4], [4, -4], [-4, 6], [-12, -8], [-26, -10], [-36, -20]], '#6fae5c');
    fill(c, [[2, 8], [12, 14], [24, 13], [18, 17], [6, 15]], '#6fae5c');
    fill(c, [[14, 28], [28, 20], [38, 24], [38, 36], [22, 38], [12, 34]], '#c9a45c');
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(-30, 41, 60, 6);
    c.restore();
  },
  jupiter(c) {
    c.save();
    c.beginPath();
    c.arc(0, 0, 47, 0, Math.PI * 2);
    c.clip();
    ['#c9a27a', '#efe0c4', '#b9835a', '#f2e6d0', '#d9b48c', '#f0e2c8', '#b07a54', '#e6d2b0', '#a98a72'].forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(-50, -47 + i * 10.6, 100, 11);
    });
    c.fillStyle = '#b5543a';
    c.beginPath();
    c.ellipse(16, 20, 11, 6.5, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  },
  sun(c) {
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 56);
    g.addColorStop(0, '#fff6cf');
    g.addColorStop(0.62, '#ffce3a');
    g.addColorStop(0.72, 'rgba(255,170,40,0.7)');
    g.addColorStop(1, 'rgba(255,150,30,0)');
    c.fillStyle = g;
    c.fillRect(-56, -56, 112, 112);
  },
};

export function buildMural(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const long = TO - FROM;
  const { minX, z, height: H, base } = MURAL;
  const cx = minX + long / 2;
  const y = base + H / 2;
  // the wall: a stone foot, a painted panel in a steel frame, a rail of lamps along the top
  b.stone.box(long + 0.5, base, 0.5, cx, base / 2, z - 0.05, 0xb7b3aa);
  b.paint.box(long + 0.3, H + 0.24, 0.16, cx, y, z - 0.09, 0x17384a);
  for (let i = 0; i <= 5; i++) b.steel.box(0.12, H + base + 0.2, 0.16, minX + (long * i) / 5, (H + base + 0.2) / 2, z - 0.24, 0x59616b);
  colliders.push(boxCollider(cx, 3, z - 0.05, long + 0.4, 6, 0.4));
  for (let x = minX + 2; x < minX + long; x += 4) {
    b.steel.beam([x, base + H + 0.1, z - 0.1], [x, base + H + 0.34, z + 0.75], 0.05, 0x262a30);
    b.steel.box(1.1, 0.09, 0.16, x, base + H + 0.34, z + 0.8, 0x262a30);
    b.lamp.box(1.0, 0.03, 0.12, x, base + H + 0.29, z + 0.8, 0xfff3d8);
  }

  // it is painted in two halves, so that each is sharp enough to read from the walk
  for (const half of [0, 1]) b.plates.add(
    long / 2, H, [minX + long * (0.25 + half * 0.5), y, z],
    (c, pw, h) => {
      c.translate(-half * pw, 0);
      const w = pw * 2;
      const u = w / long; // pixels to a metre
      const at = (size: number) => along(size) * u;
      // the ground: warm for the very small, green in the middle, deep blue for the very large
      const g = c.createLinearGradient(0, 0, w, 0);
      for (const [t, col] of [[0, '#5a2a6a'], [0.22, '#a23a5c'], [0.4, '#b5622c'], [0.56, '#3f7d42'], [0.72, '#1c7f9c'], [0.88, '#1d3a72'], [1, '#141a40']] as const) g.addColorStop(t, col);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // stars at the far end and faint bubbles at the near one
      for (let i = 0; i < 130; i++) {
        const x = w * (0.8 + 0.2 * (((i * 7919) % 1000) / 1000));
        circle(c, x, ((i * 4409) % 1000) * 0.001 * h, 0.6 + (i % 3) * 0.5, 'rgba(255,255,255,0.7)');
      }
      for (let i = 0; i < 40; i++) circle(c, w * 0.24 * (((i * 6101) % 1000) / 1000), ((i * 3571) % 1000) * 0.001 * h, 3 + (i % 6) * 2, 'rgba(255,255,255,0.06)');
      // the title
      c.fillStyle = '#ffffff';
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      c.font = `800 ${u * 0.5}px ${FONT}`;
      c.fillText('The wall of sizes', u * 0.35, u * 0.66);
      c.font = `600 ${u * 0.27}px ${BODY}`;
      c.fillText('Walk one metre to the right and things are ten times as large.', u * 5.0, u * 0.62);
      // the scale: a pale band with a mark at every power of ten
      const my = h - u * 2.56;
      const sh = u * 0.46;
      c.fillStyle = '#f6f1e4';
      c.fillRect(0, my - sh / 2, w, sh);
      c.fillStyle = '#14213a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let p = Math.ceil(FROM); p <= TO; p++) {
        const x = at(10 ** p);
        c.fillRect(x - 1.2, my - sh / 2, 2.4, sh * 0.2);
        c.fillRect(x - 1.2, my + sh * 0.3, 2.4, sh * 0.2);
        c.font = `700 ${u * 0.22}px ${BODY}`;
        c.fillText(`10${raised(p)} m`, x, my + 1);
      }
      // the pictures, above and below it in turn, each joined to its place on the scale
      const s = (u * 1.12) / 100;
      for (const it of SIZES) {
        const x = Math.min(w - u * 0.72, Math.max(u * 0.72, at(metres(it))));
        const py = it.above ? my - u * 1.05 : my + u * 1.05;
        circle(c, at(metres(it)), my + (it.above ? -1 : 1) * (sh / 2), u * 0.055, '#ffd34d');
        c.save();
        c.translate(x, py);
        c.scale(s, s);
        PICTURES[it.id](c);
        c.restore();
        // its name, its size in standard form and in everyday units: over a picture that stands above the scale, under one below it
        const ty = it.above ? py - u * 1.28 : py + u * 0.82;
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        const words = it.label.split(', ');
        c.font = `800 ${u * 0.2}px ${BODY}`;
        c.fillText(words.length > 1 && it.label.length > 16 ? words[0] : it.label, x, ty);
        c.font = `700 ${u * 0.19}px ${BODY}`;
        c.fillStyle = '#ffe9a8';
        c.fillText(standardForm(it), x, ty + u * 0.25);
        c.fillStyle = '#ffffff';
        c.font = `600 ${u * 0.17}px ${BODY}`;
        c.fillText(words.length > 1 && it.label.length > 16 ? `${it.everyday}, ${words[1]}` : it.everyday, x, ty + u * 0.47);
      }
    },
    { px: 135 },
  );
}
