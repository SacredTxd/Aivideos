// The pictures beside the scroll of the four ways, drawn in code. Each is 100 wide and 78 high in its own units.
import { rng } from '../../core/math';
import { INK, paintDrawing } from './figure';
import type { OldTale, WayId } from './ways';

type C = CanvasRenderingContext2D;
type P = readonly [number, number];
const TAU = Math.PI * 2;
export const PIC = { w: 100, h: 78 } as const;

function trace(c: C, pts: readonly P[], closed: boolean): void {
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
function shape(c: C, pts: readonly P[], fill: string | CanvasGradient, width = 0.7, ink = INK): void {
  trace(c, pts, true);
  c.fillStyle = fill;
  c.fill();
  if (width) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  }
}
function brush(c: C, pts: readonly P[], width: number, colour: string): void {
  trace(c, pts, false);
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
}
/** thin coats of shade inside an outline, so that it looks round */
function round(c: C, pts: readonly P[], reach: number, colour = 'rgba(140,78,34,0.08)'): void {
  c.save();
  trace(c, pts, true);
  c.clip();
  for (let i = 0; i < 7; i++) {
    trace(c, pts, true);
    c.strokeStyle = colour;
    c.lineWidth = reach * 2 * (1 - i / 7.5);
    c.stroke();
  }
  c.restore();
}

/** misty hills in thin ink, behind every picture */
function hills(c: C, seed: number): void {
  const r = rng(seed);
  for (let k = 0; k < 3; k++) {
    const y0 = 34 + k * 12;
    c.beginPath();
    c.moveTo(-2, 80);
    for (let x = -2; x <= 102; x += 4) c.lineTo(x, y0 - 9 * Math.abs(Math.sin(x * 0.045 + k * 1.7 + seed)) - r() * 1.4);
    c.lineTo(102, 80);
    c.closePath();
    const g = c.createLinearGradient(0, y0 - 10, 0, y0 + 22);
    g.addColorStop(0, `rgba(96,112,104,${0.16 - k * 0.03})`);
    g.addColorStop(1, 'rgba(96,112,104,0)');
    c.fillStyle = g;
    c.fill();
  }
}

/** leader lines end in a dot on what they name; the labels themselves are page text */
function pointer(c: C, from: P, to: P): void {
  brush(c, [from, to], 0.5, '#8a5a2b');
  c.fillStyle = '#c2321e';
  c.beginPath();
  c.arc(to[0], to[1], 1.1, 0, TAU);
  c.fill();
}

