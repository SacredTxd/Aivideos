// The arithmetic behind the camera mirror: from the colours of the pixels inside an outline to careful words. Pure
// functions on plain pixel arrays, so they can be tested on made-up pictures. Nothing here keeps, stores or sends
// anything: the arrays belong to the caller, who throws them away when the page closes.
//
// How it works:
// 1. White balance. A corner of white paper is in the same picture. Whatever colour the paper has in the picture is
//    the colour of the light, so every pixel is divided by it (in linear light, channel by channel).
// 2. The corrected colours are turned into CIELAB: L* is lightness, a* runs from green to red, b* from blue to yellow.
// 3. The body colour is measured at the edges and the tip, and compared with the average colours of 729 photographed
//    tongues (PMC5168476, Table 1). Those averages lie only about 5 units apart, so the answer is a likeness and never
//    more than "fairly sure".
// 4. The coat is measured in the middle: how much of the redness it hides, and how much yellower it is.
// 5. Dark lines beside the middle groove are taken for cracks, and waves along the edges for tooth marks.
// The limits for the coat, the cracks and the tooth marks are our own, set on drawn and made-up tongues.
import type { Body, Coat } from './names';

/** A picture: red, green, blue and alpha for each pixel, as a canvas gives it. */
export interface Pixels {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}
export type Rgb = [number, number, number];
export type Lab = [number, number, number];

