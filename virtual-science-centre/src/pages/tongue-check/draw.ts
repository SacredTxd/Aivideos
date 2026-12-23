// Draws a tongue on a canvas: an open mouth with a tongue put out, in any body colour, coat, shape and light. The
// colours are stronger than in life, so that the classes can be told apart (see names.ts).
import { TAU, clamp, rng } from '../../core/math';
import type { Light } from './match.model';
import type { Body, Look } from './names';

const BODY: Record<Body, [string, string, string]> = {
  // light, middle, and the shade at the edge
  pale: ['#f0c9c0', '#e6b3aa', '#c98f87'],
  lightred: ['#ea9189', '#da736d', '#b3504d'],
  red: ['#d8413f', '#bf2a2f', '#8b171f'],
  purple: ['#a9709c', '#8f5486', '#653a63'],
};
const LAMP: Record<Light, string | null> = { day: null, warm: '#ffcf86', cool: '#a9c8ff' };

export interface Extra {
  light?: Light;
  /** a white card beside the tongue */
  paper?: boolean;
  seed?: number;
}

/** half the width of the tongue at a part t of its length, from the mouth to the tip, as a part of its full width */
function profile(t: number): number {
  return t < 0.5 ? 0.88 + 0.12 * Math.sin((t / 0.5) * Math.PI * 0.5) : Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2.3));
}