function look(c: C): void {
  hills(c, 3);
  c.save();
  c.translate(50, 7);
  c.scale(6.5, 6.5);
  c.beginPath();
  c.rect(-8, -1, 16, 12);
  c.clip();
  paintDrawing(c, 'front', 0);
  // the mouth open, the tongue out
  c.fillStyle = '#5b1f1c';
  c.beginPath();
  c.ellipse(0, 8.05, 0.95, 0.52, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#b5604c';
  c.lineWidth = 0.2;
  c.stroke();
  const tongue: P[] = [[-0.66, 8], [-0.72, 8.7], [-0.5, 9.35], [0, 9.6], [0.5, 9.35], [0.72, 8.7], [0.66, 8], [0, 7.92]];
  shape(c, tongue, '#dc7077', 0.09, '#8f3438');
  const coat = c.createRadialGradient(0, 8.5, 0, 0, 8.6, 0.75);
  coat.addColorStop(0, 'rgba(255,244,228,0.85)');
  coat.addColorStop(1, 'rgba(255,244,228,0)');
  c.fillStyle = coat;
  c.fillRect(-0.7, 7.9, 1.4, 1.6);
  brush(c, [[0, 8.2], [0.03, 8.8], [0, 9.2]], 0.07, 'rgba(143,52,56,0.7)');
  c.restore();
  pointer(c, [18, 30], [35.4, 41]);
  pointer(c, [80, 57], [62, 51.5]);
  pointer(c, [20, 65], [47, 65.5]);
}

function listen(c: C): void {
  hills(c, 8);
  // a physician's head from the side, with a cloth cap
  const face: P[] = [[45, 20], [40.5, 27], [39.5, 33], [41, 37], [36.5, 43], [32.5, 48.5], [35, 51.5], [39.5, 52], [37.2, 55.2], [39.4, 57.4], [37.6, 60], [40.4, 62.6], [40, 67.5], [45.5, 71.5], [55, 70.5], [57.5, 74], [57, 84], [82, 84], [80, 70], [84, 52], [84, 32], [75, 17], [60, 12]];
  const g = c.createLinearGradient(34, 0, 86, 0);
  g.addColorStop(0, '#f5d7ad');
  g.addColorStop(1, '#dba877');
  shape(c, face, g, 0);
  round(c, face, 6);
  trace(c, face, true);
  c.strokeStyle = INK;
  c.lineWidth = 0.7;
  c.stroke();
  // hair at the temple and the cap with its band
  shape(c, [[60, 27], [69, 28], [76, 36], [79, 50], [80, 60], [85, 50], [86.5, 34], [78, 22]], '#33261f', 0.5);
  const cap: P[] = [[42.5, 23.5], [47, 11], [58, 4.5], [73, 5.5], [84, 14], [88, 30], [82, 30], [70, 25], [55, 23]];
  shape(c, cap, '#2f4b6b', 0.6);
  round(c, cap, 5, 'rgba(12,24,44,0.09)');
  brush(c, [[42.6, 22.6], [55, 21.6], [70, 23.4], [87, 29]], 2.4, '#c9a24a');
  // the eye shut, to listen better
  brush(c, [[45, 38.4], [48.5, 40.4], [53, 38.6]], 0.9, INK);
  brush(c, [[43.4, 32], [48, 30], [54, 31.6]], 1.3, '#4a3426');
  brush(c, [[37.4, 50.8], [39.4, 48.4], [40.6, 50.4]], 0.6, 'rgba(98,56,28,0.8)');
  brush(c, [[37.8, 57.4], [42, 57.6], [45, 56.4]], 0.7, '#8a4034');
  // a large ear
  const ear: P[] = [[62.5, 41], [66, 35.5], [72.5, 35.5], [75.5, 41.5], [73.5, 48.5], [70, 53], [68.5, 58], [64.5, 58.5], [63, 53]];
  shape(c, ear, '#f0c594', 0.7);
  brush(c, [[65, 43], [67.5, 39], [71.5, 39.4], [72.8, 43], [70.5, 48], [68, 51.4]], 0.7, 'rgba(110,62,30,0.8)');
  brush(c, [[65.4, 48.6], [68.4, 46.4], [68.6, 43.4]], 0.7, 'rgba(110,62,30,0.8)');
  // sound on its way to the ear, and a smell on its way to the nose
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    c.strokeStyle = `rgba(22,118,140,${0.95 - i * 0.18})`;
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(76, 46, 5 + i * 4.6, -0.62, 0.62);
    c.stroke();
  }
  for (let i = 0; i < 3; i++) brush(c, [[6 + i * 2, 57 - i * 4.4], [12 + i, 53 - i * 3.6], [18, 56.5 - i * 3.2], [24, 52.5 - i * 1.6], [30, 52 - i * 0.6]], 1.3, `rgba(122,92,160,${0.9 - i * 0.2})`);
}

