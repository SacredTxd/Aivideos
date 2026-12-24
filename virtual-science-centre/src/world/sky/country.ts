// The country round the museum, as a painter would lay it out: the coast in the west with the museum's quay on it, a
// patchwork of fields, woods, a river, roads and a town in the south-east. It is painted twice with the same strokes,
// once finely for the few kilometres round the museum and once coarsely out to the horizon. The painter works in
// metres (x to the east, z to the south), so both pictures and the trees that stand on them agree.
import { clamp, lerp, rng, smooth, TAU } from '../../core/math';
import { fbm } from '../../core/textures';

/** the middle of the museum's grounds */
export const HOME = { x: 28, z: -28 };

type P = [number, number];

/* ---- what is where ---- */
const N = 256;
const rough = fbm(N, 611, { oct: 4, fx: 6, fy: 6 });
/** smooth noise, 0 to 1, that repeats after 256 steps of `size` metres */
function noise(x: number, z: number, size: number): number {
  const u = x / size + 1000;
  const v = z / size + 1000;
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [f, g] = [u - i, v - j];
  const at = (a: number, b: number): number => rough[(((b % N) + N) % N) * N + (((a % N) + N) % N)];
  return lerp(lerp(at(i, j), at(i + 1, j), f), lerp(at(i, j + 1), at(i + 1, j + 1), f), g);
}

/** where the coast runs: x for a z. The quay is straight; to either side the land curves out round a wide bay. */
export function coastAt(z: number): number {
  const d = Math.max(0, z - 104, -107 - z);
  const bay = -57 - 0.8 * Math.min(d, 90) - 1500 * smooth(60, 2600, d) + 900 * smooth(2200, 7000, d) * (z < 0 ? 1.6 : 0.5);
  const wild = smooth(80, 700, d);
  return bay + wild * ((noise(0, z, 34) - 0.5) * 520 + (noise(900, z, 9) - 0.5) * 120);
}

/** the river: down from the hills in the east, round the north of the museum and into the bay */
const RIVER: P[] = [[26000, -9500], [17000, -7200], [11000, -7800], [7200, -5200], [4600, -4300], [3100, -2500], [2100, -2050], [1500, -1250], [820, -1010], [420, -640], [-60, -560], [-420, -700], [-900, -690], [-1500, -760]];
/** the roads: from the museum's gate to the town, along the coast, and out to the other towns */
const ROADS: { w: number; way: P[] }[] = [
  { w: 9, way: [[58, 128], [62, 190], [150, 250], [330, 300], [560, 460], [760, 640], [1000, 760]] },
  { w: 11, way: [[1000, 760], [980, 300], [800, -120], [760, -620], [900, -1300], [1300, -2300], [2500, -4200], [5200, -5600], [9500, -9000], [16000, -15000]] },
  { w: 11, way: [[1000, 760], [1800, 1100], [3200, 1300], [5600, 2600], [8600, 3200], [15000, 6200], [24000, 8000]] },
  { w: 9, way: [[1000, 760], [700, 1300], [500, 2100], [900, 3400], [400, 5200], [1500, 8200], [900, 14000], [2600, 23000]] },
  { w: 7, way: [[330, 300], [300, 40], [330, -260], [300, -480], [420, -800], [760, -900]] },
  { w: 7, way: [[330, 300], [240, 640], [-60, 980], [-560, 1500], [-700, 2300], [500, 2100]] },
  { w: 7, way: [[1800, 1100], [1500, 300], [1650, -700], [1300, -2300]] },
];
const TOWNS: { x: number; z: number; r: number }[] = [
  { x: 1010, z: 780, r: 430 }, { x: 5600, z: 2600, r: 800 }, { x: 2500, z: -4200, r: 520 }, { x: 900, z: 3400, r: 380 },
  { x: 9500, z: -9000, r: 1200 }, { x: 1500, z: 8200, r: 900 }, { x: 15000, z: 6200, r: 1500 }, { x: -700, z: 2300, r: 260 }, { x: 760, z: -620, r: 170 },
];