/** Fill the whole canvas with one tongue. */
export function drawTongue(canvas: HTMLCanvasElement, look: Look, { light = 'day', paper = false, seed = 1 }: Extra = {}): void {
  const c = canvas.getContext('2d')!;
  const [W, H] = [canvas.width, canvas.height];
  const u = Math.min(W / 100, H / 122);
  const r = rng(seed * 7919 + 3);
  const cx = W / 2 - (paper ? 8 * u : 0);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);

  /* ---- the face round the mouth ---- */
  const face = c.createRadialGradient(cx, H * 0.4, 10 * u, cx, H * 0.45, 95 * u);
  face.addColorStop(0, '#e9bd9b');
  face.addColorStop(0.6, '#dda983');
  face.addColorStop(1, '#c48c67');
  c.fillStyle = face;
  c.fillRect(0, 0, W, H);

  const wide = (look.shape === 'swollen' ? 33 : 24.5) * (0.97 + r() * 0.06) * u;
  const y0 = 30 * u;
  const long = (look.shape === 'swollen' ? 82 : 78) * u * (0.98 + r() * 0.04);
  const mouth = { y: 29 * u, rx: 39 * u, ry: 19 * u };
  // the lips, and the dark of the mouth
  c.fillStyle = '#a9544d';
  oval(c, cx, mouth.y, mouth.rx + 5.5 * u, mouth.ry + 6 * u);
  c.fillStyle = 'rgba(255, 210, 200, 0.28)';
  oval(c, cx, mouth.y + mouth.ry + 3.4 * u, 17 * u, 1.6 * u);
  const dark = c.createRadialGradient(cx, mouth.y, 2 * u, cx, mouth.y, mouth.rx);
  dark.addColorStop(0, '#2a0b0d');
  dark.addColorStop(1, '#4c1a1a');
  c.fillStyle = dark;
  oval(c, cx, mouth.y, mouth.rx, mouth.ry);

  /* ---- the outline of the tongue ---- */
  const phase = r() * 0.4;
  const half = (t: number): number => {
    const dent = look.shape === 'marks' && t > 0.2 && t < 0.86 ? 1.9 * u * (Math.abs(Math.sin((t * 7.6 + phase) * Math.PI)) - 0.75) * Math.min(1, (t - 0.2) * 9) * Math.min(1, (0.86 - t) * 9) : 0;
    return wide * profile(t) + dent * 1.25;
  };
  const steps = 90;
  const outline = new Path2D();
  for (let i = 0; i <= steps; i++) outline.lineTo(cx - half(i / steps), y0 + (long * i) / steps);
  for (let i = steps; i >= 0; i--) outline.lineTo(cx + half(i / steps), y0 + (long * i) / steps);
  outline.closePath();

  // its shadow on the lip and the chin
  c.save();
  c.shadowColor = 'rgba(70, 20, 10, 0.55)';
  c.shadowBlur = 7 * u;
  c.shadowOffsetY = 3 * u;
  const [bright, mean, shade] = BODY[look.body];
  c.fillStyle = mean;
  c.fill(outline);
  c.restore();

  c.save();
  c.clip(outline);
  const across = c.createLinearGradient(cx - wide, 0, cx + wide, 0);
  for (const [at, colour] of [[0, shade], [0.16, mean], [0.4, bright], [0.5, mean], [0.6, bright], [0.84, mean], [1, shade]] as const) across.addColorStop(at, colour);
  c.fillStyle = across;
  c.fillRect(0, 0, W, H);
  // the root lies in the shade of the mouth, and the tip turns down
  const down = c.createLinearGradient(0, y0, 0, y0 + long);
  down.addColorStop(0, 'rgba(38, 10, 12, 0.96)');
  down.addColorStop(0.07, 'rgba(44, 10, 12, 0.62)');
  down.addColorStop(0.22, 'rgba(50, 10, 12, 0)');
  down.addColorStop(0.86, 'rgba(50, 10, 12, 0)');
  down.addColorStop(1, 'rgba(50, 10, 12, 0.3)');

  // the little bumps, most of them at the tip and the edges
  for (let i = 0; i < 260; i++) {
    const t = 0.12 + 0.86 * Math.sqrt(r());
    const x = (r() * 2 - 1) * 0.95;
    c.fillStyle = i % 3 ? `rgba(120, 12, 20, ${0.12 + r() * 0.14})` : 'rgba(255, 225, 218, 0.2)';
    dot(c, cx + x * half(t), y0 + t * long, (0.35 + r() * 0.45) * u);
  }

  /* ---- the coat: a soft fur, thickest in the middle and at the back ---- */
  const fur = { thin: 0.2, thick: 0.62, yellow: 0.52, peeled: 0.42 }[look.coat];
  const tint = look.coat === 'yellow' ? ['222, 184, 84', '204, 160, 62', '236, 206, 122'] : ['250, 246, 238', '232, 226, 218', '255, 253, 248'];
  // each spot of fur fades towards the edges of the tongue and towards its tip
  const spots = look.coat === 'thin' ? 420 : 760;
  for (let i = 0; i < spots; i++) {
    const t = 0.03 + r() * 0.76;
    const x = (r() + r() + r()) / 1.5 - 1;
    const fade = clamp((0.82 - Math.abs(x)) / 0.28, 0, 1) * clamp((0.8 - t) / 0.24, 0, 1);
    c.fillStyle = `rgba(${tint[i % 3]}, ${(fur * fade * (0.35 + r() * 0.5)).toFixed(3)})`;
    c.beginPath();
    c.ellipse(cx + x * half(t), y0 + t * long, (1 + r() * 1.6) * u, (1.2 + r() * 2.2) * u, (r() - 0.5) * 0.8, 0, TAU);
    c.fill();
  }

  // the groove down the middle
  c.strokeStyle = 'rgba(90, 20, 24, 0.42)';
  c.lineWidth = 1.1 * u;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx, y0 + long * 0.1);
  c.quadraticCurveTo(cx + (r() - 0.5) * 2.4 * u, y0 + long * 0.45, cx, y0 + long * 0.78);
  c.stroke();

  if (look.coat === 'peeled') {
    // bare patches: smooth, the colour of the body, with a pale rim
    const at: [number, number, number][] = [[-0.38, 0.3, 9.5], [0.4, 0.46, 10.5], [-0.3, 0.64, 8.5], [0.24, 0.2, 6]];
    for (const [x, t, size] of at) {
      const patch = new Path2D();
      const waves = [r() * TAU, r() * TAU];
      const [px, py] = [cx + (x + (r() - 0.5) * 0.1) * wide, y0 + (t + (r() - 0.5) * 0.04) * long];
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * TAU;
        const d = size * u * (1 + 0.16 * Math.sin(3 * a + waves[0]) + 0.1 * Math.sin(5 * a + waves[1]));
        patch.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d * 1.12);
      }
      patch.closePath();
      c.strokeStyle = 'rgba(255, 248, 236, 0.85)';
      c.lineWidth = 1.7 * u;
      c.stroke(patch);
      const glow = c.createRadialGradient(px - 2 * u, py - 3 * u, u, px, py, size * 1.3 * u);
      glow.addColorStop(0, bright);
      glow.addColorStop(1, mean);
      c.fillStyle = glow;
      c.fill(patch);
    }
  }
  if (look.shape === 'cracks') {
    // lines that branch from the groove to the sides, each with a light lip
    const lines: [number, number, number][] = [[0.24, 1, 0.52], [0.31, -1, 0.6], [0.42, 1, 0.66], [0.49, -1, 0.56], [0.59, 1, 0.54], [0.67, -1, 0.46]];
    const main = 1.4;
    for (const lip of [true, false]) {
      c.strokeStyle = lip ? 'rgba(255, 232, 224, 0.42)' : 'rgba(84, 10, 18, 0.88)';
      const rr = rng(seed + 11);
      c.lineWidth = (lip ? main + 1.3 : main) * u;
      c.beginPath();
      c.moveTo(cx, y0 + long * 0.14);
      for (let k = 1; k <= 8; k++) c.lineTo(cx + (rr() - 0.5) * 2.6 * u, y0 + long * (0.14 + k * 0.075));
      c.stroke();
      for (const [t, side, reach] of lines) {
        c.lineWidth = (lip ? 2.1 : 0.95) * u;
        c.beginPath();
        c.moveTo(cx, y0 + t * long);
        const parts = 5;
        for (let k = 1; k <= parts; k++) c.lineTo(cx + (side * reach * wide * k) / parts, y0 + t * long + (k * 1.9 - 1 + (rr() - 0.5) * 3) * u);
        c.stroke();
      }
    }
  }
  c.fillStyle = down;
  c.fillRect(0, 0, W, H);
  // it is wet
  c.fillStyle = 'rgba(255, 255, 255, 0.3)';
  for (const [x, t, w, h] of [[-0.42, 0.76, 3.6, 1.7], [0.36, 0.82, 4.2, 1.6], [0.52, 0.5, 1.5, 4]] as const) {
    c.beginPath();
    c.ellipse(cx + x * wide, y0 + t * long, w * u, h * u, x * 0.5, 0, TAU);
    c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(70, 14, 20, 0.5)';
  c.lineWidth = 0.7 * u;
  c.stroke(outline);

  /* ---- the upper teeth and the upper lip lie in front of the root ---- */
  c.save();
  c.beginPath();
  c.ellipse(cx, mouth.y, mouth.rx, mouth.ry, 0, Math.PI, TAU);
  c.lineTo(cx + mouth.rx, mouth.y);
  c.clip();
  for (let i = -4; i <= 4; i++) {
    const w = 8.6 * u * (1 - Math.abs(i) * 0.055);
    const x = cx + i * 7.9 * u;
    const top = mouth.y - mouth.ry - 1 * u + Math.abs(i) ** 1.7 * 0.85 * u;
    const g = c.createLinearGradient(0, top, 0, top + 13 * u);
    g.addColorStop(0, '#d9cdb8');
    g.addColorStop(0.45, '#f7f2e6');
    g.addColorStop(1, '#ece5d6');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(x - w / 2, top, w - 0.5 * u, 13 * u - Math.abs(i) * 0.7 * u, 2.4 * u);
    c.fill();
  }
  c.restore();

  /* ---- the white card, and the light on everything ---- */
  if (paper) {
    c.save();
    c.translate(W - 14 * u, H - 24 * u);
    c.rotate(0.06);
    c.shadowColor = 'rgba(60, 20, 10, 0.4)';
    c.shadowBlur = 3 * u;
    c.shadowOffsetY = 1.2 * u;
    c.fillStyle = '#ffffff';
    c.fillRect(-10.5 * u, -17 * u, 21 * u, 34 * u);
    c.restore();
  }
  const lamp = LAMP[light];
  if (lamp) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = lamp;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
}

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.fill();
}