function feel(c: C): void {
  hills(c, 14);
  // the cushion under the wrist
  const cushion: P[] = [[26, 53], [28, 48], [44, 47], [64, 47], [79, 48], [81, 54], [81, 65], [78, 71], [62, 72], [44, 72], [28, 71], [26, 65]];
  const g = c.createLinearGradient(0, 46, 0, 73);
  g.addColorStop(0, '#b8402f');
  g.addColorStop(1, '#6f1d17');
  shape(c, cushion, g, 0.7);
  brush(c, [[28.4, 66.6], [44, 68.4], [62, 68.4], [79, 66.4]], 0.7, '#e2b659');
  for (let i = 0; i < 7; i++) {
    c.strokeStyle = 'rgba(226,182,89,0.75)';
    c.lineWidth = 0.45;
    c.beginPath();
    c.arc(32 + i * 7.2, 63.6, 1.7, 0, TAU);
    c.stroke();
  }
  // the patient's arm, palm up, lying from left to right with the thumb away from us
  const k = 5.3;
  const x = (y: number): number => -9 + y * k;
  // the physician's thumb goes behind the wrist
  shape(c, [[x(11.6), 8], [x(12.3), 24], [x(12), 44], [x(13.2), 46], [x(13.9), 26], [x(13.7), 10]], '#d29a68', 0.7);
  c.save();
  c.translate(-9, 50);
  c.scale(k, k);
  c.rotate(-Math.PI / 2);
  paintDrawing(c, 'palm', 0);
  // the artery on the thumb side
  c.globalAlpha = 0.55;
  brush(c, [[0.9, 1], [1.05, 5], [1.12, 9], [1.2, 12]], 0.2, '#c2321e');
  c.restore();
  // the physician's three fingers from above, the index finger nearest the hand
  const tip = 50 - 1.15 * k;
  const skin = c.createLinearGradient(0, 8, 0, 46);
  skin.addColorStop(0, '#c98f5e');
  skin.addColorStop(1, '#eabb88');
  const spots = [9.05, 10.1, 11.15];
  // the little finger curls away beside them, and the back of the hand joins them all
  const little: P[] = [[x(7.75), 10], [x(7.25), 22], [x(7.35), 32], [x(7.9), 35.5], [x(8.45), 32], [x(8.6), 22], [x(8.7), 10]];
  shape(c, little, '#d8a270', 0.7);
  const top: P[] = [[x(7.6), -6], [x(7.35), 8], [x(7.6), 18], [x(8.6), 23], [x(10.1), 24], [x(11.6), 23], [x(12.8), 18], [x(13.8), 10], [x(13.7), -6]];
  shape(c, top, skin, 0.7);
  round(c, top, 3);
  spots.forEach((y, i) => {
    const bend = (1 - i) * 1.5;
    const finger: P[] = [[x(y) - 2.7 - bend, 17], [x(y) - 2.75, 29], [x(y) - 2.6, tip - 2], [x(y), tip + 1.6], [x(y) + 2.6, tip - 2], [x(y) + 2.75, 29], [x(y) + 2.7 - bend, 17], [x(y) - bend, 15]];
    shape(c, finger, skin, 0.7);
    round(c, finger, 1.8);
    c.fillStyle = '#fbe4d2';
    c.strokeStyle = 'rgba(98,56,28,0.6)';
    c.lineWidth = 0.35;
    c.beginPath();
    c.ellipse(x(y), tip - 2.6, 1.45, 2.1, 0, 0, TAU);
    c.fill();
    c.stroke();
    brush(c, [[x(y) - 1.7, 32.4], [x(y), 31.7], [x(y) + 1.7, 32.4]], 0.4, 'rgba(98,56,28,0.6)');
  });
  const sleeve: P[] = [[x(6.3), -8], [x(6.7), 5], [x(10), 7.6], [x(13.6), 6], [x(14.8), 3.6], [x(15.2), -8]];
  shape(c, sleeve, '#2f4b6b', 0.6);
  brush(c, [[x(6.75), 4.6], [x(10), 7], [x(13.6), 5.4], [x(14.8), 3]], 1.5, '#c9a24a');
  pointer(c, [22, 40], [x(spots[0]) - 1.6, tip + 1.6]);
  pointer(c, [x(spots[1]), 73.5], [x(spots[1]), tip + 3.4]);
  pointer(c, [84, 24], [x(spots[2]) + 1.8, tip + 1.4]);
}

export const PICTURES: Partial<Record<WayId, { draw: (c: C) => void; label: string; notes: { text: string; zh?: string; x: number; y: number }[] }>> = {
  look: {
    draw: look,
    label: 'A face with the tongue put out. Lines point to the eyes, the colour of the face and the tongue.',
    notes: [{ text: 'Eyes', x: 11, y: 30 }, { text: 'Colour of the face', x: 85, y: 59 }, { text: 'Tongue', x: 10, y: 65 }],
  },
  listen: {
    draw: listen,
    label: 'A physician with closed eyes. Sound reaches the ear and a smell reaches the nose.',
    notes: [{ text: 'Voice, breath and cough', x: 84.5, y: 69 }, { text: 'Smell', x: 13, y: 67 }],
  },
  feel: {
    draw: feel,
    label: 'A wrist on a red cushion with three fingers on the artery at the thumb side.',
    notes: [{ text: 'chi', zh: '尺', x: 14, y: 38 }, { text: 'guan', zh: '关', x: 44.5, y: 75.5 }, { text: 'cun', zh: '寸', x: 87, y: 23 }],
  },
};