function alongRiver(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < RIVER.length; i++) best = Math.min(best, toLine(x, z, RIVER[i], RIVER[i + 1]));
  return best;
}
function toLine(x: number, z: number, a: P, b: P): number {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
const alongRoad = (x: number, z: number): number => Math.min(...ROADS.map((r) => Math.min(...r.way.slice(1).map((b, i) => toLine(x, z, r.way[i], b)))));
const inTown = (x: number, z: number, grow = 1): boolean => TOWNS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r * grow * (0.8 + 0.4 * noise(x, z, 24)));
/** how far outside the museum's own ground, in metres; negative inside it */
const outside = (x: number, z: number): number => Math.max(Math.abs(x - HOME.x) - 158, Math.abs(z - HOME.z) - 162);

/** is there wood here? */
export function wooded(x: number, z: number): boolean {
  if (x < coastAt(z) + 26 || inTown(x, z, 1.1)) return false;
  const o = outside(x, z);
  if (o < 26) return false;
  // a belt of trees round the museum, open towards the sea and at the gate, and woods where the noise says so
  const belt = o < 74 && noise(x, z, 15) > 0.44 && x > -40;
  return belt || noise(x + 5000, z, 17) + (Math.hypot(x, z) > 9000 ? 0.05 : 0) > 0.575;
}

export interface Tree {
  x: number;
  z: number;
  size: number;
  tone: number;
}
/** The trees of the woods within `reach` metres of the museum, the same ones every time. */
export function trees(reach: number, step: number): Tree[] {
  const R = rng(4711);
  const out: Tree[] = [];
  for (let z = HOME.z - reach; z < HOME.z + reach; z += step)
    for (let x = HOME.x - reach; x < HOME.x + reach; x += step) {
      const [px, pz, a, b] = [x + (R() - 0.5) * step, z + (R() - 0.5) * step, R(), R()];
      if (!wooded(px, pz) || alongRoad(px, pz) < 13 || alongRiver(px, pz) < 34) continue;
      out.push({ x: px, z: pz, size: 3.6 + a * 3.4, tone: b });
    }
  return out;
}

export interface House {
  x: number;
  z: number;
  w: number;
  d: number;
  turn: number;
  roof: number;
}
const ROOFS = ['#b8583a', '#a84a33', '#8c4a3a', '#c06a45', '#7a7f88', '#d9d4c8'];
/** The houses of the towns: rows along streets that cross at right angles. `fine` leaves out the far towns. */
export function houses(fine: boolean): House[] {
  const R = rng(815);
  const out: House[] = [];
  for (const t of TOWNS) {
    if (fine && Math.hypot(t.x, t.z) > 2900) continue;
    const turn = noise(t.x, t.z, 90) * 1.6 - 0.8;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const step = fine ? 25 : 60;
    for (let a = -t.r; a < t.r; a += step)
      for (let b = -t.r; b < t.r; b += step) {
        const row = Math.round(b / step);
        if (row % 3 === 0 || Math.round(a / step) % 7 === 0) continue;
        const [r1, r2, r3, r4] = [R(), R(), R(), R()];
        if (r1 < 0.12) continue;
        const x = t.x + a * c - b * s + (r2 - 0.5) * 5;
        const z = t.z + a * s + b * c + (r3 - 0.5) * 5;
        if (!inTown(x, z) || x < coastAt(z) + 40 || alongRoad(x, z) < 15 || alongRiver(x, z) < 45 || outside(x, z) < 60) continue;
        const mid = Math.hypot(a, b) < t.r * 0.3;
        out.push({ x, z, w: (mid ? 17 : 11) + r4 * 5, d: 8 + r2 * 4, turn, roof: Math.floor(r3 * ROOFS.length) });
      }
  }
  return out;
}

/* ---- the paint ---- */
const FIELDS = ['#7f9f4a', '#8fae52', '#6d9144', '#a7b65c', '#c2b469', '#b59f5f', '#5f8a42', '#93a94f', '#a08a5a', '#779c4c'];

