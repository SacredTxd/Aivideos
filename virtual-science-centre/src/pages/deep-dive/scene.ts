// The picture of the deep dive on a canvas. What the light falls on is painted on a second canvas in full colour,
// cut out with a mask (daylight that fades with depth, and the lamp's cone), and laid over the dark water. The
// light that animals make themselves goes on top, so it shows in the dark before the lamp finds them.
import { clamp, lerp, rng, smooth, TAU } from '../../core/math';
import { curve, dot, DRAW, GLOW, light, limb, rattailFish, round, shade, type C2 } from './animals';
import { ANIMALS, daylight, DEEPEST, depthAt, FISH_TIME, flexAt, floorY, LAMP, lit, whereIs, WORLD, yAt, type DiveModel, type Place } from './model';
import { drawSub } from './submarine';
import { BODY } from '../../world/campus/base/signs';

type P = [number, number];
type RGB = [number, number, number];

/** The colour of the water at a depth in metres. */
const WATER: [number, RGB][] = [
  [0, [58, 172, 204]], [12, [36, 148, 192]], [50, [18, 110, 166]], [110, [10, 74, 128]], [200, [7, 46, 90]],
  [400, [5, 26, 56]], [700, [3, 14, 34]], [1000, [2, 8, 21]], [2000, [2, 5, 13]], [4000, [1, 2, 6]],
];
function water(depth: number, k = 1): RGB {
  for (let i = 1; i < WATER.length; i++) {
    if (depth > WATER[i][0]) continue;
    const [d0, a] = WATER[i - 1];
    const [d1, b] = WATER[i];
    const f = clamp((depth - d0) / (d1 - d0), 0, 1);
    return [0, 1, 2].map((j) => lerp(a[j], b[j], f) * k) as RGB;
  }
  return WATER[WATER.length - 1][1].map((v) => v * k) as RGB;
}
const rgb = ([r, g, b]: RGB, a = 1): string => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;

interface Bubble {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  left: number;
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  left: number;
}
interface Thing {
  kind: 'stone' | 'staghorn' | 'table' | 'brain' | 'fan' | 'sponge' | 'pen' | 'glass' | 'star' | 'tubes';
  x: number;
  size: number;
  seed: number;
}

/** What grows and lies on the seabed: corals in the light, stones, sponges and sea pens further down. */
const THINGS: readonly Thing[] = (() => {
  const r = rng(29);
  const out: Thing[] = [];
  const add = (kind: Thing['kind'], x: number, size: number) => out.push({ kind, x, size, seed: Math.floor(r() * 1e6) });
  const reef: Thing['kind'][] = ['staghorn', 'brain', 'table', 'fan', 'staghorn', 'tubes', 'brain', 'table'];
  for (let x = 20, i = 0; x < 640; x += 18 + r() * 24, i++) add(reef[Math.floor(r() * reef.length)], x, 0.7 + r() * 0.7);
  for (let x = 660; x < WORLD.width; x += 16 + r() * 60) {
    const deep = depthAt(floorY(x));
    const roll = r();
    const steep = Math.abs(floorY(x + 12) - floorY(x - 12)) > 26;
    add(steep || roll < 0.68 ? 'stone' : roll < 0.8 ? 'glass' : roll < 0.92 ? 'pen' : deep > 400 ? 'star' : 'sponge', x, 0.5 + r() * 0.9);
  }
  return out;
})();