/** The small pictures of the old stories: 60 wide and 44 high. */
export const TALE = { w: 60, h: 44 } as const;
export const TALES_DRAWN: Record<OldTale['id'], (c: C) => void> = {
  // a white bowl of something golden, and crystals of sugar
  sweet: (c) => {
    const bowl: P[] = [[14, 18], [16, 28], [23, 35], [37, 35], [44, 28], [46, 18]];
    const g = c.createLinearGradient(14, 0, 46, 0);
    g.addColorStop(0, '#fdfdfb');
    g.addColorStop(1, '#c9d3da');
    shape(c, bowl, g, 0.6);
    brush(c, [[17, 25], [24, 30], [36, 30], [43, 25]], 1, '#3a66a0');
    c.fillStyle = '#e8edf0';
    c.strokeStyle = INK;
    c.lineWidth = 0.6;
    c.beginPath();
    c.ellipse(30, 18, 16, 4.6, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = '#e9b23a';
    c.beginPath();
    c.ellipse(30, 18.4, 13.6, 3.4, 0, 0, TAU);
    c.fill();
    for (const [x, y, s, a] of [[52, 36, 4, 0.2], [57, 38, 3, 0.6], [49, 39.5, 2.6, 0.9], [30, 7, 3, 0.5], [36, 3.6, 2.2, 0.2], [25, 3.4, 2, 0.8]] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#8fa3b0';
      c.lineWidth = 0.4;
      c.fillRect(-s / 2, -s / 2, s, s);
      c.strokeRect(-s / 2, -s / 2, s, s);
      c.restore();
    }
  },
  // medicine kept warm on a small stove, with a fan
  son: (c) => {
    shape(c, [[14, 30], [17, 42], [35, 42], [38, 30]], '#8f4a2c', 0.6);
    c.fillStyle = '#f59a2d';
    c.beginPath();
    c.ellipse(26, 37, 4.6, 3, 0, 0, TAU);
    c.fill();
    const pot: P[] = [[15, 22], [17, 29], [26, 31], [35, 29], [37, 22], [33, 17], [19, 17]];
    shape(c, pot, '#5d4334', 0.6);
    round(c, pot, 3, 'rgba(20,10,4,0.1)');
    shape(c, [[19, 16.5], [26, 13], [33, 16.5], [26, 18]], '#7a5a45', 0.6);
    brush(c, [[37, 21], [42, 19], [45, 20]], 2, '#5d4334');
    for (let i = 0; i < 3; i++) brush(c, [[22 + i * 4, 11], [20.5 + i * 4, 8], [23.5 + i * 4, 5], [22 + i * 4, 1.5]], 0.9, 'rgba(120,140,140,0.6)');
    c.save();
    c.translate(51, 38);
    c.rotate(0.35);
    c.fillStyle = '#e9d7a4';
    c.strokeStyle = INK;
    c.lineWidth = 0.6;
    c.beginPath();
    c.ellipse(0, -12, 7, 8, 0, 0, TAU);
    c.fill();
    c.stroke();
    for (let i = -2; i <= 2; i++) brush(c, [[0, -4], [i * 2.6, -18.6 + Math.abs(i)]], 0.35, 'rgba(98,56,28,0.6)');
    brush(c, [[0, -4], [0, 4]], 1.3, '#8a5a2b');
    c.restore();
  },
  // a king's hat, a flat board with strings of beads
  king: (c) => {
    shape(c, [[19, 20], [20, 33], [40, 33], [41, 20]], '#8b1f1a', 0.6);
    brush(c, [[19.6, 31], [40.4, 31]], 2.4, '#d7a93c');
    brush(c, [[8, 24], [52, 24]], 1, '#d7a93c');
    c.fillStyle = '#26211f';
    c.strokeStyle = '#d7a93c';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(9, 15);
    c.lineTo(51, 15);
    c.lineTo(47, 20.5);
    c.lineTo(13, 20.5);
    c.closePath();
    c.fill();
    c.stroke();
    const beads = ['#c23030', '#f5f0e0', '#2f8a5a', '#f5b800'];
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 6; j++) {
        c.fillStyle = beads[(i + j) % 4];
        c.beginPath();
        c.arc(14 + i * 4, 23 + j * 2.7, 0.95, 0, TAU);
        c.fill();
      }
  },
};