/* ---------------- colour ---------------- */
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
/** one channel of an sRGB pixel, 0 to 255, as an amount of light, 0 to 1 */
export const toLinear = (v: number): number => LINEAR[Math.max(0, Math.min(255, Math.round(v)))];
export const toSrgb = (v: number): number => Math.max(0, Math.min(255, 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
const bend = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);

/** Linear red, green and blue to CIELAB, for daylight white (D65). */
export function toLab(r: number, g: number, b: number): Lab {
  const x = bend((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = bend(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = bend((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** and back again, to linear red, green and blue */
export function fromLab([L, a, b]: Lab): Rgb {
  const y = (L + 16) / 116;
  const un = (t: number): number => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const [X, Y, Z] = [un(y + a / 500) * 0.95047, un(y), un(y - b / 200) * 1.08883];
  return [3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z, -0.969266 * X + 1.8760108 * Y + 0.041556 * Z, 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z];
}
const brightness = (r: number, g: number, b: number): number => 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
/** hue in degrees: 0 is red with a touch of blue, about 30 is red, about 60 is skin, 90 is yellow */
export const hue = (lab: Lab): number => (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;

/* ---------------- the outline on the screen ---------------- */
/** The outline is a tongue as seen from the front: from its root (v = 0.06) to its tip (v = 0.94) of the picture's height. */
export const OUTLINE = { top: 0.06, tip: 0.94, half: 0.33 } as const;
/** the size at which the picture inside the outline is read: enough for a dent or a crack, and quick on a phone */
export const SIZE = { w: 128, h: 160 } as const;
/** half the width of the outline at a height v, as a part of the picture's width; 0 outside */
export function halfWidth(v: number): number {
  const { top, tip, half } = OUTLINE;
  if (v < top || v > tip) return 0;
  const t = (v - top) / (tip - top);
  return half * (t < 0.55 ? 0.9 + 0.1 * Math.sin((t / 0.55) * Math.PI * 0.5) : Math.sqrt(1 - ((t - 0.55) / 0.45) ** 2.2));
}

/* ---------------- the paper ---------------- */
export type PaperFault = 'dark' | 'missing';
export interface Paper {
  fault: PaperFault | null;
  /** the light, channel by channel: what white paper sends back to the camera */
  light: Rgb;
  /** the paper is so bright that the camera has lost its colour */
  bleached: boolean;
}
/** white paper sends back about this much of the light */
export const PAPER = 0.82;

/** Look at the little box that should hold white paper. */
export function readPaper(box: Pixels): Paper {
  const n = box.width * box.height;
  const sum: Rgb = [0, 0, 0];
  let clipped = 0;
  const lights: number[] = [];
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [0, 1, 2].map((k) => LINEAR[box.data[i * 4 + k]]) as Rgb;
    sum[0] += r;
    sum[1] += g;
    sum[2] += b;
    lights.push(brightness(r, g, b));
    if (Math.max(box.data[i * 4], box.data[i * 4 + 1], box.data[i * 4 + 2]) >= 253) clipped++;
  }
  const light = sum.map((s) => s / n) as Rgb;
  const mean = brightness(...light);
  const spread = Math.sqrt(lights.reduce((s, l) => s + (l - mean) ** 2, 0) / n) / Math.max(mean, 1e-6);
  const tint = Math.max(...light) / Math.max(1e-4, Math.min(...light));
  // paper is evenly bright, and lamps are never as strongly coloured as cloth, hair or lips
  const fault: PaperFault | null = mean < 0.1 ? 'dark' : spread > 0.22 || tint > 3.4 ? 'missing' : null;
  return { fault, light, bleached: clipped / n > 0.3 };
}

/* ---------------- the tongue ---------------- */
/** the average colours of the tongue's body in 729 photographs, in CIELAB (PMC5168476, Table 1) */
export const MEASURED: Record<Body, Lab> = {
  pale: [56.18, 16.93, 8.69],
  lightred: [53.31, 20.63, 7.6],
  red: [48.43, 24.21, 5.32],
  purple: [52.46, 16.47, -1.39],
};
/** how far two colours are apart, in CIELAB units */
export const apart = (p: Lab, q: Lab): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

export interface Guess<T> {
  best: T;
  /** the next most likely */
  next: T;
  /** how sure, 0 to 1 */
  sure: number;
}
export type Seen = 'yes' | 'no' | 'unclear';
export interface Reading {
  body: Guess<Body>;
  coat: Guess<Coat>;
  marks: Seen;
  cracks: Seen;
  /** the measured colour of the body, after the correction */
  colour: Lab;
  /** the paper was over-exposed, so the colours are rougher still */
  bleached: boolean;
}
export type Fault = PaperFault | 'tongue';

/** hardly any tongue is this light: L* 62 is 30% of the light, against 21% for the average light red tongue */
export const TOO_LIGHT = 62;

/** Which of the measured averages a colour is most like. Lightness counts little: the mouth lies in shade. */
export function likeBody(lab: Lab, rough = 0): Guess<Body> {
  const width = 3.2 + rough;
  const odds = (Object.keys(MEASURED) as Body[]).map((k) => {
    const m = MEASURED[k];
    const d2 = (0.3 * (lab[0] - m[0])) ** 2 + (lab[1] - m[1]) ** 2 + (lab[2] - m[2]) ** 2;
    return { k, p: Math.exp(-d2 / (2 * width * width)), d: Math.sqrt(d2) };
  });
  const total = odds.reduce((s, o) => s + o.p, 0);
  odds.sort((a, b) => a.d - b.d);
  // a colour far from all of them is like none of them
  const far = Math.min(1, 12 / Math.max(12, odds[0].d));
  return { best: odds[0].k, next: odds[1].k, sure: total > 1e-12 ? (odds[0].p / total) * far : 0.25 };
}

/** The coat, from the part of the redness that it hides, how much of the middle it covers, and how much yellower it is than the body. */
export function likeCoat(hidden: number, covered: number, yellower: number): Guess<Coat> {
  const near = (x: number, limit: number, width: number): number => Math.min(1, 0.5 + (0.5 * Math.abs(x - limit)) / width);
  if (covered < 0.22) return { best: 'peeled', next: 'thin', sure: near(covered, 0.22, 0.2) };
  if (yellower > 7) return { best: 'yellow', next: hidden > 0.6 ? 'thick' : 'thin', sure: near(yellower, 7, 7) };
  if (hidden > 0.6) return { best: 'thick', next: 'thin', sure: near(hidden, 0.6, 0.2) };
  return { best: 'thin', next: hidden > 0.45 ? 'thick' : 'peeled', sure: Math.min(near(hidden, 0.6, 0.2), near(covered, 0.22, 0.3)) };
}

/** Read the picture inside the outline, given the light. Returns what is wrong instead if there is no tongue in it. */
export function readTongue(pic: Pixels, paper: Paper): Reading | { fault: Fault } {
  if (paper.fault) return { fault: paper.fault };
  const { width: W, height: H, data } = pic;
  const gain = paper.light.map((l) => PAPER / Math.max(l, 1e-4)) as Rgb;
  const lab = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const c = toLab(Math.min(1.2, LINEAR[data[i * 4]] * gain[0]), Math.min(1.2, LINEAR[data[i * 4 + 1]] * gain[1]), Math.min(1.2, LINEAR[data[i * 4 + 2]] * gain[2]));
    lab.set(c, i * 3);
  }
  const at = (x: number, y: number): Lab => {
    const i = (y * W + x) * 3;
    return [lab[i], lab[i + 1], lab[i + 2]];
  };
  const inside = (from: number, to: number, inner: number, outer: number): Lab[] => {
    const out: Lab[] = [];
    for (let y = Math.ceil(from * H); y < to * H; y++) {
      const half = halfWidth((y + 0.5) / H) * W;
      for (let x = 0; x < W; x++) {
        const u = Math.abs(x + 0.5 - W / 2) / Math.max(half, 1e-6);
        if (half > 0 && u >= inner && u < outer) out.push(at(x, y));
      }
    }
    return out;
  };

  /* the body: the edges, and the tip, without bright reflections */
  const rim = [...inside(0.35, 0.76, 0.7, 0.9), ...inside(0.78, 0.9, 0, 0.75)];
  const colour = middle(rim);
  const red = hue(colour);
  // Skin in the box passes for paper in yellow light. But paper sends back about four times as much light as a tongue,
  // and skin less than twice as much, so a tongue that comes out this light was compared with something darker than paper.
  if (colour[0] > TOO_LIGHT && colour[1] >= 8 && red < 44 && red > -60) return { fault: 'missing' };
  const share = rim.filter((p) => p[1] > 7 && hue(p) < 48 && hue(p) > -50).length / rim.length;
  if (colour[1] < 8 || red > 44 || red < -45 || share < 0.6 || colour[0] < 12) return { fault: 'tongue' };
  const body = likeBody(colour, paper.bleached ? 2.5 : 0);

  /* the coat: how much less red the middle is */
  const mid = inside(0.18, 0.6, 0, 0.55);
  const coated = mid.filter((p) => 1 - p[1] / colour[1] > 0.2 && p[0] > colour[0] - 8);
  const covered = coated.length / mid.length;
  const over = coated.length ? middle(coated) : colour;
  const coat = likeCoat(1 - over[1] / colour[1], covered, over[2] - colour[2]);

  return { body, coat, marks: toothMarks(soften(lab, W, H), W, H), cracks: crackLines(lab, W, H), colour, bleached: paper.bleached };
}

/** The middle value of each part of a colour: a few reflections or shadows do not move it. */
export function middle(list: Lab[]): Lab {
  return [0, 1, 2].map((k) => {
    const v = list.map((p) => p[k]).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)] ?? 0;
  }) as Lab;
}

/** Dark lines on the top of the tongue, away from the groove down the middle: pixels darker than their surroundings. */
function crackLines(lab: Float32Array, W: number, H: number): Seen {
  // sums over a rectangle at once, from a table of running totals
  const sum = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0, row = 0; x < W; x++) sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + (row += lab[(y * W + x) * 3]);
  const size = Math.max(3, Math.round(W / 26));
  let dark = 0;
  let all = 0;
  for (let y = Math.ceil(0.2 * H); y < 0.8 * H; y++) {
    const half = halfWidth((y + 0.5) / H) * W;
    for (let x = size; x < W - size; x++) {
      const d = Math.abs(x + 0.5 - W / 2);
      if (d > half * 0.72 || d < W * 0.05) continue;
      const [x0, x1, y0, y1] = [x - size, x + size + 1, Math.max(0, y - size), Math.min(H, y + size + 1)];
      const mean = (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      all++;
      if (lab[(y * W + x) * 3] < mean - 7) dark++;
    }
  }
  const part = dark / Math.max(1, all);
  return part > 0.3 ? 'unclear' : part > 0.03 ? 'yes' : part > 0.012 ? 'unclear' : 'no';
}

/** Every pixel as the mean of the 5 x 5 around it: the grain of the camera goes, the edges stay. */
function soften(lab: Float32Array, W: number, H: number): Float32Array {
  let from = lab;
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const to = new Float32Array(lab.length);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        for (let k = 0; k < 3; k++) {
          let sum = 0;
          for (let d = -2; d <= 2; d++) sum += from[(Math.min(H - 1, Math.max(0, y + d * dy)) * W + Math.min(W - 1, Math.max(0, x + d * dx))) * 3 + k];
          to[(y * W + x) * 3 + k] = sum / 5;
        }
    from = to;
  }
  return from;
}

/** Waves along the two edges: find the edge in each row, take the slow curve away and count the dents that are left. */
function toothMarks(lab: Float32Array, W: number, H: number): Seen {
  const gap = (y: number, x: number, z: number): number => {
    const [i, j] = [(y * W + x) * 3, (y * W + z) * 3];
    // lightness counts for less: a shadow is not an edge
    return Math.hypot(0.6 * (lab[i] - lab[j]), lab[i + 1] - lab[j + 1], lab[i + 2] - lab[j + 2]);
  };
  const from = Math.ceil(0.26 * H);
  const to = Math.floor(0.68 * H);
  let dents = 0;
  let rough = 0;
  for (const side of [-1, 1]) {
    const edge: number[] = [];
    for (let y = from; y < to; y++) {
      const half = halfWidth((y + 0.5) / H) * W;
      let best = half;
      let most = 0;
      // (nearer to the middle there is the border of the coat)
      for (let d = half * 0.8; d < Math.min(half * 1.36, W / 2 - 4); d++) {
        const x = Math.round(W / 2 + side * d);
        const step = gap(y, Math.min(W - 1, Math.max(0, x - 2 * side)), Math.min(W - 1, Math.max(0, x + 2 * side)));
        if (step > most) [most, best] = [step, d];
      }
      edge.push(best / W);
    }
    // single rows that jump are not dents
    const calm = edge.map((_, i) => [edge[Math.max(0, i - 2)], edge[Math.max(0, i - 1)], edge[i], edge[Math.min(edge.length - 1, i + 1)], edge[Math.min(edge.length - 1, i + 2)]].sort((a, b) => a - b)[2]);
    const reach = Math.round(H * 0.075);
    const rest = calm.map((e, i) => {
      const [a, b] = [Math.max(0, i - reach), Math.min(calm.length, i + reach + 1)];
      let s = 0;
      for (let k = a; k < b; k++) s += calm[k];
      return e - s / (b - a);
    });
    rough = Math.max(rough, Math.sqrt(rest.reduce((s, e) => s + e * e, 0) / rest.length));
    // a dent is a swing from outside the mean line to inside it
    let out = false;
    for (const e of rest) {
      if (e > 0.006) out = true;
      else if (e < -0.006 && out) {
        out = false;
        dents++;
      }
    }
  }
  return rough > 0.04 ? 'unclear' : dents >= 5 ? 'yes' : dents >= 3 ? 'unclear' : 'no';
}

/* ---------------- the words ---------------- */
/** How sure the mirror is, in words. It never says more than "fairly sure". */
export const sureness = (sure: number): 'fairly sure' | 'not very sure' | 'cannot tell' => (sure >= 0.66 ? 'fairly sure' : sure >= 0.42 ? 'not very sure' : 'cannot tell');