export interface Painter {
  /** the picture, and beside it red = lights at night, green = water, blue = wood */
  colour: CanvasRenderingContext2D;
  info: CanvasRenderingContext2D;
  /** half the side of the square of land in the picture, in metres */
  half: number;
  fine: boolean;
  /** the lawn's own colour, so that the painted ground goes on where the museum's stops */
  lawn: string;
}

/** Paints one picture of the country. */
export function paint(p: Painter): void {
  const { colour: c, info: f, half, fine } = p;
  for (const k of [c, f]) {
    const s = k.canvas.width / (2 * half);
    k.setTransform(s, 0, 0, s, -(HOME.x - half) * s, -(HOME.z - half) * s);
    k.lineJoin = k.lineCap = 'round';
  }
  const R = rng(fine ? 19 : 23);
  const texel = (2 * half) / c.canvas.width;
  const [x0, x1, z0, z1] = [HOME.x - half, HOME.x + half, HOME.z - half, HOME.z + half];
  c.fillStyle = p.lawn;
  c.fillRect(x0, z0, half * 2, half * 2);
  f.fillStyle = '#000';
  f.fillRect(x0, z0, half * 2, half * 2);

  /* ---- fields: a net of roads and hedges pulled out of shape, each mesh one to three strips of a crop ---- */
  const G = fine ? 190 : 380;
  const knot = (i: number, j: number): P => {
    const own = rng(Math.abs(i * 15485863 + j * 32452843) % 2147483647);
    own();
    return [(i + (own() - 0.5) * 0.62) * G, (j + (own() - 0.5) * 0.62) * G];
  };
  for (let j = Math.floor(z0 / G) - 1; j * G < z1 + G; j++)
    for (let i = Math.floor(x0 / G) - 1; i * G < x1 + G; i++) {
      const own = rng(Math.abs(i * 7919 + j * 104729) % 1000003);
      const q = [knot(i, j), knot(i + 1, j), knot(i + 1, j + 1), knot(i, j + 1)];
      const n = 1 + Math.floor(own() * 3);
      const side = own() < 0.5 ? 0 : 1;
      const mix = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
      const mid = mix(q[0], q[2], 0.5);
      if (mid[0] < coastAt(mid[1]) - G) continue;
      for (let s = 0; s < n; s++) {
        const [k0, k1] = [s / n, (s + 1) / n];
        const e = side ? [mix(q[0], q[1], k0), mix(q[0], q[1], k1), mix(q[3], q[2], k1), mix(q[3], q[2], k0)] : [mix(q[0], q[3], k0), mix(q[1], q[2], k0), mix(q[1], q[2], k1), mix(q[0], q[3], k1)];
        const own2 = own();
        // near the museum the grass is common land, and only farther out are there fields
        const c0 = mix(e[0], e[2], 0.5);
        if (outside(c0[0], c0[1]) < 90) continue;
        c.fillStyle = FIELDS[Math.floor(own2 * FIELDS.length)];
        c.beginPath();
        for (const [x, z] of e) c.lineTo(x, z);
        c.closePath();
        c.fill();
        if (fine) {
          // the lines the tractor leaves, along the strip
          c.save();
          c.clip();
          c.globalAlpha = 0.07 + own() * 0.08;
          c.lineWidth = 3;
          c.strokeStyle = own() < 0.5 ? '#3f5524' : '#e6e0a8';
          const m = 10 + Math.floor(own() * 8);
          c.beginPath();
          for (let l = 1; l < m; l++) {
            const [a, b] = side ? [mix(e[0], e[1], l / m), mix(e[3], e[2], l / m)] : [mix(e[0], e[3], l / m), mix(e[1], e[2], l / m)];
            c.moveTo(...a);
            c.lineTo(...b);
          }
          c.stroke();
          c.restore();
        }
        c.strokeStyle = '#48682f';
        c.lineWidth = Math.max(fine ? 4 : 9, texel * 0.7);
        c.globalAlpha = 0.75;
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  // the museum's own ground and the common round it, softly edged
  for (const [grow, alpha] of [[150, 0.35], [110, 0.5], [74, 0.7], [40, 1]] as const) {
    c.globalAlpha = alpha;
    c.fillStyle = p.lawn;
    c.beginPath();
    c.roundRect(HOME.x - 158 - grow, HOME.z - 162 - grow, 316 + grow * 2, 324 + grow * 2, grow);
    c.fill();
  }
  c.globalAlpha = 1;

  /* ---- woods ---- */
  const step = fine ? 9.5 : 120;
  const leaf = ['#2f5a2b', '#38662f', '#2b5230', '#426f33'];
  // from north to south, so that each crown lies over the shade of the one behind it
  for (let z = z0; z < z1; z += step)
    for (let x = x0; x < x1; x += step) {
      const [px, pz, a, b] = [x + (R() - 0.5) * step, z + (R() - 0.5) * step, R(), R()];
      if (!wooded(px, pz)) continue;
      const r = fine ? 5 + a * 3 : step * 0.72;
      if (fine) {
        c.fillStyle = 'rgba(18,34,18,0.55)';
        c.fillRect(px - r * 0.9, pz - r * 0.4, r * 1.9, r * 1.5);
      }
      c.fillStyle = leaf[Math.floor(b * 4)];
      c.beginPath();
      c.arc(px, pz, r, 0, TAU);
      c.fill();
      if (fine) {
        c.fillStyle = 'rgba(150,185,90,0.22)';
        c.fillRect(px - r * 0.3, pz - r * 0.7, r * 0.7, r * 0.7);
      }
      if (fine ? a < 0.3 : true) {
        f.fillStyle = '#0000ff';
        f.fillRect(px - step, pz - step, step * 2, step * 2);
      }
    }

  /* ---- the river, the sea and its shore ---- */
  const line = (k: CanvasRenderingContext2D, way: P[], w: number, style: string): void => {
    k.strokeStyle = style;
    k.lineWidth = Math.max(w, texel * 0.8);
    k.beginPath();
    k.moveTo(...way[0]);
    for (let i = 1; i + 1 < way.length; i++) k.quadraticCurveTo(way[i][0], way[i][1], (way[i][0] + way[i + 1][0]) / 2, (way[i][1] + way[i + 1][1]) / 2);
    k.lineTo(...way[way.length - 1]);
    k.stroke();
  };
  line(c, RIVER, 58, '#5c7f3f');
  line(c, RIVER, 44, '#8d8a5e');
  line(c, RIVER, 36, '#3f7f93');
  line(c, RIVER, 20, '#2f6d88');
  line(f, RIVER, 38, '#00ff00');
  const shore: P[] = [];
  for (let z = z0 - 500; z <= z1 + 500; z += fine ? 14 : 90) shore.push([coastAt(z), z]);
  const sea = (k: CanvasRenderingContext2D, style: string): void => {
    k.fillStyle = style;
    k.beginPath();
    k.moveTo(x0 - 100, z0 - 500);
    for (const s of shore) k.lineTo(...s);
    k.lineTo(x0 - 100, z1 + 500);
    k.closePath();
    k.fill();
  };
  const strand = (k: CanvasRenderingContext2D, w: number, style: string, alpha: number, ways = [shore]): void => {
    k.strokeStyle = style;
    k.globalAlpha = alpha;
    k.lineWidth = w;
    for (const way of ways) {
      k.beginPath();
      for (const s of way) k.lineTo(...s);
      k.stroke();
    }
    k.globalAlpha = 1;
  };
  // sand on the open coast; the quay of the museum has none
  strand(c, fine ? 46 : 90, '#d9c795', 1, [shore.filter((s) => s[1] < -150), shore.filter((s) => s[1] > 150)]);
  sea(c, '#1f5f86');
  c.save();
  c.beginPath();
  c.moveTo(x0 - 100, z0 - 500);
  for (const s of shore) c.lineTo(...s);
  c.lineTo(x0 - 100, z1 + 500);
  c.clip();
  // shallow water, lighter towards the shore, in many thin washes so that no edge shows
  const washes = 26;
  for (let i = 0; i < washes; i++) strand(c, 1000 * Math.pow(1 - i / washes, 1.8) + 30, i < 10 ? '#2f7f99' : i < 19 ? '#45a0ab' : '#8ccabf', 0.09);
  strand(c, fine ? 15 : 60, '#eef6ee', 0.7);
  c.restore();
  sea(f, '#00ff00');
  if (fine) {
    // boats: a white hull and the wake behind it
    for (const [x, z, a] of [[-460, -330, 0.7], [-780, 210, 2.3], [-300, 420, -0.6], [-1250, -120, 1.4], [-620, 760, 0.2], [-1500, 620, 2.8]]) {
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      for (const s of [-1, 1]) {
        const g = c.createLinearGradient(x, z, x - dx * 90, z - dz * 90);
        g.addColorStop(0, 'rgba(255,255,255,0.65)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.strokeStyle = g;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, z);
        c.lineTo(x - dx * 90 + dz * 17 * s, z - dz * 90 - dx * 17 * s);
        c.stroke();
      }
      c.strokeStyle = '#ffffff';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(x, z);
      c.lineTo(x + dx * 14, z + dz * 14);
      c.stroke();
    }
  }

  /* ---- roads and towns ---- */
  for (const r of ROADS) line(c, r.way, r.w + 7, '#7d8f55');
  for (const t of TOWNS) {
    if (fine && Math.hypot(t.x, t.z) > 3600) continue;
    const g = c.createRadialGradient(t.x, t.z, t.r * 0.3, t.x, t.z, t.r * 1.15);
    g.addColorStop(0, 'rgba(168,164,140,0.85)');
    g.addColorStop(1, 'rgba(150,160,110,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(t.x, t.z, t.r * 1.15, 0, TAU);
    c.fill();
  }
  for (const r of ROADS) {
    line(c, r.way, r.w + 2, '#cfc9b6');
    line(c, r.way, r.w - 2, '#8b8d90');
  }
  for (const h of houses(fine)) {
    c.save();
    c.translate(h.x, h.z);
    c.rotate(h.turn);
    c.fillStyle = 'rgba(40,46,40,0.4)';
    c.fillRect(-h.w / 2 + 2, -h.d / 2 + 2, h.w + 1, h.d + 2);
    c.fillStyle = ROOFS[h.roof];
    c.fillRect(-h.w / 2, -h.d / 2, h.w, h.d);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.fillRect(-h.w / 2, -h.d / 2, h.w, h.d / 2);
    c.restore();
  }

  /* ---- the lights at night: windows and street lamps ---- */
  const lights = rng(31);
  f.globalCompositeOperation = 'lighter';
  const lamp = (x: number, z: number, r: number, k: number): void => {
    f.fillStyle = `rgba(255,0,0,${k})`;
    f.beginPath();
    f.arc(x, z, r, 0, TAU);
    f.fill();
  };
  const small = (2 * half) / f.canvas.width;
  for (const h of houses(fine)) if (lights() < 0.7) lamp(h.x + (lights() - 0.5) * h.w, h.z + (lights() - 0.5) * h.d, Math.max(3, small * 0.75), 0.5 + lights() * 0.5);
  for (const r of ROADS)
    for (let i = 0; i + 1 < r.way.length; i++) {
      const [a, b] = [r.way[i], r.way[i + 1]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const gap = fine ? 46 : 260;
      if (Math.max(Math.abs(a[0]), Math.abs(a[1])) < half * 1.4) for (let s = 0; s < d; s += gap) lamp(lerp(a[0], b[0], s / d), lerp(a[1], b[1], s / d), Math.max(3, small * 0.7), 0.45);
    }
  f.globalCompositeOperation = 'source-over';
}