export class DiveScene {
  /** picture units shown per screen pixel, inverted: how large a unit is drawn, in CSS pixels */
  zoom = 1;
  /** the middle of the screen, in picture units */
  camX = 0;
  camY = 0;
  private readonly c: C2;
  private readonly paint = document.createElement('canvas');
  private readonly p: C2;
  private readonly mask = document.createElement('canvas');
  private readonly m: C2;
  private readonly boat = document.createElement('canvas');
  private readonly b: C2;
  private readonly cone: HTMLCanvasElement;
  private readonly warm: HTMLCanvasElement;
  private readonly snow: [number, number, number][];
  private bubbles: Bubble[] = [];
  private bits: Bit[] = [];
  private words: { text: string; x: number; y: number; left: number }[] = [];
  private dpr = 1;
  private w = 1;
  private h = 1;
  private prop = 0;
  private shake = 0;
  private started = false;
  private burst = false;
  private rings: { x: number; y: number; t: number }[] = [];
  private readonly spot: Place = { x: 0, y: 0, face: 1 };
  private readonly rand = rng(5);

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly model: DiveModel,
    /** no shaking, no flicker, fewer bubbles */
    private readonly still: boolean,
  ) {
    this.c = canvas.getContext('2d')!;
    this.p = this.paint.getContext('2d')!;
    this.m = this.mask.getContext('2d')!;
    this.b = this.boat.getContext('2d')!;
    [this.cone, this.warm] = beam();
    const r = rng(3);
    this.snow = Array.from({ length: 150 }, () => [r(), r(), r()]);
  }

  resize(width: number, height: number): void {
    this.w = Math.max(1, width);
    this.h = Math.max(1, height);
    this.dpr = Math.min(2, Math.max(1, devicePixelRatio || 1));
    // a very large screen is drawn a little coarser, to keep it smooth
    const most = 3.6e6;
    if (this.w * this.h * this.dpr * this.dpr > most) this.dpr = Math.sqrt(most / (this.w * this.h));
    this.zoom = clamp(Math.min(this.h / 600, this.w / 560), 0.56, 1.8);
    for (const el of [this.canvas, this.paint]) {
      el.width = Math.round(this.w * this.dpr);
      el.height = Math.round(this.h * this.dpr);
    }
    this.mask.width = Math.ceil(this.canvas.width / 3);
    this.mask.height = Math.ceil(this.canvas.height / 3);
    this.boat.width = this.boat.height = Math.ceil(300 * this.zoom * this.dpr);
  }

  /** A point of the screen (CSS pixels) in picture units. */
  toWorld(px: number, py: number): P {
    return [this.camX + (px - this.w / 2) / this.zoom, this.camY + (py - this.h / 2) / this.zoom];
  }

  /** Bubbles from a place; `up` is how lively they are. */
  puff(x: number, y: number, n: number, spread: number, up = 1): void {
    const r = this.rand;
    for (let i = 0; i < (this.still ? n * 0.6 : n) && this.bubbles.length < 420; i++) {
      const a = r() * TAU;
      const d = Math.sqrt(r()) * spread;
      this.bubbles.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 1 + r() * r() * 6 * up, vx: Math.cos(a) * 26 * up, vy: Math.sin(a) * 20 * up - 20, left: 2.4 + r() * 3 });
    }
  }
  /** A swim bladder bursts: a quick ring and a cloud of small bubbles. */
  pop(x: number, y: number): void {
    this.rings.push({ x, y, t: 0 });
    this.puff(x, y, 70, 18, 0.9);
    this.word('pop');
  }
  /** A rivet flies off. */
  rivet(x: number, y: number): void {
    const r = this.rand;
    this.bits.push({ x, y, vx: (r() - 0.5) * 170, vy: -60 - r() * 90, turn: r() * TAU, left: 2.2 });
    this.puff(x, y, 7, 5, 0.6);
  }
  /** A noise as a word beside the submarine, for those who play without sound. */
  word(text: string): void {
    const r = this.rand;
    const side = this.words.length && this.words[this.words.length - 1].x > this.model.x ? -1 : 1;
    this.words.push({ text, x: this.model.x + side * (70 + r() * 50), y: this.model.y - 40 - r() * 50, left: 1.5 });
  }
  jolt(k: number): void {
    if (!this.still) this.shake = Math.max(this.shake, k);
  }

  draw(dt: number): void {
    const { model: s, zoom: z } = this;
    this.look(dt);
    const t = s.t;
    const c = this.c;
    const half = [this.w / 2 / z, this.h / 2 / z];
    const [x0, x1, y0, y1] = [this.camX - half[0], this.camX + half[0], this.camY - half[1], this.camY + half[1]];
    const jx = this.shake * Math.sin(t * 61) * 3;
    const jy = this.shake * Math.sin(t * 47 + 1) * 3;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const k = this.dpr * z;
    const place = (g: C2, f = 1) => g.setTransform(k * f, 0, 0, k * f, (this.w / 2 - (this.camX + jx) * z) * this.dpr * f, (this.h / 2 - (this.camY + jy) * z) * this.dpr * f);

    // the water, darker with depth
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    place(c);
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, rgb(water(depthAt(Math.max(0, lerp(y0, y1, i / 10))))));
    c.fillStyle = g;
    c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
    if (y0 < 60) this.sky(c, x0, x1, y0, t);
    if (y0 < yAt(260)) this.rays(c, x0, x1, y0, y1, t);
    this.ridges(c, x0, x1, y0, y1);

    // the ground as a dark shape, before any light falls on it
    const ground = this.ground(x0, x1);
    if (ground.some(([, y]) => y < y1 + 20)) {
      path(c, ground, x0, x1, y1);
      const dark = c.createLinearGradient(0, y0, 0, y1);
      for (let i = 0; i <= 6; i++) dark.addColorStop(i / 6, rgb(water(depthAt(Math.max(0, lerp(y0, y1, i / 6))), 0.5)));
      c.fillStyle = dark;
      c.fill();
    }

    // everything that needs light, in its own colours
    const p = this.p;
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.globalCompositeOperation = 'source-over';
    p.globalAlpha = 1;
    p.clearRect(0, 0, this.paint.width, this.paint.height);
    place(p);
    if (x0 < WORLD.pierX + 40 && y0 < yAt(80)) pierPosts(p, t);
    this.animals(p, t, x0, x1, y0, y1, false);
    this.bed(p, ground, x0, x1, y1, t);
    this.animals(p, t, x0, x1, y0, y1, true);
    // sea water takes the red out of daylight; the lamp is near, so its light keeps its colours
    p.globalCompositeOperation = 'source-atop';
    const tint = p.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 6; i++) {
      const d = depthAt(Math.max(0, lerp(y0, y1, i / 6)));
      tint.addColorStop(i / 6, rgb(water(d, 1.15), 0.12 + 0.6 * smooth(0, 160, d) * Math.min(1, daylight(d) * 1.5)));
    }
    p.fillStyle = tint;
    p.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);

    // the mask: how much light reaches each place
    const m = this.m;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'source-over';
    m.globalAlpha = 1;
    m.clearRect(0, 0, this.mask.width, this.mask.height);
    place(m, this.mask.width / this.canvas.width);
    const day = m.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i <= 14; i++) day.addColorStop(i / 14, `rgba(0,0,0,${daylight(depthAt(Math.max(0, lerp(y0, y1, i / 14))))})`);
    m.fillStyle = day;
    m.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
    const power = this.power();
    this.shine(m, this.cone, power);
    // a little of its light spills round the submarine itself
    m.globalAlpha = 1;
    m.fillStyle = round(m, s.x, s.y, 10, 130, [[0, `rgba(0,0,0,${0.4 * power})`], [1, 'rgba(0,0,0,0)']]);
    m.fillRect(s.x - 130, s.y - 130, 260, 260);
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.globalCompositeOperation = 'destination-in';
    p.imageSmoothingEnabled = true;
    p.drawImage(this.mask, 0, 0, this.paint.width, this.paint.height);

    // the lamp's beam in the water, behind what it falls on and a little in front of it
    const dim = 1 - 0.85 * daylight(s.depth);
    c.globalCompositeOperation = 'lighter';
    this.shine(c, this.warm, 0.46 * dim * power);
    c.globalCompositeOperation = 'source-over';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(this.paint, 0, 0);
    place(c);

    // light that is added: a trace of the beam, and what the animals make themselves
    c.globalCompositeOperation = 'lighter';
    this.shine(c, this.warm, 0.1 * dim * power);
    c.globalAlpha = 1;
    for (const a of ANIMALS) {
      const glow = GLOW[a.id];
      const q = whereIs(a, t, this.spot);
      if (!glow || q.x + a.half[0] < x0 - 60 || q.x - a.half[0] > x1 + 60 || q.y + a.half[1] < y0 - 60 || q.y - a.half[1] > y1 + 60) continue;
      c.save();
      c.translate(q.x, q.y);
      c.scale(turned(q.face), 1);
      glow(c, t);
      c.restore();
    }
    c.globalCompositeOperation = 'source-over';
    this.flakes(c, x0, y0, t, power);

    if (s.fish === 'coming') this.comes(c, t);
    if (s.phase !== 'dive' && s.fish === 'caught') this.leaves(c, t);
    this.submarine(c, dt, t);
    this.specks(c, dt, y0, y1);
    if (s.phase !== 'dive') this.collapse(c);
    this.rings = this.rings.filter((r) => (r.t += dt) < 0.5);
    for (const r of this.rings) {
      c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - r.t / 0.5)})`;
      c.lineWidth = 5 * (1 - r.t / 0.5) + 0.5;
      c.beginPath();
      c.arc(r.x, r.y, 12 + 90 * Math.sqrt(r.t), 0, TAU);
      c.stroke();
    }
    if (y0 < 60) film(c, x0, x1, t);
    this.marks(c);
    this.words = this.words.filter((v) => (v.left -= dt) > 0);
    c.textAlign = 'center';
    c.font = `italic 700 ${19 / z}px ${BODY}`;
    for (const v of this.words) {
      c.fillStyle = `rgba(255,214,170,${Math.min(1, v.left * 1.4)})`;
      c.fillText(v.text, v.x, v.y - (1.5 - v.left) * 16);
    }
  }

  /* ---------------------------------------------------------------- where to look */

  private look(dt: number): void {
    const { model: s, zoom: z } = this;
    const hx = this.w / 2 / z;
    const hy = this.h / 2 / z;
    // a little ahead, in the direction of the lamp
    const ahead = Math.min(110, hx * 0.24);
    const wantX = clamp(s.x + Math.cos(s.aim) * ahead + s.vx * 0.16, hx, WORLD.width - hx);
    const wantY = clamp(s.y + Math.sin(s.aim) * Math.min(56, hy * 0.17) + s.vy * 0.12 - hy * 0.05, hy - Math.min(265, hy * 0.84), yAt(DEEPEST) + 90 - hy);
    if (!this.started) {
      this.started = true;
      [this.camX, this.camY] = [wantX, wantY];
      return;
    }
    const k = 1 - Math.exp(-3.4 * dt);
    this.camX += (wantX - this.camX) * k;
    this.camY += (wantY - this.camY) * k;
  }

  /** the lamp's strength: it goes out as the hull is crushed, and flickers a little before that */
  private power(): number {
    const s = this.model;
    if (s.phase !== 'dive') return Math.max(0, 1 - s.crushed / 0.5);
    return 1 - flexAt(s.depth) * (this.still ? 0.12 : 0.34 * Math.max(0, Math.sin(s.t * 23) * Math.sin(s.t * 7.1)));
  }

  private shine(c: C2, picture: HTMLCanvasElement, alpha: number): void {
    if (alpha <= 0.01) return;
    const s = this.model;
    const tall = 2 * LAMP.reach * Math.sin(LAMP.half * 1.05);
    c.save();
    c.globalAlpha = alpha;
    c.translate(s.lampX, s.lampY);
    c.rotate(s.aim);
    c.drawImage(picture, 0, -tall / 2, LAMP.reach, tall);
    c.restore();
  }

  /* ---------------------------------------------------------------- above and near the surface */

  private sky(c: C2, x0: number, x1: number, y0: number, t: number): void {
    const top = Math.min(y0, -260);
    c.fillStyle = shade(c, 0, top, 0, 0, [[0, '#3f8fcf'], [0.6, '#9fd3ee'], [1, '#eaf6f6']]);
    c.beginPath();
    c.moveTo(x0 - 10, top);
    for (let x = x0 - 10; x <= x1 + 10; x += 14) c.lineTo(x, wave(x, t));
    c.lineTo(x1 + 10, top);
    c.closePath();
    c.fill();
    light(c, 1290, -150, 120, '255,236,190', 0.9);
    c.fillStyle = '#fffbe9';
    dot(c, 1290, -150, 17);
    // clouds, and a low line of hills far away
    c.fillStyle = 'rgba(96,150,176,.6)';
    curve(c, [[x0 - 20, -3], [300, -16], [620, -30], [980, -12], [1400, -26], [1900, -9], [2500, -24], [3300, -8], [4200, -22], [5300, -6], [5300, 2], [x0 - 20, 2]], true);
    c.fill();
    for (const [x, y, k] of [[760, -170, 1], [1080, -120, 0.7], [1620, -165, 1.2], [2300, -140, 0.9], [3100, -170, 1.1], [4100, -130, 1]]) {
      for (const [dx, dy, r] of [[-34, 6, 20], [-10, -4, 27], [20, 0, 23], [42, 8, 15]]) {
        c.fillStyle = round(c, x + dx * k, y + dy * k - 6, 2, r * k, [[0, 'rgba(255,255,255,.95)'], [0.7, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
        dot(c, x + dx * k, y + dy * k, r * k);
      }
    }
    if (x0 < WORLD.pierX + 60) pierTop(c);
  }

  /** Shafts of sunlight that sway and fade with depth. */
  private rays(c: C2, x0: number, x1: number, y0: number, y1: number, t: number): void {
    const low = yAt(230);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = Math.floor((x0 - 400) / 150); i * 150 < x1 + 200; i++) {
      const sway = Math.sin(t * 0.22 + i * 1.9) * 40;
      const wide = 26 + 22 * Math.sin(i * 2.7) + 8 * Math.sin(t * 0.5 + i);
      const x = i * 150 + sway;
      const a = 0.034 + 0.016 * Math.sin(t * 0.7 + i * 3.1);
      c.fillStyle = shade(c, 0, 0, 0, low, [[0, `rgba(190,240,255,${a})`], [0.35, `rgba(150,220,245,${a * 0.5})`], [1, 'rgba(120,200,240,0)']]);
      // laid over each other, narrower and narrower, so that the edges are soft
      for (let j = 0; j < 4 && y1 > 0; j++) {
        const inset = j * wide * 0.13;
        c.beginPath();
        c.moveTo(x + inset, 0);
        c.lineTo(x + wide - inset, 0);
        c.lineTo(x + wide * 2.6 + 330 - inset * 3, low);
        c.lineTo(x + 230 + inset * 3, low);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
  }

  /** Two far slopes, seen through the water as long as there is daylight. */
  private ridges(c: C2, x0: number, x1: number, y0: number, y1: number): void {
    if (y0 > yAt(500)) return;
    for (const [far, base, a] of [[0.45, 300, 0.2], [0.68, 420, 0.3]]) {
      const slide = this.camX * (1 - far);
      c.beginPath();
      c.moveTo(x0 - 10, y1 + 10);
      for (let x = x0 - 10; x <= x1 + 20; x += 20) {
        const u = x - slide;
        c.lineTo(x, base * (0.8 + far * 0.4) + 0.42 * u * far + 60 * Math.sin(u * 0.006 + far * 9) + 24 * Math.sin(u * 0.019) + 9 * Math.sin(u * 0.057));
      }
      c.lineTo(x1 + 20, y1 + 10);
      c.closePath();
      c.fillStyle = shade(c, 0, 100, 0, yAt(420), [[0, `rgba(4,46,88,${a})`], [0.6, `rgba(3,28,60,${a})`], [1, 'rgba(2,14,34,0)']]);
      c.fill();
    }
  }

  /* ---------------------------------------------------------------- the seabed */

  private ground(x0: number, x1: number): P[] {
    const out: P[] = [];
    for (let x = Math.floor((x0 - 30) / 10) * 10; x <= x1 + 40; x += 10) out.push([x, floorY(x)]);
    return out;
  }

  private bed(p: C2, ground: P[], x0: number, x1: number, y1: number, t: number): void {
    if (!ground.some(([, y]) => y < y1 + 60)) return;
    for (const o of THINGS) {
      if (o.kind === 'stone' || o.x < x0 - 90 || o.x > x1 + 90) continue;
      const y = floorY(o.x);
      if (y > y1 + 120) continue;
      p.save();
      p.translate(o.x, y + 3);
      p.scale(o.size, o.size);
      grow(p, o, t);
      p.restore();
    }
    // rock below, a skin of sand and mud that catches the light, ripples along it
    path(p, ground, x0, x1, y1);
    p.fillStyle = '#2b2a2c';
    p.fill();
    p.save();
    p.clip();
    p.lineJoin = 'round';
    for (const [w, a] of [[190, 0.2], [130, 0.25], [84, 0.3], [46, 0.42], [20, 0.6], [7, 0.8]] as const) {
      p.strokeStyle = `rgba(${w < 30 ? '214,202,174' : '150,136,116'},${a})`;
      p.lineWidth = w;
      p.beginPath();
      for (const [x, y] of ground) p.lineTo(x, y);
      p.stroke();
    }
    p.strokeStyle = 'rgba(30,26,24,.3)';
    p.lineWidth = 1.4;
    for (let r = 0; r < 6; r++) {
      p.beginPath();
      for (const [x, y] of ground) p.lineTo(x, y + 9 + r * (11 + r * 3) + 3.4 * Math.sin(x * 0.11 + r * 2.1) + 5 * Math.sin(x * 0.023 + r));
      p.stroke();
    }
    p.restore();
    for (const o of THINGS) {
      if (o.kind !== 'stone' || o.x < x0 - 40 || o.x > x1 + 40) continue;
      const y = floorY(o.x);
      if (y > y1 + 40) continue;
      const r = rng(o.seed);
      const w = 8 + 13 * o.size * r();
      p.save();
      p.translate(o.x, y + 3);
      curve(p, [[-w, 3], [-w * 0.8, -w * 0.5], [-w * 0.1, -w * (0.7 + 0.3 * r())], [w * 0.7, -w * 0.45], [w, 3], [0, 7]], true);
      p.fillStyle = shade(p, 0, -w * 0.8, 0, 7, [[0, '#a39a8b'], [0.4, '#6f675d'], [1, '#2f2b28']]);
      p.fill();
      p.restore();
    }
  }

  /* ---------------------------------------------------------------- the animals */

  private animals(p: C2, t: number, x0: number, x1: number, y0: number, y1: number, onBed: boolean): void {
    const s = this.model;
    for (const a of ANIMALS) {
      if (!!a.onBed !== onBed) continue;
      const q = whereIs(a, t, this.spot);
      if (q.x + a.half[0] < x0 - 70 || q.x - a.half[0] > x1 + 70 || q.y + a.half[1] < y0 - 110 || q.y - a.half[1] > y1 + 110) continue;
      // out of the lamp's reach and deeper than daylight: nothing of it would show
      if (daylight(a.depth) < 0.01 && Math.hypot(q.x - s.x, q.y - s.y) > LAMP.reach + a.half[0] + 80) continue;
      p.save();
      p.translate(q.x, q.y);
      p.scale(turned(q.face), 1);
      DRAW[a.id](p, t);
      p.restore();
    }
  }

  /** The rattail swims up in the lamp's light and into the bent rail. */
  private comes(c: C2, t: number): void {
    const s = this.model;
    const k = smooth(0, 1, s.fishClock / FISH_TIME);
    const from = -s.heading;
    c.save();
    c.globalAlpha = smooth(0, 0.35, k);
    c.translate(lerp(s.x + from * 330, s.x - s.face * 14, k), lerp(s.y - 150, s.y - 44, k) + 10 * Math.sin(k * 9));
    c.scale(-from * 0.44, 0.44);
    rattailFish(c, t * 2.4);
    c.restore();
  }
  /** and gets free when the rail goes with the hull */
  private leaves(c: C2, t: number): void {
    const s = this.model;
    const k = s.crushed / 2.6;
    if (k >= 1) return;
    c.save();
    c.globalAlpha = (1 - k) * 0.8;
    c.translate(s.x - 20 - k * 420, s.y - 60 - k * 110);
    c.scale(-0.44, 0.44);
    rattailFish(c, t * 3);
    c.restore();
  }

  /* ---------------------------------------------------------------- the submarine */

  private submarine(c: C2, dt: number, t: number): void {
    const s = this.model;
    const b = this.b;
    const speed = Math.hypot(s.vx, s.vy);
    this.prop += dt * (2 + speed * 0.09) * (s.phase === 'dive' ? 1 : 0);
    const size = this.boat.width;
    const k = this.dpr * this.zoom;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, size, size);
    b.setTransform(k, 0, 0, k, size / 2, size / 2);
    const flex = flexAt(s.depth);
    const flicker = this.still ? 0.3 * flex : flex * (0.25 + 0.6 * Math.max(0, Math.sin(t * 31) * Math.sin(t * 5.3)));
    const swollen = s.fish === 'caught' ? 1 + 1.35 * smooth(0, 5.2, Math.log(Math.max(1, s.gas))) : s.fish === 'burst' ? lerp(2.35, 1.15, smooth(0, 0.35, s.fishClock)) : 0;
    const bob = s.atSurface ? 2.2 * Math.sin(t * 1.5) : 0;
    drawSub(b, {
      face: s.face, aim: s.aim, dent: s.dent, rivets: s.rivets, cabin: clamp(1 - flicker, 0, 1), prop: this.prop,
      tilt: clamp((s.vy / 260) * 0.24, -0.2, 0.2) * Math.sign(s.face || 1) + (s.atSurface ? 0.02 * Math.sin(t * 1.1) : 0),
      crushed: s.phase === 'dive' ? 0 : Math.max(0.001, s.crushed), fish: s.phase === 'dive' ? swollen : 0, limp: s.fish === 'burst', t,
    });
    // away from the daylight its own lamp and cabin are all that light it
    b.globalCompositeOperation = 'source-atop';
    const dark = 0.62 * (1 - daylight(s.depth));
    if (dark > 0.02) {
      const x = s.face * 30;
      b.fillStyle = round(b, x, -2, 14, 120, [[0, 'rgba(2,8,18,0)'], [0.3, `rgba(2,8,18,${dark * 0.42})`], [1, `rgba(2,8,18,${dark * 1.35})`]]);
      b.fillRect(-160, -160, 320, 320);
    }
    const wet = 0.3 * smooth(4, 120, s.depth) * daylight(s.depth);
    if (wet > 0.01) {
      b.fillStyle = rgb(water(s.depth, 1.2), wet);
      b.fillRect(-160, -160, 320, 320);
    }
    const wide = size / k;
    c.drawImage(this.boat, s.x - wide / 2, s.y - wide / 2 + bob, wide, wide);
    if (s.phase === 'dive' && s.y > 20 && speed > 60 && this.rand() < dt * 9) this.puff(s.x - s.face * 78, s.y + 2, 1, 6, 0.4);
    if (s.phase === 'dive' && flex > 0.05 && this.rand() < dt * flex * 26) this.puff(s.x + (this.rand() - 0.5) * 80, s.y - 12, 1, 6, 0.5);
  }

  /** Water rushing in, for a moment, and the ring it sends out. */
  private collapse(c: C2): void {
    const s = this.model;
    const q = s.crushed;
    // the air that was inside comes out once the hull has been pressed flat
    if (q > 0.15 && !this.burst) {
      this.burst = true;
      this.puff(s.x, s.y, 190, 30, 2.2);
    }
    if (q < 0.2) {
      c.lineCap = 'round';
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU + (i % 3) * 0.07;
        const far = lerp(230 + (i % 5) * 30, 34, q / 0.2);
        c.strokeStyle = `rgba(190,226,250,${0.5 * (1 - q / 0.24)})`;
        c.lineWidth = 1 + (i % 3);
        c.beginPath();
        c.moveTo(s.x + Math.cos(a) * far, s.y + Math.sin(a) * far * 0.8);
        c.lineTo(s.x + Math.cos(a) * (far + 60), s.y + Math.sin(a) * (far + 60) * 0.8);
        c.stroke();
      }
    } else if (q < 1.5) {
      const k = (q - 0.2) / 1.3;
      c.strokeStyle = `rgba(150,205,240,${0.4 * (1 - k) * (1 - k)})`;
      c.lineWidth = 16 * (1 - k) + 2;
      c.beginPath();
      c.arc(s.x, s.y, 40 + 620 * Math.sqrt(k), 0, TAU);
      c.stroke();
    }
  }

  /* ---------------------------------------------------------------- small things in the water */

  /** Marine snow: scraps that sink from above, seen where there is light. */
  private flakes(c: C2, x0: number, y0: number, t: number, power: number): void {
    const s = this.model;
    const wide = Math.max(900, this.w / this.zoom + 60);
    const tall = Math.max(700, this.h / this.zoom + 60);
    for (const [a, b, d] of this.snow) {
      const x = x0 - 30 + ((((a * wide * 3 + 14 * Math.sin(t * 0.3 + b * 20) - x0) % wide) + wide) % wide);
      const y = y0 - 30 + ((((b * tall * 3 + t * (7 + 9 * d) - y0) % tall) + tall) % tall);
      if (y < 12) continue;
      const seen = power * lit(x, y, s.lampX, s.lampY, s.aim) * 0.85 + 0.13 * daylight(depthAt(y));
      if (seen < 0.02) continue;
      c.fillStyle = `rgba(226,238,246,${seen * (0.35 + 0.65 * d)})`;
      dot(c, x, y, 0.7 + d * 1.5);
    }
  }

  private specks(c: C2, dt: number, y0: number, y1: number): void {
    this.bubbles = this.bubbles.filter((b) => (b.left -= dt) > 0 && b.y > 2);
    for (const b of this.bubbles) {
      const slow = Math.exp(-1.6 * dt);
      b.vx *= slow;
      b.vy = b.vy * slow - (46 + b.r * 9) * (1 - slow);
      b.x += (b.vx + 9 * Math.sin(b.left * 7 + b.r * 5)) * dt;
      b.y += b.vy * dt * 1.5;
      if (b.y < y0 - 20 || b.y > y1 + 20) continue;
      const a = Math.min(1, b.left) * 0.75;
      c.strokeStyle = `rgba(206,236,252,${a})`;
      c.lineWidth = 0.9;
      c.fillStyle = `rgba(150,206,236,${a * 0.22})`;
      c.beginPath();
      c.arc(b.x, b.y, b.r, 0, TAU);
      c.fill();
      c.stroke();
      if (b.r > 1.8) {
        c.fillStyle = `rgba(255,255,255,${a})`;
        dot(c, b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.22);
      }
    }
    this.bits = this.bits.filter((b) => (b.left -= dt) > 0);
    for (const b of this.bits) {
      b.vx *= Math.exp(-2 * dt);
      b.vy += (46 - b.vy) * (1 - Math.exp(-2.4 * dt));
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += dt * 6;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.turn);
      c.globalAlpha = Math.min(1, b.left);
      c.fillStyle = '#ffd9a0';
      dot(c, 0, -1.4, 2.6);
      c.fillStyle = '#a9672a';
      c.fillRect(-1, -1, 2, 6);
      c.restore();
    }
  }

  /** A ring that fills while an animal is kept in the light, and the names of those already in the logbook. */
  private marks(c: C2): void {
    const s = this.model;
    if (s.phase !== 'dive') return;
    c.textAlign = 'center';
    c.font = `600 ${15 / this.zoom}px ${BODY}`;
    for (const a of ANIMALS) {
      if (Math.abs(a.x - s.x) > 1100) continue;
      const watched = s.watching === a.id;
      if (!watched && !s.found.has(a.id)) continue;
      const q = whereIs(a, s.t, this.spot);
      const up = a.onBed ? a.half[1] : 0;
      if (watched) {
        const r = clamp(Math.max(a.half[0], a.half[1]) * 0.8, 46, 120);
        c.lineWidth = 4 / this.zoom;
        c.strokeStyle = 'rgba(255,255,255,.22)';
        c.beginPath();
        c.arc(q.x, q.y - up, r, 0, TAU);
        c.stroke();
        c.strokeStyle = '#ffd166';
        c.beginPath();
        c.arc(q.x, q.y - up, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(s.watched / LAMP.hold, 0, 1));
        c.stroke();
      } else {
        const near = lit(q.x, q.y - up, s.lampX, s.lampY, s.aim);
        if (near < 0.25) continue;
        const y = q.y - up + a.half[1] + 22 / this.zoom;
        // the name of an animal at the edge of the window stays whole
        const side = this.w / 2 / this.zoom;
        if (Math.abs(q.x - this.camX) > side + a.half[0]) continue;
        const room = Math.max(0, side - c.measureText(a.name).width / 2 - 8 / this.zoom);
        const x = clamp(q.x, this.camX - room, this.camX + room);
        c.lineWidth = 4 / this.zoom;
        c.strokeStyle = `rgba(2,10,22,${0.7 * near})`;
        c.lineJoin = 'round';
        c.strokeText(a.name, x, y);
        c.fillStyle = `rgba(255,232,176,${near})`;
        c.fillText(a.name, x, y);
      }
    }
  }
}

/* ------------------------------------------------------------------ parts of the picture */

/** an animal that turns round shows its side narrower for a moment, never as nothing */
const turned = (face: number): number => (Math.abs(face) < 0.2 ? 0.2 * Math.sign(face || 1) : face);

const wave = (x: number, t: number): number => 3.4 * Math.sin(x * 0.021 + t * 1.1) + 1.8 * Math.sin(x * 0.053 - t * 1.7);

function path(c: C2, ground: P[], x0: number, x1: number, y1: number): void {
  c.beginPath();
  c.moveTo(ground[0][0], y1 + 60);
  for (const [x, y] of ground) c.lineTo(x, Math.min(y, y1 + 60));
  c.lineTo(Math.max(x1 + 40, ground[ground.length - 1][0]), y1 + 60);
  c.lineTo(Math.min(x0 - 30, ground[0][0]), y1 + 60);
  c.closePath();
}

/** The surface seen from the side: a bright line, and a thin sheet of water in front of what floats. */
function film(c: C2, x0: number, x1: number, t: number): void {
  c.beginPath();
  for (let x = x0 - 10; x <= x1 + 10; x += 12) c.lineTo(x, wave(x + 30, t + 0.6) + 1);
  c.lineTo(x1 + 10, 74);
  c.lineTo(x0 - 10, 74);
  c.closePath();
  c.fillStyle = shade(c, 0, 0, 0, 74, [[0, 'rgba(58,164,200,.62)'], [0.5, 'rgba(44,150,192,.34)'], [1, 'rgba(36,148,192,0)']]);
  c.fill();
  c.strokeStyle = 'rgba(240,252,255,.85)';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = x0 - 10; x <= x1 + 10; x += 12) c.lineTo(x, wave(x + 30, t + 0.6) + 1);
  c.stroke();
}

/** The end of the pier, as the submarine leaves it. */
const POSTS = [90, 300, 510];
function pierTop(c: C2): void {
  for (const x of POSTS) {
    c.fillStyle = shade(c, x - 9, 0, x + 9, 0, [[0, '#8a6a4a'], [0.4, '#c39a6d'], [1, '#5b4430']]);
    c.fillRect(x - 9, -60, 18, 62);
  }
  c.fillStyle = shade(c, 0, -74, 0, -54, [[0, '#d9b483'], [0.4, '#a87c4f'], [1, '#5e432b']]);
  c.fillRect(-20, -74, WORLD.pierX + 20, 18);
  c.strokeStyle = 'rgba(60,38,20,.55)';
  c.lineWidth = 1.4;
  for (let x = 0; x < WORLD.pierX; x += 26) {
    c.beginPath();
    c.moveTo(x, -74);
    c.lineTo(x, -57);
    c.stroke();
  }
  c.strokeStyle = '#e8eef2';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-20, -112);
  c.lineTo(WORLD.pierX - 70, -112);
  c.moveTo(-20, -94);
  c.lineTo(WORLD.pierX - 70, -94);
  for (let x = 30; x <= WORLD.pierX - 70; x += 92) {
    c.moveTo(x, -114);
    c.lineTo(x, -74);
  }
  c.stroke();
  // the davit that lets the submarine down, its hook empty
  c.strokeStyle = '#f0b03c';
  c.lineWidth = 8;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(WORLD.pierX - 26, -74);
  c.lineTo(WORLD.pierX - 26, -150);
  c.quadraticCurveTo(WORLD.pierX - 20, -186, WORLD.pierX + 34, -184);
  c.stroke();
  c.strokeStyle = '#4c5866';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(WORLD.pierX + 34, -182);
  c.lineTo(WORLD.pierX + 34, -124);
  c.stroke();
  c.beginPath();
  c.arc(WORLD.pierX + 34, -117, 7, -1.2, Math.PI);
  c.stroke();
}
function pierPosts(p: C2, t: number): void {
  for (const x of POSTS) {
    const y = floorY(x) + 6;
    p.fillStyle = shade(p, x - 9, 0, x + 9, 0, [[0, '#6f5a43'], [0.4, '#a08765'], [1, '#43341f']]);
    p.fillRect(x - 9, 0, 18, y);
    const r = rng(x);
    for (let i = 0; i < 26; i++) {
      p.fillStyle = i % 3 ? 'rgba(210,206,186,.8)' : 'rgba(96,132,84,.85)';
      dot(p, x - 8 + r() * 16, 6 + r() * (y - 10), 1.4 + r() * 2.6);
    }
    for (let i = 0; i < 4; i++) limb(p, [[x - 6 + i * 4, 14 + i * 11], [x - 12 + i * 6 + 3 * Math.sin(t + i), 26 + i * 11], [x - 16 + i * 9 + 6 * Math.sin(t + i), 38 + i * 11]], 4, 1, '#5f7f43');
  }
}

/** One thing that grows on the seabed, standing on (0, 0). */
function grow(p: C2, o: Thing, t: number): void {
  const r = rng(o.seed);
  const sway = Math.sin(t * 0.9 + o.x * 0.02);
  if (o.kind === 'staghorn') {
    const [dark, pale] = r() < 0.5 ? ['#a5623d', '#f0c088'] : ['#6f5aa0', '#cdbcf0'];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.2 + (r() - 0.5) * 0.2;
      const l = 26 + r() * 20;
      const tip: P = [Math.cos(a) * l, Math.sin(a) * l];
      const g = shade(p, 0, 0, tip[0], tip[1], [[0, dark], [0.8, pale], [1, '#fff4de']]);
      limb(p, [[(i - 4) * 2, 2], [tip[0] * 0.5, tip[1] * 0.45], tip], 7, 2.6, g);
      for (const k of [0.45, 0.7]) {
        const b = a + (r() < 0.5 ? -0.7 : 0.7);
        limb(p, [[tip[0] * k, tip[1] * k], [tip[0] * k + Math.cos(b) * 12, tip[1] * k + Math.sin(b) * 13]], 4.4, 2, g);
      }
    }
  } else if (o.kind === 'table') {
    p.fillStyle = '#5c4736';
    p.fillRect(-5, -18, 10, 22);
    curve(p, [[-46, -20], [-30, -27], [0, -30], [32, -27], [46, -20], [24, -15], [-22, -15]], true);
    p.fillStyle = shade(p, 0, -30, 0, -14, [[0, '#a9d19a'], [0.4, '#5f9468'], [1, '#2c4a38']]);
    p.fill();
    p.fillStyle = 'rgba(226,246,208,.7)';
    for (let i = 0; i < 26; i++) dot(p, -40 + i * 3.2, -24.5 - 4 * Math.sin((i / 26) * Math.PI) + r() * 2, 1.4);
  } else if (o.kind === 'brain') {
    p.beginPath();
    p.ellipse(0, -8, 25, 20, 0, 0, TAU);
    p.fillStyle = round(p, -7, -18, 2, 32, [[0, '#f0dc9a'], [0.5, '#b89a50'], [1, '#574420']]);
    p.fill();
    p.save();
    p.clip();
    p.strokeStyle = 'rgba(74,54,18,.6)';
    p.lineWidth = 1.7;
    for (let j = 0; j < 7; j++) {
      p.beginPath();
      for (let x = -26; x <= 26; x += 3) p.lineTo(x, -26 + j * 6 + 2.6 * Math.sin(x * 0.55 + j * 2.2));
      p.stroke();
    }
    p.restore();
  } else if (o.kind === 'fan') {
    p.save();
    p.transform(1, 0, sway * 0.06, 1, 0, 0);
    p.lineCap = 'round';
    const branch = (x: number, y: number, a: number, l: number, w: number): void => {
      const [ex, ey] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      p.lineWidth = w;
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(ex, ey);
      p.stroke();
      if (l < 6) return;
      for (const d of [-0.42, 0.05, 0.46]) branch(ex, ey, a + d + (r() - 0.5) * 0.2, l * 0.7, Math.max(0.8, w * 0.66));
    };
    p.strokeStyle = shade(p, 0, 0, 0, -56, [[0, '#7c2f58'], [1, '#ef86b0']]);
    branch(0, 2, -Math.PI / 2, 16, 4);
    p.restore();
  } else if (o.kind === 'tubes' || o.kind === 'sponge') {
    const tone = o.kind === 'tubes' ? ['#f2c94c', '#9c6a14'] : ['#d9b9a0', '#6b4c3c'];
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 9;
      const h = 20 + r() * 26;
      const lean = (i - 2) * 3 + sway;
      limb(p, [[x * 0.6, 2], [x, -h * 0.5], [x + lean, -h]], 8, 11, shade(p, x - 6, 0, x + 8, 0, [[0, tone[0]], [1, tone[1]]]));
      p.fillStyle = 'rgba(40,22,8,.85)';
      p.beginPath();
      p.ellipse(x + lean, -h, 4.4, 1.9, 0, 0, TAU);
      p.fill();
    }
  } else if (o.kind === 'glass') {
    // a glass sponge: a pale vase on a stalk
    limb(p, [[0, 2], [sway, -20]], 3, 4, '#a9b4b8');
    curve(p, [[-6, -18], [-14, -36], [-12, -54], [12, -54], [14, -36], [6, -18]], true);
    p.fillStyle = shade(p, -14, 0, 14, 0, [[0, 'rgba(236,244,246,.9)'], [0.6, 'rgba(178,194,200,.8)'], [1, 'rgba(110,126,134,.85)']]);
    p.fill();
    p.strokeStyle = 'rgba(90,106,116,.5)';
    p.lineWidth = 0.9;
    for (let i = -2; i <= 2; i++) {
      p.beginPath();
      p.moveTo(i * 2.2, -20);
      p.quadraticCurveTo(i * 6, -36, i * 5, -53);
      p.stroke();
    }
    p.fillStyle = 'rgba(50,62,72,.8)';
    p.beginPath();
    p.ellipse(0, -52.5, 9.5, 2.6, 0, 0, TAU);
    p.fill();
  } else if (o.kind === 'pen') {
    // a sea pen: a stalk with a feather of small leaves
    const top: P = [sway * 7, -58];
    limb(p, [[0, 3], [sway * 2, -26], top], 3.4, 1.4, '#d07a5a');
    for (let i = 0; i < 11; i++) {
      const k = 0.36 + i * 0.058;
      const [x, y] = [sway * 7 * k * k, -58 * k];
      const l = 15 * Math.sin(Math.PI * (0.16 + i * 0.075));
      for (const d of [-1, 1]) limb(p, [[x, y], [x + d * l, y - 7]], 3, 1, d < 0 ? '#f0a27e' : '#b9603f');
    }
  } else if (o.kind === 'star') {
    // a brittle star on the mud
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + 0.3;
      limb(p, [[0, -3], [Math.cos(a) * 12, -3 + Math.sin(a) * 3 + 1.5 * Math.sin(t + i)], [Math.cos(a + 0.2) * 25, -2 + Math.sin(a + 0.2) * 5]], 4, 1, '#d98f6a');
    }
    p.fillStyle = '#f0b48c';
    p.beginPath();
    p.ellipse(0, -4, 6, 3.6, 0, 0, TAU);
    p.fill();
  }
}

/** The lamp's cone as two small pictures: how strongly each place is lit (as opacity), and the same in warm light. */
function beam(): [HTMLCanvasElement, HTMLCanvasElement] {
  const W = 240;
  const tall = 2 * LAMP.reach * Math.sin(LAMP.half * 1.05);
  const H = Math.round((W * tall) / LAMP.reach);
  return ([[0, 0, 0], [255, 236, 188]] as RGB[]).map((colour, n) => {
    const el = document.createElement('canvas');
    el.width = W;
    el.height = H;
    const c = el.getContext('2d')!;
    const img = c.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = ((i + 0.5) / W) * LAMP.reach;
      const y = ((j + 0.5) / H - 0.5) * tall;
      const k = lit(x, y, 0, 0, 0);
      const o = (j * W + i) * 4;
      img.data.set(colour, o);
      // the beam in the water is brightest near the lamp
      img.data[o + 3] = 255 * (n ? k * (0.3 + 0.7 * Math.exp(-x / 150)) : Math.min(1, k * 1.08));
    }
    c.putImageData(img, 0, 0);
    return el;
  }) as [HTMLCanvasElement, HTMLCanvasElement];
}
